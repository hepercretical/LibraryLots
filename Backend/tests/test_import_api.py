from concurrent.futures import ThreadPoolExecutor
from threading import Event

from fastapi.testclient import TestClient

from library_lots.api import app as api
from library_lots.steam.importer import ImportErrorState

client = TestClient(api.app)


def test_import_endpoint_returns_normalized_rows(monkeypatch):
    monkeypatch.setattr(
        api,
        "import_library",
        lambda _: {
            "steamid": "76561198000000000",
            "name": "Synthetic",
            "imported_at": "time",
            "games": [{"appid": 1, "name": "Example", "playtime_forever": 0}],
            "partial": False,
            "reported_count": 1,
        },
    )
    response = client.post("/api/library/import", json={"profile": "synthetic"})
    assert response.status_code == 200
    row = response.json()["games"][0]
    assert row["playtime_minutes"] == 0 and row["current_price_minor"] is None


def test_import_errors_return_only_safe_codes(monkeypatch):
    def fail(_):
        raise ImportErrorState("rate_limited")

    monkeypatch.setattr(api, "import_library", fail)
    response = client.post("/api/library/import", json={"profile": "synthetic"})
    assert response.status_code == 429
    assert response.json() == {"detail": "rate_limited"}


def test_snapshot_enrichment_uses_only_imported_appids(monkeypatch):
    from library_lots.steam import store

    monkeypatch.setattr(
        api,
        "import_library",
        lambda _: {
            "steamid": "76561198000000000",
            "name": "Synthetic",
            "imported_at": "time",
            "games": [{"appid": 77, "name": "Game", "playtime_forever": 60}],
            "partial": False,
            "reported_count": 1,
        },
    )
    seen = []
    monkeypatch.setattr(
        store, "enrich", lambda rows, *, stop: seen.extend(r["appid"] for r in rows) or rows
    )
    token = client.post("/api/library/import", json={"profile": "synthetic"}).json()["token"]
    response = client.post("/api/library/enrich", json={"token": token, "games": [{"appid": 999}]})
    assert response.status_code == 200 and seen == [77]
    assert client.post("/api/library/enrich", json={"token": "stale"}).status_code == 409


def test_analysis_endpoint_filters_snapshot(monkeypatch):
    from library_lots.charts import figures

    monkeypatch.setattr(figures, "figures", lambda _: {})
    api.snapshot.clear()
    api.snapshot.update(
        token="fixture",
        games=[
            {
                "appid": 2,
                "name": "Known",
                "playtime_minutes": 30,
                "current_price_minor": 500,
                "currency": "USD",
                "region": "US",
                "price_basis": "final individual price",
                "genres": ["Puzzle"],
            }
        ],
    )
    response = client.post("/api/library/analyze", json={"token": "fixture", "name": "known"})
    assert response.status_code == 200
    assert response.json()["value"][0]["cost_per_hour"] == 10
    assert client.post("/api/library/analyze", json={"token": "old"}).status_code == 409


def test_switch_profile_while_store_enrichment_is_in_flight(monkeypatch):
    from library_lots.steam import store

    monkeypatch.setattr(
        api,
        "import_library",
        lambda profile: {
            "name": profile,
            "imported_at": "time",
            "games": [{"appid": int(profile), "name": profile, "playtime_forever": 0}],
            "partial": False,
        },
    )
    started, release = Event(), Event()

    def wait_for_switch(rows, *, stop):
        started.set()
        assert release.wait(5)
        assert stop()
        return rows

    monkeypatch.setattr(store, "enrich", wait_for_switch)
    first = client.post("/api/library/import", json={"profile": "91"}).json()["token"]
    with ThreadPoolExecutor(max_workers=1) as worker:
        previous = worker.submit(client.post, "/api/library/enrich", json={"token": first})
        try:
            assert started.wait(5)
            response = client.post("/api/library/import", json={"profile": "92"})
            assert response.status_code == 200
            second = response.json()["token"]
        finally:
            release.set()
        assert previous.result(timeout=5).status_code == 409

    assert client.post("/api/library/analyze", json={"token": first}).status_code == 409
    current = client.post("/api/library/analyze", json={"token": second}).json()
    assert [row["appid"] for row in current["games"]] == [92]


def test_synthetic_import_to_enriched_analysis(monkeypatch):
    from library_lots.steam import store

    store._cache.clear()
    monkeypatch.setattr(
        api,
        "import_library",
        lambda _: {
            "steamid": "76561198000000000",
            "name": "Synthetic",
            "imported_at": "time",
            "games": [
                {"appid": 91, "name": "Played", "playtime_forever": 60},
                {"appid": 92, "name": "Unplayed", "playtime_forever": 0},
            ],
            "partial": False,
            "reported_count": 2,
        },
    )
    real_enrich = store.enrich
    monkeypatch.setattr(
        store,
        "enrich",
        lambda rows, *, stop: real_enrich(
            rows,
            lambda _: {
                "price_overview": {"currency": "USD", "final": 500},
                "genres": [{"description": "Puzzle"}],
            },
            stop=stop,
        ),
    )
    token = client.post("/api/library/import", json={"profile": "synthetic"}).json()["token"]
    assert client.post("/api/library/enrich", json={"token": token}).status_code == 200
    result = client.post("/api/library/analyze", json={"token": token}).json()
    assert result["value"][0]["appid"] == 91
    assert result["value"][0]["cost_per_hour"] == 5
    assert result["similar"][0]["appid"] == 92
    assert set(result["figures"]) == {"value", "genres"}
