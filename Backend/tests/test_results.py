import json
from pathlib import Path
from library_lots.analysis.results import analyze
from library_lots.steam.store import enrich, metadata, _cache


def fixture():
    return json.loads(
        (Path(__file__).resolve().parents[2] / "Data/fixtures/library_v1.json").read_text(
            encoding="utf-8"
        )
    )["games"]


def test_known_value_statistics_and_similarity():
    result = analyze(fixture())
    assert [(r["appid"], r["cost_per_hour"]) for r in result["value"]] == [
        (101, 15),
        (105, 15),
    ]
    assert result["stats"]["total_hours"] == 4
    assert result["stats"]["played"] == 3
    assert result["stats"]["unplayed"] == 1
    assert result["stats"]["unknown"] == 1
    assert result["stats"]["genres"] == [
        {"genre": "Adventure", "hours": 2},
        {"genre": "Puzzle", "hours": 2},
    ]
    assert result["similar"][0]["appid"] == 103
    assert result["similar"][0]["matches"] == ["Puzzle"]


def test_filters_and_empty_results():
    result = analyze(fixture(), name="un", status="unplayed", genre="Puzzle")
    assert [r["appid"] for r in result["games"]] == [103]
    assert result["value"] == [] and [r["appid"] for r in result["similar"]] == [103]
    assert analyze([])["stats"]["unknown"] == 0


def test_value_ranks_lowest_paid_cost_first_and_keeps_free_games_in_the_library():
    rows = fixture()
    rows.append(dict(rows[0], appid=106, name="Long play", playtime_minutes=600))
    result = analyze(rows)
    assert [(row["appid"], row["cost_per_hour"]) for row in result["value"]] == [
        (106, 3),
        (101, 15),
        (105, 15),
    ]
    free_only = analyze(rows, name="Free Flight")
    assert free_only["value"] == []
    assert free_only["stats"]["total_hours"] == 1
    assert free_only["games"][0]["price"] == 0


def test_filtered_candidates_use_played_evidence_from_the_owned_library():
    result = analyze(fixture(), status="unplayed")
    assert [row["appid"] for row in result["similar"]] == [103]
    assert all(
        row["appid"] in {game["appid"] for game in result["games"]} for row in result["similar"]
    )


def test_price_boundaries_and_mismatch():
    rows = fixture()
    rows[0]["playtime_minutes"] = 30
    rows[1]["current_price_minor"] = 100
    rows[1]["currency"] = "EUR"
    rows[4]["current_price_minor"] = None
    result = analyze(rows)
    assert [(r["appid"], r["cost_per_hour"]) for r in result["value"]] == [(101, 60)]


def test_store_price_missing_free_and_retry():
    _cache.clear()
    paid = metadata(
        1,
        lambda _: {
            "price_overview": {"currency": "USD", "final": 450},
            "genres": [{"description": "Puzzle"}],
        },
    )
    assert paid["current_price_minor"] == 450 and paid["genres"] == ["Puzzle"]
    assert metadata(2, lambda _: {"is_free": True})["current_price_minor"] == 0
    assert metadata(3, lambda _: None)["current_price_minor"] is None
    assert metadata(3, lambda _: {"is_free": True})["current_price_minor"] == 0
    assert len(enrich([{"appid": 4}], lambda _: None)) == 1


def test_figures_render_from_fixture_results():
    from library_lots.charts.figures import chart_data, figures

    rows = fixture()
    rows.append(dict(rows[0], appid=106, name="Long play", playtime_minutes=600, genres=[]))
    result = analyze(rows)
    value_data, genre_data = chart_data(result)
    assert value_data["cost"] == [3, 15, 15]
    assert genre_data["hours"] == [2, 2]
    output = figures(result)
    assert "<svg" in output["value"] and "<svg" in output["genres"]
    assert "Clockwork" in output["value"]
    assert "Adventure" in output["genres"]
    assert figures(analyze([])) == {}
    single = analyze(fixture()[:1])
    single["value"][0]["name"] = "A very long game title " * 5
    label = chart_data(single)[0]["game"][0]
    assert label.startswith("101 · ")
    assert len(label.splitlines()) == 3 and label.endswith("…")
    assert "A very long" in figures(single)["value"]


def test_similarity_missing_metadata_and_ties():
    rows = fixture()
    duplicate = dict(rows[2], appid=106, name="Alpha")
    rows.append(duplicate)
    assert [row["appid"] for row in analyze(rows)["similar"]] == [106, 103]
    for row in rows:
        row["genres"] = None
    result = analyze(rows)
    assert result["similar"] == [] and result["stats"]["genres"] == []
    assert analyze(rows, genre="Puzzle")["games"] == []


def test_store_rate_limit_stops_remaining_requests():
    from library_lots.steam.store import StoreRateLimited

    _cache.clear()
    calls = []

    def limited(appid):
        calls.append(appid)
        raise StoreRateLimited()

    rows = enrich([{"appid": 11}, {"appid": 12}], limited)
    assert calls == [11]
    assert [r["enrichment_status"] for r in rows] == ["rate_limited", "not_requested"]


def test_retry_reaches_previously_unrequested_apps(monkeypatch):
    from library_lots.steam import store

    _cache.clear()
    monkeypatch.setattr(store, "MAX_APPS", 1)
    calls = []

    def fetch(appid):
        calls.append(appid)
        return None

    rows = [
        {"appid": 31, "enrichment_status": "unavailable"},
        {"appid": 32, "enrichment_status": "not_requested"},
    ]
    result = enrich(rows, fetch)
    assert calls == [32]
    assert [row["appid"] for row in result] == [31, 32]


def test_zero_unknown_and_no_match_are_never_recommended():
    rows = fixture()
    rows[0]["genres"] = ["Action"]
    rows[1]["genres"] = ["Action"]
    rows[4]["genres"] = ["Action"]
    assert analyze(rows)["similar"] == []
    rows[3]["genres"] = ["Action"]
    assert all(row["appid"] != 104 for row in analyze(rows)["similar"])
    for row in rows:
        row["playtime_minutes"] = 1
    assert analyze(rows)["similar"] == []
    for row in rows:
        row["playtime_minutes"] = 0
    assert analyze(rows)["value"] == []
    assert analyze(rows)["similar"] == []


def test_cache_expiration_and_capacity(monkeypatch):
    from library_lots.steam import store

    _cache.clear()
    monkeypatch.setattr(store, "MAX_CACHE", 1)
    now = [100.0]
    monkeypatch.setattr(store.time, "monotonic", lambda: now[0])
    calls = []

    def fetch(appid):
        calls.append(appid)
        return {"is_free": True, "genres": [{"description": "Puzzle"}]}

    metadata(21, fetch)
    metadata(21, fetch)
    assert calls == [21]
    now[0] += store.TTL + 1
    metadata(21, fetch)
    metadata(22, fetch)
    assert calls == [21, 21, 22]
    assert len(_cache) == 1 and 22 in _cache


def test_similarity_known_unequal_scores_and_repeatability():
    import math

    rows = fixture()
    rows[4]["playtime_minutes"] = 180
    rows.append(dict(rows[2], appid=106, name="Adventure candidate", genres=["Adventure"]))
    first = analyze(rows)["similar"]
    second = analyze(rows)["similar"]
    assert [row["appid"] for row in first] == [103, 106]
    assert math.isclose(first[0]["score"], 4 / math.sqrt(20))
    assert math.isclose(first[1]["score"], 2 / math.sqrt(20))
    assert first == second


def test_malformed_store_prices_and_invalid_playtime_are_excluded():
    from library_lots.analysis.dataset import normalize

    _cache.clear()
    for appid, invalid in [(201, -1), (202, True), (203, "500")]:
        row = metadata(
            appid,
            lambda _, v=invalid: {
                "price_overview": {"currency": "USD", "final": v},
            },
        )
        assert row["current_price_minor"] is None
    frame, partial = normalize([{"appid": 204, "name": "Invalid", "playtime_forever": -1}], "time")
    assert partial and frame["playtime_minutes"].to_list() == [None]
    assert analyze(frame.to_dicts())["value"] == []
