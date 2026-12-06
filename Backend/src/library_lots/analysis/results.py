"""Version 1 analysis: lifetime hours; equal allocation among a game's genres.

Value ranking v2 compares positive current prices per recorded hour, lowest first.
Similarity is cosine against the lifetime-hour genre vector. Each played game's
hours are split equally across its unique genres. Candidate vectors are binary.
Scores are relative similarities, not probabilities or evidence of enjoyment.
Ties use case-folded name then AppID. Recent minutes are reported separately.
"""

import numpy as np
import polars as pl

from library_lots.analysis.dataset import SCHEMA


def analyze(rows, name="", status="all", genre="", sort="name"):
    frame = pl.DataFrame(rows, schema=SCHEMA, strict=False) if rows else pl.DataFrame()
    if frame.is_empty():
        return {
            "games": [],
            "stats": {
                "total_hours": 0,
                "count": 0,
                "played": 0,
                "unplayed": 0,
                "unknown": 0,
                "genres": [],
                "recent_hours": 0,
                "price_coverage": 0,
                "genre_coverage": 0,
            },
            "value": [],
            "unplayed": [],
            "similar": [],
        }
    frame = frame.with_columns(pl.col("playtime_minutes").cast(pl.Int64, strict=False))
    evidence = frame.filter(pl.col("playtime_minutes") > 0)
    if name:
        frame = frame.filter(
            pl.col("name").fill_null("").str.to_lowercase().str.contains(name.lower(), literal=True)
        )
    if status == "played":
        frame = frame.filter(pl.col("playtime_minutes") > 0)
    elif status == "unplayed":
        frame = frame.filter(pl.col("playtime_minutes") == 0)
    if genre:
        frame = frame.filter(pl.col("genres").list.contains(genre).fill_null(False))
    frame = frame.with_columns(pl.col("name").fill_null("").str.to_lowercase().alias("_name"))
    frame = (
        frame.sort(
            ["playtime_minutes", "_name", "appid"], descending=[True, False, False], nulls_last=True
        )
        if sort == "hours"
        else frame.sort(["_name", "appid"])
    )
    games = (
        frame.with_columns(
            (pl.col("playtime_minutes") / 60).alias("hours"),
            (pl.col("current_price_minor") / 100).alias("price"),
        )
        .drop("_name")
        .to_dicts()
    )
    played = frame.filter(pl.col("playtime_minutes") > 0)
    unplayed = frame.filter(pl.col("playtime_minutes") == 0)
    known = frame.filter(pl.col("playtime_minutes").is_not_null())
    total = known.select(pl.col("playtime_minutes").sum()).item() or 0
    recent = frame.select(pl.col("recent_minutes").sum()).item() or 0
    weighted = []
    for row in played.to_dicts():
        labels = sorted(set(row.get("genres") or []))
        for label in labels:
            weighted.append({"genre": label, "hours": row["playtime_minutes"] / 60 / len(labels)})
    grouped = (
        pl.DataFrame(weighted)
        .group_by("genre")
        .agg(pl.col("hours").sum())
        .sort(["hours", "genre"], descending=[True, False])
        .to_dicts()
        if weighted
        else []
    )
    eligible = (
        played.filter(
            (pl.col("current_price_minor") > 0)
            & (pl.col("currency") == "USD")
            & (pl.col("region") == "US")
            & (pl.col("price_basis") == "final individual price")
        )
        .with_columns(
            (pl.col("playtime_minutes") / 60).alias("hours"),
            (pl.col("current_price_minor") / 100).alias("price"),
            (pl.col("current_price_minor") / 100 / (pl.col("playtime_minutes") / 60)).alias(
                "cost_per_hour"
            ),
        )
        .sort(["cost_per_hour", "_name", "appid"])
    )
    value = eligible.drop("_name").to_dicts()
    weights = {}
    for row in evidence.to_dicts():
        row_labels = sorted(set(row.get("genres") or []))
        for label in row_labels:
            weights[label] = weights.get(label, 0) + row["playtime_minutes"] / 60 / len(row_labels)
    labels = sorted(weights)
    vector = np.array([weights[x] for x in labels], dtype=float)
    similar = []
    for row in unplayed.to_dicts():
        candidate = set(row.get("genres") or [])
        v = np.array([float(x in candidate) for x in labels])
        denom = np.linalg.norm(vector) * np.linalg.norm(v)
        score = float(np.dot(vector, v) / denom) if denom else 0.0
        if score > 0:
            matches = sorted(candidate.intersection(labels))
            examples = [
                {"name": p.get("name"), "minutes": p["playtime_minutes"]}
                for p in evidence.to_dicts()
                if candidate.intersection(p.get("genres") or [])
            ]
            examples.sort(key=lambda p: (-p["minutes"], (p["name"] or "").casefold()))
            similar.append({**row, "score": score, "matches": matches, "examples": examples[:3]})
    similar.sort(key=lambda r: (-r["score"], (r.get("name") or "").casefold(), r["appid"]))
    return {
        "games": games,
        "stats": {
            "total_hours": total / 60,
            "count": frame.height,
            "played": played.height,
            "unplayed": unplayed.height,
            "unknown": frame.height - known.height,
            "genres": grouped,
            "recent_hours": recent / 60,
            "price_coverage": frame.filter(pl.col("current_price_minor").is_not_null()).height,
            "genre_coverage": frame.filter(pl.col("genres").list.len() > 0).height,
        },
        "value": value,
        "unplayed": unplayed.to_dicts(),
        "similar": similar,
    }
