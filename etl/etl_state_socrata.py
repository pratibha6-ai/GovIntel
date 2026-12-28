#!/usr/bin/env python3
"""
GovIntel ETL — state procurement data from Socrata open-data portals.

Only states declared 'live' in src/lib/states.ts are ingested. Portal-only
states are never scraped: if a state has no open dataset it produces no rows,
by design.

Each state publishes a different shape, so every connector declares its own
column mapping and, critically, what its money column actually MEANS. That
basis string is carried into the database so the UI can display it next to the
numbers instead of implying the states are comparable.

Examples
--------
  python etl_state_socrata.py --states TX --fy-start 2024 --fy-end 2025 --dry-run
  DATABASE_URL=postgres://... python etl_state_socrata.py --states TX,NY,WA,DE
"""
from __future__ import annotations

import argparse
import hashlib
import os
import sys
from datetime import datetime, timezone

import pandas as pd

from common import (
    log, request_json, db_conn, db_available, start_run, finish_run,
    normalize_vendor, parse_amount, parse_date, chunked, UpstreamError,
)

CONNECTORS: dict[str, dict] = {
    "TX": {
        "state": "Texas",
        "endpoint": "https://data.texas.gov/resource/w64c-ndf7.json",
        "portal": "https://www.txsmartbuy.gov/",
        "source": "Texas DIR (state)",
        "basis": "Reported purchase amount against DIR cooperative contracts (actual spend, not ceiling).",
        "fy_field": "fiscal_year",
        "fy_is_numeric": True,
        "select": "contract_number, vendor_name, customer_name, rfo_description, purchase_amount, fiscal_year, vendor_hub_type",
        "map": {"award_id": "contract_number", "vendor_name": "vendor_name", "agency_name": "customer_name",
                "description": "rfo_description", "amount": "purchase_amount", "fiscal_year": "fiscal_year",
                "set_aside": "vendor_hub_type"},
        "keyword_field": "rfo_description",
    },
    "NY": {
        "state": "New York",
        "endpoint": "https://data.ny.gov/resource/ehig-g5x3.json",
        "portal": "https://www.nyscr.ny.gov/",
        "source": "NY Open Data (state authorities)",
        "basis": "Amount expended during the reporting fiscal year by NYS public authorities (not contract ceiling).",
        "fy_field": "date_extract_y(fiscal_year_end_date)",
        "fy_is_numeric": True,
        "select": "authority_name, vendor_name, procurement_description, type_of_procurement, award_date, amount_expended_for_fiscal_year, vendor_is_a_mwbe, fiscal_year_end_date",
        "map": {"award_id": None, "vendor_name": "vendor_name", "agency_name": "authority_name",
                "description": "procurement_description", "amount": "amount_expended_for_fiscal_year",
                "award_date": "award_date", "set_aside": "vendor_is_a_mwbe"},
        "keyword_field": "procurement_description",
    },
    "WA": {
        "state": "Washington",
        "endpoint": "https://data.wa.gov/resource/n8q6-4twj.json",
        "portal": "https://des.wa.gov/",
        "source": "WA Open Data (master contracts)",
        "basis": "Vendor-reported sales against Washington statewide master contracts (calendar-year quarters).",
        "fy_field": "year",
        "fy_is_numeric": True,
        "select": "contract_number, contract_title, vendor_name, customer_name, year, q1_sales_reported, q2_sales_reported, q3_sales_reported, q4_sales_reported, small_business",
        "map": {"award_id": "contract_number", "vendor_name": "vendor_name", "agency_name": "customer_name",
                "description": "contract_title", "fiscal_year": "year", "set_aside": "small_business"},
        "quarter_sum": ["q1_sales_reported", "q2_sales_reported", "q3_sales_reported", "q4_sales_reported"],
        "keyword_field": "contract_title",
    },
    "DE": {
        "state": "Delaware",
        "endpoint": "https://data.delaware.gov/resource/sifm-293u.json",
        "portal": "https://mmp.delaware.gov/",
        "source": "Delaware Open Data (central contracts)",
        "basis": "Monthly spend recorded against Delaware statewide central contracts.",
        "fy_field": "fiscal_year",
        "fy_is_numeric": True,
        "select": "long_contract_number, contract_description, vendor_name, gss_gsa_agency, total_spend, fiscal_year",
        "map": {"award_id": "long_contract_number", "vendor_name": "vendor_name", "agency_name": "gss_gsa_agency",
                "description": "contract_description", "amount": "total_spend", "fiscal_year": "fiscal_year"},
        "keyword_field": "contract_description",
    },
}


def extract(cfg: dict, fy_start: int, fy_end: int, keyword: str | None, limit: int) -> list[dict]:
    where = f"{cfg['fy_field']} between {fy_start} and {fy_end}"
    if keyword and cfg.get("keyword_field"):
        safe = keyword.upper().replace("'", "''")
        where += f" AND upper({cfg['keyword_field']}) like '%{safe}%'"

    rows: list[dict] = []
    page_size = min(limit, 5000)
    offset = 0
    while len(rows) < limit:
        params = {"$select": cfg["select"], "$where": where, "$limit": str(page_size), "$offset": str(offset)}
        qs = "&".join(f"{k}={requests_quote(v)}" for k, v in params.items())
        batch = request_json(f"{cfg['endpoint']}?{qs}")
        if not batch:
            break
        rows.extend(batch)
        log.info("  fetched %d rows (total %d)", len(batch), len(rows))
        if len(batch) < page_size:
            break
        offset += page_size
    return rows[:limit]


def requests_quote(value: str) -> str:
    from urllib.parse import quote
    return quote(str(value), safe="")


def transform(rows: list[dict], code: str, cfg: dict) -> pd.DataFrame:
    if not rows:
        return pd.DataFrame()
    df = pd.DataFrame(rows)
    m = cfg["map"]
    out = pd.DataFrame()

    out["award_id"] = df[m["award_id"]].astype(str).str.strip() if m.get("award_id") and m["award_id"] in df else "—"
    out["vendor_name"] = df[m["vendor_name"]].astype(str).str.strip() if m["vendor_name"] in df else ""
    out["normalized_vendor_name"] = out["vendor_name"].map(normalize_vendor)
    out["agency_name"] = df[m["agency_name"]].astype(str).str.strip() if m["agency_name"] in df else "Unknown"
    out["contract_description"] = df[m["description"]] if m.get("description") in df else None

    if cfg.get("quarter_sum"):
        total = None
        for q in cfg["quarter_sum"]:
            series = df[q].map(parse_amount).fillna(0) if q in df else 0
            total = series if total is None else total + series
        out["award_amount"] = total
    else:
        out["award_amount"] = df[m["amount"]].map(parse_amount) if m.get("amount") in df else None

    out["fiscal_year"] = pd.to_numeric(df[m["fiscal_year"]], errors="coerce") if m.get("fiscal_year") in df else None
    if "fiscal_year" not in out or out["fiscal_year"].isna().all():
        if "fiscal_year_end_date" in df:
            out["fiscal_year"] = pd.to_datetime(df["fiscal_year_end_date"], errors="coerce").dt.year
    out["award_date"] = df[m["award_date"]].map(parse_date) if m.get("award_date") in df else None

    raw_sa = df[m["set_aside"]] if m.get("set_aside") in df else None
    if raw_sa is not None:
        out["set_aside"] = raw_sa.map(lambda v: _set_aside_label(code, v))
    else:
        out["set_aside"] = None

    out["state"] = code
    out["government_level"] = "state"
    out["source"] = cfg["source"]
    out["source_url"] = cfg["portal"]

    # State portals expose transaction-level rows that frequently share one
    # contract number, and most publish no unique row id. Without a per-row key
    # the award upsert would collapse every purchase on a contract into a single
    # record and badly under-count state spend. A deterministic hash of the
    # distinguishing columns keeps each transaction while remaining stable
    # across re-runs, so the load stays idempotent.
    out["source_record_id"] = [
        hashlib.sha1(
            "|".join(str(x) for x in (
                code, r.get("award_id"), r.get("vendor_name"), r.get("agency_name"),
                r.get("fiscal_year"), r.get("award_amount"), r.get("contract_description"),
            )).encode("utf-8")
        ).hexdigest()[:24]
        for r in out.to_dict("records")
    ]
    out["naics_code"] = None  # State datasets carry no NAICS codes. Never inferred.
    out["obligated_amount"] = out["award_amount"]
    out["retrieved_at"] = datetime.now(timezone.utc)
    return out


def _set_aside_label(code: str, value) -> str | None:
    if value in (None, "", "N", "Non HUB", "NON HUB"):
        return None
    if code == "TX":
        return f"HUB: {value}"
    if code == "NY":
        return "MWBE vendor" if str(value).upper() == "Y" else None
    if code == "WA":
        return "Small business (state-registered)" if str(value).upper() == "Y" else None
    return str(value)


def validate(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    report = {"fetched": len(df)}
    if df.empty:
        report.update({"duplicates": 0, "kept": 0})
        return df, report
    before = len(df)
    df = df.drop_duplicates(subset=["source", "source_record_id"], keep="first")
    report["duplicates"] = before - len(df)
    report["null_amount"] = int(df["award_amount"].isna().sum())
    report["kept"] = len(df)
    return df, report


UPSERT_VENDOR = """
insert into vendors (vendor_name, normalized_vendor_name, last_updated) values (%s, %s, now())
on conflict (normalized_vendor_name, coalesce(uei, '')) do update set last_updated = now() returning id
"""
UPSERT_AGENCY = """
insert into agencies (agency_name, government_level, state_code) values (%s, 'state', %s)
on conflict (agency_name, government_level) do update set agency_name = excluded.agency_name returning id
"""
UPSERT_AWARD = """
insert into awards (award_id, vendor_id, agency_id, naics_code, award_amount, obligated_amount,
  award_date, contract_description, state, set_aside, government_level, source, source_url,
  source_record_id, fiscal_year, retrieved_at, last_updated)
values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'state',%s,%s,%s,%s,now(),now())
on conflict (source, award_id, coalesce(source_record_id, '')) do update set
  award_amount = excluded.award_amount, obligated_amount = excluded.obligated_amount, last_updated = now()
"""


def load(df: pd.DataFrame, code: str, cfg: dict, params: dict, report: dict) -> int:
    loaded = 0
    with db_conn() as conn:
        run_id = start_run(conn, cfg["source"], params)
        try:
            vendors: dict[str, int] = {}
            agencies: dict[str, int] = {}
            with conn.cursor() as cur:
                for batch in chunked(df.to_dict("records"), 200):
                    for row in batch:
                        vk = row["normalized_vendor_name"]
                        if vk not in vendors:
                            cur.execute(UPSERT_VENDOR, (row["vendor_name"], vk))
                            vendors[vk] = cur.fetchone()[0]
                        ak = row["agency_name"]
                        if ak not in agencies:
                            cur.execute(UPSERT_AGENCY, (ak, code))
                            agencies[ak] = cur.fetchone()[0]
                        fy = row.get("fiscal_year")
                        cur.execute(UPSERT_AWARD, (
                            row["award_id"], vendors[vk], agencies[ak], None, row.get("award_amount"),
                            row.get("obligated_amount"), row.get("award_date"), row.get("contract_description"),
                            code, row.get("set_aside"), row["source"], row.get("source_url"),
                            row.get("source_record_id"), int(fy) if fy == fy and fy is not None else None,
                        ))
                        loaded += 1
                cur.execute("update procurement_sources set last_sync = now() where state = %s", (code,))
            finish_run(conn, run_id, status="success", records_fetched=report["fetched"],
                       records_loaded=loaded, duplicates=report.get("duplicates", 0))
        except Exception as exc:
            finish_run(conn, run_id, status="failed", error_message=str(exc)[:1000], incomplete=True)
            raise
    return loaded


def main() -> int:
    ap = argparse.ArgumentParser(description="Load state procurement data from Socrata portals")
    ap.add_argument("--states", default="TX,NY,WA,DE")
    ap.add_argument("--fy-start", type=int, default=datetime.now(timezone.utc).year - 2)
    ap.add_argument("--fy-end", type=int, default=datetime.now(timezone.utc).year)
    ap.add_argument("--keyword", default=None, help="Narrow by description text (state data has no NAICS)")
    ap.add_argument("--limit", type=int, default=5000)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--outdir", default="output")
    args = ap.parse_args()

    codes = [c.strip().upper() for c in args.states.split(",") if c.strip()]
    total_loaded = 0

    for code in codes:
        cfg = CONNECTORS.get(code)
        if not cfg:
            log.warning("%s has no structured dataset integrated — skipped (no records invented).", code)
            continue

        log.info("=== %s (%s) ===", code, cfg["state"])
        log.info("basis: %s", cfg["basis"])
        try:
            raw = extract(cfg, args.fy_start, args.fy_end, args.keyword, args.limit)
        except UpstreamError as exc:
            log.error("%s extraction failed: %s", code, exc)
            continue

        df = transform(raw, code, cfg)
        df, report = validate(df)
        log.info("%s validation: %s", code, report)
        if df.empty:
            log.warning("%s returned no rows for the given window/keyword.", code)
            continue

        os.makedirs(args.outdir, exist_ok=True)
        path = os.path.join(args.outdir, f"state_{code.lower()}.csv")
        df.to_csv(path, index=False)
        log.info("%s wrote %d rows to %s", code, len(df), path)

        if args.dry_run or not db_available():
            continue
        total_loaded += load(df, code, cfg, {"state": code, "fy_start": args.fy_start, "fy_end": args.fy_end,
                                             "keyword": args.keyword, "limit": args.limit}, report)

    log.info("Total rows loaded: %d", total_loaded)
    return 0


if __name__ == "__main__":
    sys.exit(main())
