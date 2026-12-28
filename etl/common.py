"""Shared ETL utilities: config, HTTP with retries, normalisation, DB access, run logging."""
from __future__ import annotations

import os
import re
import time
import json
import logging
import random
from contextlib import contextmanager
from datetime import date, datetime
from typing import Any, Iterable

import requests

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))
    load_dotenv()
except Exception:  # pragma: no cover
    pass

LOG_FORMAT = "%(asctime)s | %(levelname)-7s | %(name)s | %(message)s"
logging.basicConfig(level=os.getenv("ETL_LOG_LEVEL", "INFO"), format=LOG_FORMAT)
log = logging.getLogger("govintel.etl")

USASPENDING_BASE = os.getenv("USASPENDING_API_BASE", "https://api.usaspending.gov/api/v2")
DATABASE_URL = os.getenv("DATABASE_URL")
SOCRATA_APP_TOKEN = os.getenv("SOCRATA_APP_TOKEN")
USER_AGENT = "GovIntel-ETL/1.0 (open-source procurement analytics)"

# USAspending search endpoints cannot go earlier than this.
MIN_SEARCH_DATE = "2007-10-01"


# --------------------------------------------------------------------------- HTTP
class UpstreamError(RuntimeError):
    pass


def request_json(
    url: str,
    method: str = "GET",
    payload: dict | None = None,
    retries: int = 4,
    timeout: int = 60,
    headers: dict | None = None,
) -> Any:
    """HTTP with exponential backoff, honouring Retry-After on 429."""
    hdrs = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    if headers:
        hdrs.update(headers)
    if SOCRATA_APP_TOKEN and "socrata" not in url and "/resource/" in url:
        hdrs["X-App-Token"] = SOCRATA_APP_TOKEN

    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            resp = requests.request(method, url, json=payload, headers=hdrs, timeout=timeout)
            if resp.status_code == 429 or resp.status_code >= 500:
                wait = float(resp.headers.get("Retry-After") or min(2 ** attempt + random.random(), 30))
                if attempt < retries:
                    log.warning("HTTP %s from %s — backing off %.1fs", resp.status_code, url.split("?")[0], wait)
                    time.sleep(wait)
                    continue
                raise UpstreamError(f"HTTP {resp.status_code} from {url}: {resp.text[:300]}")
            if not resp.ok:
                raise UpstreamError(f"HTTP {resp.status_code} from {url}: {resp.text[:300]}")
            return resp.json()
        except (requests.RequestException, ValueError) as exc:
            last_err = exc
            if attempt < retries:
                wait = min(2 ** attempt + random.random(), 30)
                log.warning("Request error (%s) — retry in %.1fs", exc, wait)
                time.sleep(wait)
                continue
            raise UpstreamError(str(exc)) from exc
    raise UpstreamError(str(last_err))


# ------------------------------------------------------------------ normalisation
_SUFFIXES = r"\b(INCORPORATED|INC|LLC|L L C|LTD|LIMITED|CORPORATION|CORP|COMPANY|CO|LP|LLP|PLLC|PC|THE)\b"


def normalize_vendor(name: str | None) -> str:
    """Collapse spelling variants so 'ACME, INC.' and 'Acme Inc' match."""
    if not name:
        return ""
    s = str(name).upper()
    s = re.sub(r"[.,]", " ", s)
    s = re.sub(_SUFFIXES, " ", s)
    s = re.sub(r"[^A-Z0-9& ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


STATE_CODES = {
    "ALABAMA": "AL", "ALASKA": "AK", "ARIZONA": "AZ", "ARKANSAS": "AR", "CALIFORNIA": "CA",
    "COLORADO": "CO", "CONNECTICUT": "CT", "DELAWARE": "DE", "DISTRICT OF COLUMBIA": "DC",
    "FLORIDA": "FL", "GEORGIA": "GA", "HAWAII": "HI", "IDAHO": "ID", "ILLINOIS": "IL",
    "INDIANA": "IN", "IOWA": "IA", "KANSAS": "KS", "KENTUCKY": "KY", "LOUISIANA": "LA",
    "MAINE": "ME", "MARYLAND": "MD", "MASSACHUSETTS": "MA", "MICHIGAN": "MI", "MINNESOTA": "MN",
    "MISSISSIPPI": "MS", "MISSOURI": "MO", "MONTANA": "MT", "NEBRASKA": "NE", "NEVADA": "NV",
    "NEW HAMPSHIRE": "NH", "NEW JERSEY": "NJ", "NEW MEXICO": "NM", "NEW YORK": "NY",
    "NORTH CAROLINA": "NC", "NORTH DAKOTA": "ND", "OHIO": "OH", "OKLAHOMA": "OK", "OREGON": "OR",
    "PENNSYLVANIA": "PA", "RHODE ISLAND": "RI", "SOUTH CAROLINA": "SC", "SOUTH DAKOTA": "SD",
    "TENNESSEE": "TN", "TEXAS": "TX", "UTAH": "UT", "VERMONT": "VT", "VIRGINIA": "VA",
    "WASHINGTON": "WA", "WEST VIRGINIA": "WV", "WISCONSIN": "WI", "WYOMING": "WY",
}
VALID_CODES = set(STATE_CODES.values())


def to_state_code(value: Any) -> str | None:
    if value is None:
        return None
    v = str(value).strip().upper()
    if len(v) == 2 and v in VALID_CODES:
        return v
    return STATE_CODES.get(v)


def normalize_naics(value: Any) -> str | None:
    """NAICS must be 2-6 digits; anything else is rejected rather than guessed."""
    if value is None:
        return None
    digits = re.sub(r"\D", "", str(value))
    return digits if 2 <= len(digits) <= 6 else None


def parse_date(value: Any) -> date | None:
    if value in (None, "", "NaT"):
        return None
    text = str(value)[:10]
    try:
        return datetime.strptime(text, "%Y-%m-%d").date()
    except ValueError:
        return None


def parse_amount(value: Any) -> float | None:
    if value in (None, ""):
        return None
    try:
        amount = float(value)
    except (TypeError, ValueError):
        return None
    if amount != amount or abs(amount) > 1e15:  # NaN / absurd magnitude
        return None
    return amount


def fiscal_year_range(fy: int) -> tuple[str, str]:
    return f"{fy - 1}-10-01", f"{fy}-09-30"


def fiscal_year_of(d: date | None) -> int | None:
    if not d:
        return None
    return d.year + 1 if d.month >= 10 else d.year


# ------------------------------------------------------------------------- database
def db_available() -> bool:
    return bool(DATABASE_URL)


@contextmanager
def db_conn():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not set — run with --dry-run or configure a database.")
    import psycopg2
    conn = psycopg2.connect(DATABASE_URL)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def start_run(conn, source: str, params: dict) -> int | None:
    with conn.cursor() as cur:
        cur.execute(
            "insert into etl_runs (source, status, params) values (%s, 'running', %s) returning id",
            (source, json.dumps(params)),
        )
        return cur.fetchone()[0]


def finish_run(conn, run_id: int | None, **fields) -> None:
    if run_id is None:
        return
    allowed = ("status", "records_fetched", "records_loaded", "duplicates", "pages_fetched", "incomplete", "error_message")
    sets, values = [], []
    for key in allowed:
        if key in fields:
            sets.append(f"{key} = %s")
            values.append(fields[key])
    sets.append("finished_at = now()")
    values.append(run_id)
    with conn.cursor() as cur:
        cur.execute(f"update etl_runs set {', '.join(sets)} where id = %s", values)


def chunked(items: Iterable, size: int):
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) >= size:
            yield batch
            batch = []
    if batch:
        yield batch
