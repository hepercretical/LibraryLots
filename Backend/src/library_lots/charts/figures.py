"""Lets-Plot SVG figures generated in memory from the analysis result tables."""

from textwrap import fill

from lets_plot import aes, coord_flip, geom_bar, ggplot, ggsize, labs, scale_x_discrete
from lets_plot.plot.core import _to_svg


def chart_data(result):
    """Select exactly the rows and values rendered in the figures."""
    value = result["value"][:10]
    genres = result["stats"]["genres"][:10]
    return (
        {
            "game": [
                fill(f"{r['appid']} · {r['name'] or 'App'}", 32, max_lines=3, placeholder="…")
                for r in value
            ],
            "cost": [r["cost_per_hour"] for r in value],
        },
        {
            "genre": [
                fill(f"{rank}. {r['genre']}", 32, max_lines=3, placeholder="…")
                for rank, r in enumerate(genres, 1)
            ],
            "hours": [r["hours"] for r in genres],
        },
    )


def figures(result):
    value, genres = chart_data(result)
    output = {}
    if value["game"]:
        plot = (
            ggplot(value, aes(x="game", y="cost"))
            + geom_bar(stat="identity")
            + scale_x_discrete(limits=list(reversed(value["game"])))
            + coord_flip()
            + labs(title="Lowest current-price cost per hour", x="Game", y="USD per recorded hour")
            + ggsize(700, max(220, 100 + 54 * len(value["game"])))
        )
        output["value"] = _to_svg(plot, None)
    if genres["genre"]:
        plot = (
            ggplot(genres, aes(x="genre", y="hours"))
            + geom_bar(stat="identity")
            + scale_x_discrete(limits=list(reversed(genres["genre"])))
            + coord_flip()
            + labs(title="Recorded playtime by genre", x="Genre", y="Allocated hours")
            + ggsize(700, max(220, 100 + 54 * len(genres["genre"])))
        )
        output["genres"] = _to_svg(plot, None)
    return output
