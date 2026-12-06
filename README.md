# Library Lots

Library Lots is a local web app that helps you choose what to play from your Steam library. It ranks played games by the lowest current Steam price per recorded hour, excluding free games from that ranking, and suggests unplayed games based on genres you spend time playing. The app also shows playtime totals, charts, and matching tables. The value estimate uses current US Steam Store prices in USD. Actual purchase prices are unavailable.

## Instructions for Build and Use

Steps to build and/or run the software:

1. From `Backend/`, copy `.env.example` to `.env` and set `STEAM_WEB_API_KEY` in that local file. Steam imports require an internet connection.
2. Follow the [backend setup commands](DEVELOPMENT.md#backend) to create the Python 3.13 virtual environment, install the pinned packages, and start the API on `127.0.0.1:8000`. Keep that terminal running.
3. In a second terminal, open `Frontend/` and run `npm ci`, `npm run build`, and `npm exec -- vite preview --host 127.0.0.1 --port 5173 --strictPort`. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

Instructions for using the software:

1. Open [Library Lots](http://127.0.0.1:5173/), enter your SteamID64 or Steam Community profile URL, and select **Load library**. Your Steam profile and game details must be public.
2. Use **Library** to search, filter, or sort your games. Open **Statistics** for playtime totals, genre breakdowns, and Steam Store data coverage.
3. Under **Pick a game**, choose **Current-price value opportunities** for the lowest cost per hour or **Similar unplayed games** for recommendations with matching genres and played-game examples.

## Development Environment

To recreate the development environment, you need the following software and/or libraries with the specified versions:

* Frontend toolchain used for local testing: Node.js 24.20.0 and npm 11.19.0. The app uses React 19.3.1 and Vite 8.3.8. Dependencies are pinned in `Frontend/package-lock.json`.
* Backend: Python 3.13 in a virtual environment, FastAPI 0.115.6, and Uvicorn 0.34.0. Use `uv` to install the packages pinned in `Backend/requirements.lock`.
* Analysis and charts: Polars 1.19.0 for filters, sorting, and aggregation, NumPy 2.2.1 for similarity, and Lets-Plot 4.6.2 for charts.

## Useful Websites to Learn More

I found these websites useful in developing this software:

* [Steamworks Web API documentation](https://partner.steamgames.com/doc/webapi_overview)
* [Polars user guide](https://docs.pola.rs/)
* [Lets-Plot documentation](https://lets-plot.org/)

## Future Work

The following items I plan to fix, improve, and/or add to this project in the future:

* [ ] Complete the manual review at desktop and mobile widths, including keyboard navigation and chart readability.
* [ ] Prevent duplicate metadata requests when running the React development build.
* [ ] Make it easier to tell when Steam Store data is unavailable and when a retry may help.
