"""Bounded, in-memory Steam Store metadata for owned AppIDs only.

The public appdetails endpoint is undocumented and may change. US is an explicit
store selection, not an inference about the account. Prices are USD minor units.
"""

import json
import threading
import time
from collections import OrderedDict
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import build_opener

from library_lots.steam.importer import NoRedirect

REGION = "US"
BASIS = "final individual price"
_cache = OrderedDict()
_lock = threading.Lock()
TTL = 3600
MAX_CACHE = 2000
MAX_APPS = 500


class StoreRateLimited(Exception):
    pass


def fetch_app(appid):
    url = "https://store.steampowered.com/api/appdetails?" + urlencode(
        {"appids": appid, "cc": REGION, "l": "english"}
    )
    try:
        with build_opener(NoRedirect()).open(url, timeout=5) as response:
            raw = response.read(2_000_001)
        if len(raw) > 2_000_000:
            return None
        entry = json.loads(raw).get(str(appid), {})
        return entry.get("data") if entry.get("success") is True else None
    except HTTPError as exc:
        if exc.code == 429:
            raise StoreRateLimited from None
        return None
    except (URLError, TimeoutError, ValueError, OSError, AttributeError):
        return None


def metadata(appid, fetch=fetch_app):
    now = time.monotonic()
    with _lock:
        cached = _cache.get(appid)
        if cached and now - cached[0] < TTL:
            _cache.move_to_end(appid)
            return cached[1].copy()
    data = fetch(appid)
    stamp = datetime.now(timezone.utc).isoformat()
    result = {
        "region": REGION,
        "price_basis": BASIS,
        "price_retrieved_at": stamp,
        "current_price_minor": None,
        "currency": None,
        "genres": None,
        "themes": None,
        "enrichment_status": "unavailable",
    }
    if isinstance(data, dict):
        price = data.get("price_overview")
        if isinstance(price, dict) and price.get("currency") == "USD":
            final = price.get("final")
            if isinstance(final, int) and not isinstance(final, bool) and final >= 0:
                result.update(current_price_minor=final, currency="USD")
        elif data.get("is_free") is True:
            result.update(current_price_minor=0, currency="USD")
        genres = data.get("genres")
        if isinstance(genres, list):
            result["genres"] = list(
                dict.fromkeys(
                    item["description"]
                    for item in genres
                    if isinstance(item, dict)
                    and isinstance(item.get("description"), str)
                    and item["description"].strip()
                )
            )
        result["enrichment_status"] = (
            "complete"
            if result["current_price_minor"] is not None and result["genres"]
            else "partial"
        )
        if result["enrichment_status"] == "complete":
            with _lock:
                _cache[appid] = (now, result.copy())
                _cache.move_to_end(appid)
                while len(_cache) > MAX_CACHE:
                    _cache.popitem(last=False)
    return result


def enrich(rows, fetch=fetch_app, *, stop=None):
    """Sequential requests limit concurrency; unavailable rows can be retried on refresh."""
    output = [None] * len(rows)
    limited = False
    attempts = 0
    ordered = sorted(
        enumerate(rows), key=lambda item: item[1].get("enrichment_status") != "not_requested"
    )
    for index, row in ordered:
        if stop is not None and stop():
            return rows
        with _lock:
            cached = _cache.get(row["appid"])
            cache_valid = bool(cached and time.monotonic() - cached[0] < TTL)
        extra = {}
        if not limited and (cache_valid or attempts < MAX_APPS):
            if not cache_valid:
                attempts += 1
            try:
                extra = metadata(row["appid"], fetch)
            except StoreRateLimited:
                limited = True
                extra = {"enrichment_status": "rate_limited"}
        elif row.get("enrichment_status") == "not_requested" or not row.get("enrichment_status"):
            extra = {"enrichment_status": "not_requested"}
        output[index] = {**row, **extra}
    return output
