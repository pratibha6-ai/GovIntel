#!/usr/bin/env python3
"""
GovIntel ETL — federal prime contract awards from USAspending.gov.

Pipeline: Extract -> Transform -> Validate -> Load -> Report.

Design rules enforced here:
  * Targeted queries only. We never attempt to download the whole database;
    every run is scoped by NAICS codes, fiscal years and optional geography.
  * `award_amount` (award lifetime obligated total) and `obligated_amount`
    (attributable to the ingested window) are stored in separate columns and
    never summed together.
  * Duplicates are removed on (source, award_id, source_record_id).
  * Failures and truncated result sets are written to the etl_runs table so
    partial data is never presented as complete.

Examples
--------
  # Dry run to CSV, no database needed
  python etl_usaspending.py --naics 561320,541511 --fy-start 2024 --fy-end 2026 --dry-run

  # Load into Postgres
  DATABASE_URL=postgres://... python etl_usaspending.py --naics 541512 --fy-start 2025 --fy-end 2026
"""
from __future__ import annotations

import argparse
import os
import sys
from datetime import datetime, timezone

import pandas as pd

from common import (
    USASPENDING_BASE, MIN_SEARCH_DATE, log, request_json, db_conn, db_available,
    start_run, finish_run, normalize_vendor, to_state_code, normalize_naics,
    parse_date, parse_amount, fiscal_year_range, fiscal_year_of, chunked, UpstreamError,
)

SOURCE = "USAspending.gov"
AWARD_URL_PREFIX = "https://www.usaspending.gov/award/"

FIELDS = [
    "Award ID", "Recipient Name", "Recipient UEI", "Awarding Agency", "Awarding Sub Agency",
    "Award Amount", "Total Outlays", "Description", "Contract Award Type", "naics_code",
    "naics_description", "psc_code", "Start Date", "End Date",
    "Place of Performance State Code", "Set Aside Type", "recipient_id", "generated_internal_id",
]


# ------------------------------------------------------------------------ EXTRACT
def build_filters(naics: list[str], fy_start: int, fy_end: int, states: list[str], award_types: list[str]) -> dict:
    periods = []
    for fy in range(min(fy_start, fy_end), max(fy_start, fy_end) + 1):
        start, end = fiscal_year_range(fy)
        periods.append({"start_date": max(start, MIN_SEARCH_DATE), "end_date": end})

    filters: dict = {"award_type_codes": award_types, "time_period": periods}
    if naics:
        filters["naics_codes"] = {"require": naics}
    if states:
        filters["place_of_performance_locations"] = [{"country": "USA", "state": s} for s in states]
    return filters


def extract(filters: dict, max_pages: int, page_size: int) -> tuple[list[dict], int, bool]:
    rows: list[dict] = []
    pages = 0
    truncated = False

    for page in range(1, max_pages + 1):
        payload = {
            "filters": filters, "fields": FIELDS, "page": page,
            "limit": page_size, "sort": "Award Amount", "order": "desc", "subawards": False,
        }
        data = request_json(f"{USASPENDING_BASE}/search/spending_by_award/", "POST", payload)
        batch = data.get("results", [])
        rows.extend(batch)
        pages = page
        log.info("page %d — %d rows (running total %d)", page, len(batch), len(rows))

        if not data.get("page_metadata", {}).get("hasNext"):
            break
        if page == max_pages:
            truncated = True
            log.warning("Stopped at --max-pages=%d; more results exist upstream.", max_pages)

    return rows, pages, truncated


# ---------------------------------------------------------------------- TRANSFORM
def transform(raw: list[dict]) -> pd.DataFrame:
    if not raw:
        return pd.DataFrame()

    df = pd.DataFrame(raw)
    out = pd.DataFrame()

    out["award_id"] = df.get("Award ID", pd.Series(dtype=str)).astype(str).str.strip()
    out["source_record_id"] = df.get("generated_internal_id", pd.Series(dtype=str))
    out["vendor_name"] = df.get("Recipient Name", pd.Series(dtype=str)).astype(str).str.strip()
    out["normalized_vendor_name"] = out["vendor_name"].map(normalize_vendor)
    out["uei"] = df.get("Recipient UEI")
    out["agency_name"] = df.get("Awarding Agency", pd.Series(dtype=str)).astype(str).str.strip()
    out["sub_agency"] = df.get("Awarding Sub Agency")
    out["award_amount"] = df.get("Award Amount").map(parse_amount) if "Award Amount" in df else None
    out["total_outlays"] = df.get("Total Outlays").map(parse_amount) if "Total Outlays" in df else None
    out["contract_description"] = df.get("Description")
    out["contract_type"] = df.get("Contract Award Type")
    out["naics_code"] = df.get("naics_code").map(normalize_naics) if "naics_code" in df else None
    out["naics_description"] = df.get("naics_description")
    out["psc_code"] = df.get("psc_code")
    out["start_date"] = df.get("Start Date").map(parse_date) if "Start Date" in df else None
    out["end_date"] = df.get("End Date").map(parse_date) if "End Date" in df else None
    out["state"] = df.get("Place of Performance State Code").map(to_state_code) if "Place of Performance State Code" in df else None
    out["set_aside"] = df.get("Set Aside Type")
    out["award_date"] = out["start_date"]
    out["fiscal_year"] = out["award_date"].map(fiscal_year_of)
    out["source"] = SOURCE
    out["government_level"] = "federal"
    out["source_url"] = out["source_record_id"].map(lambda g: f"{AWARD_URL_PREFIX}{g}" if g else None)
    out["retrieved_at"] = datetime.now(timezone.utc)

    # Obligation attributable to the window is not exposed per-award by this
    # endpoint, so it is left NULL rather than copied from award_amount.
    out["obligated_amount"] = None
    return out


# ----------------------------------------------------------------------- VALIDATE
def validate(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    report = {"fetched": len(df)}
    if df.empty:
        report.update({"dropped_no_id": 0, "duplicates": 0, "kept": 0})
        return df, report

    before = len(df)
    df = df[df["award_id"].notna() & (df["award_id"].str.len() > 0)]
    report["dropped_no_id"] = before - len(df)

    before = len(df)
    df = df.drop_duplicates(subset=["source", "award_id", "source_record_id"], keep="first")
    report["duplicates"] = before - len(df)

    # Dates that are impossible are nulled, never invented.
    bad_range = df["start_date"].notna() & df["end_date"].notna() & (df["end_date"] < df["start_date"])
    report["illogical_date_ranges"] = int(bad_range.sum())
    df.loc[bad_range, "end_date"] = None

    report["null_naics"] = int(df["naics_code"].isna().sum())
    report["null_state"] = int(df["state"].isna().sum())
    report["null_amount"] = int(df["award_amount"].isna().sum())
    report["kept"] = len(df)
    return df, report


# --------------------------------------------------------------------------- LOAD
UPSERT_VENDOR = """
insert into vendors (vendor_name, normalized_vendor_name, uei, last_updated)
values (%s, %s, %s, now())
on conflict (normalized_vendor_name, coalesce(uei, '')) do update set last_updated = now()
returning id
"""

UPSERT_AGENCY = """
insert into agencies (agency_name, government_level) values (%s, %s)
on conflict (agency_name, government_level) do update set agency_name = excluded.agency_name
returning id
"""

UPSERT_AWARD = """
insert into awards (
  award_id, vendor_id, agency_id, naics_code, naics_description, psc_code,
  award_amount, obligated_amount, total_outlays, start_date, end_date, award_date,
  contract_description, contract_type, state, set_aside, government_level,
  source, source_url, source_record_id, fiscal_year, retrieved_at, last_updated
) values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,now(),now())
on conflict (source, award_id, coalesce(source_record_id, '')) do update set
  award_amount = excluded.award_amount,
  total_outlays = excluded.total_outlays,
  end_date = excluded.end_date,
  contract_description = excluded.contract_description,
  set_aside = excluded.set_aside,
  last_updated = now()
"""


def load(df: pd.DataFrame, run_params: dict, truncated: bool, pages: int, report: dict) -> int:
    loaded = 0
    with db_conn() as conn:
        run_id = start_run(conn, SOURCE, run_params)
        try:
            vendor_ids: dict[tuple, int] = {}
            agency_ids: dict[str, int] = {}

            with conn.cursor() as cur:
                for batch in chunked(df.to_dict("records"), 200):
                    for row in batch:
                        vkey = (row["normalized_vendor_name"], row.get("uei") or "")
                        if vkey not in vendor_ids:
                            cur.execute(UPSERT_VENDOR, (row["vendor_name"], row["normalized_vendor_name"], row.get("uei")))
                            vendor_ids[vkey] = cur.fetchone()[0]

                        akey = row["agency_name"]
                        if akey not in agency_ids:
                            cur.execute(UPSERT_AGENCY, (akey, "federal"))
                            agency_ids[akey] = cur.fetchone()[0]

                        cur.execute(UPSERT_AWARD, (
                            row["award_id"], vendor_ids[vkey], agency_ids[akey], row.get("naics_code"),
                            row.get("naics_description"), row.get("psc_code"), row.get("award_amount"),
                            row.get("obligated_amount"), row.get("total_outlays"), row.get("start_date"),
                            row.get("end_date"), row.get("award_date"), row.get("contract_description"),
                            row.get("contract_type"), row.get("state"), row.get("set_aside"), "federal",
                            row["source"], row.get("source_url"), row.get("source_record_id"), row.get("fiscal_year"),
                        ))
                        loaded += 1

            finish_run(conn, run_id, status="success", records_fetched=report["fetched"],
                       records_loaded=loaded, duplicates=report["duplicates"],
                       pages_fetched=pages, incomplete=truncated)
        except Exception as exc:
            finish_run(conn, run_id, status="failed", error_message=str(exc)[:1000],
                       records_fetched=report.get("fetched", 0), pages_fetched=pages, incomplete=True)
            raise
    return loaded


# --------------------------------------------------------------------------- MAIN
def main() -> int:
    ap = argparse.ArgumentParser(description="Load federal contract awards from USAspending.gov")
    ap.add_argument("--naics", default="561320,561311", help="Comma-separated NAICS codes")
    ap.add_argument("--fy-start", type=int, default=datetime.now(timezone.utc).year - 1)
    ap.add_argument("--fy-end", type=int, default=datetime.now(timezone.utc).year)
    ap.add_argument("--states", default="", help="Comma-separated place-of-performance state codes")
    ap.add_argument("--award-types", default="A,B,C,D", help="Award type codes (IDV vehicles excluded by default)")
    ap.add_argument("--max-pages", type=int, default=10)
    ap.add_argument("--page-size", type=int, default=100)
    ap.add_argument("--dry-run", action="store_true", help="Skip the database; write CSV only")
    ap.add_argument("--out", default="output/usaspending_awards.csv")
    args = ap.parse_args()

    naics = [c.strip() for c in args.naics.split(",") if c.strip()]
    states = [s.strip().upper() for s in args.states.split(",") if s.strip()]
    award_types = [t.strip() for t in args.award_types.split(",") if t.strip()]

    params = {"naics": naics, "fy_start": args.fy_start, "fy_end": args.fy_end,
              "states": states, "award_types": award_types, "max_pages": args.max_pages}
    log.info("Extracting with params: %s", params)

    filters = build_filters(naics, args.fy_start, args.fy_end, states, award_types)
    try:
        raw, pages, truncated = extract(filters, args.max_pages, args.page_size)
    except UpstreamError as exc:
        log.error("Extraction failed: %s", exc)
        return 2

    df = transform(raw)
    df, report = validate(df)
    log.info("Validation report: %s", report)

    if df.empty:
        log.warning("No records matched — nothing written. (This is a real empty result, not an error.)")
        return 0

    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    df.to_csv(args.out, index=False)
    log.info("Wrote %d rows to %s", len(df), args.out)

    if args.dry_run or not db_available():
        if not args.dry_run:
            log.warning("DATABASE_URL not set — CSV written, database load skipped.")
        return 0

    loaded = load(df, params, truncated, pages, report)
    log.info("Loaded %d rows into Postgres (truncated=%s)", loaded, truncated)
    return 0


if __name__ == "__main__":
    sys.exit(main())
