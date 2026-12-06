- [x] The final project must include at least 1 dataset.
- [x] Software written in Python analyzes and answers two questions about the data.
- [x] At least 1 use of a filter.
- [x] At least 1 use of a sort.
- [x] At least one use of aggregation.

# Library Lots numbered delivery plan

All five boxes above must be completed and verified by **November 24, 2026
(11/24/2026)**. They are requirements, not claims of completed work.

## Delivery contract

One sprint delivers a complete local React/Vite application with a Python
backend. All design and functionality must be complete by November 24 and ready
for local use and final testing that day. Target feature integration November 23
to leave November 24 for the handoff, final tests and corrections. These targets
are a proposed work sequence within the human's deadline, not evidence of capacity
or completed implementation. Raise blockers early; only the human can change scope.

No hosting, database, Neon or Netlify work is included. Live imports use public
Steam accounts via Steam's official Web API, supplemented by free public Steam
data/API endpoints for prices and metadata. Do not download the entire Steam
catalog just to enrich one account.

**SECURE.md and LEGAL.md are dormant and must not be read or used in agent work
through November 29 inclusive. Their first eligible use is November 30, 2026
(America/Denver).** The current authorized rewrite is the only exception.
The November 24 milestone has no acceptance gates drawn from those documents.
AGENTS.md's independent workflow and secret-handling rules remain active.

Read the human-maintained [EXPECTATIONS.md](EXPECTATIONS.md) before implementing
a segment. Do not edit it. Resolve new requirements with the human; do not assume
an incomplete expectations document grants new scope.

## Daily schedule: November 16-24, 2026

Each calendar day below has at least one numbered plan and a concrete expected
outcome. Dates use America/Denver. Follow dependencies within each day, and include
the owning segment's tests and data/error states in that day's work. This table
summarizes the detailed acceptance criteria below; it does not mark work complete
or authorize implementation outside the human's requested task.

| Date | Numbered plans | Expected outcome by the end of the day |
| --- | --- | --- |
| 11/16/2026 | Plan-01, Plan-02 | Confirm Steam contracts, scaffold the local services and verify their connection. |
| 11/17/2026 | Plan-03 | Review the complete screen/interaction design. |
| 11/18/2026 | Plan-04, Plan-05 | Import a public Steam library and normalize it into a typed analysis dataset with repeatable synthetic tests. |
| 11/19/2026 | Plan-06 | Enrich owned games with current Steam prices and available genres/themes, including region/currency, coverage and retry behavior. |
| 11/20/2026 | Plan-07, Plan-08 | Complete Python cost-per-hour ranking and playtime/preference aggregates, with verified filters, sorts and aggregation. |
| 11/21/2026 | Plan-09, Plan-10 | Complete explainable NumPy-based unplayed-game ranking and Python-generated Lets-Plot figures with matching tables. |
| 11/22/2026 | Plan-11, Plan-12 | Complete the library/statistics interface and both game-picking journeys, including filters, explanations and recovery states. |
| 11/23/2026 | Plan-13 | Integrate and verify the full local app, finish all design/functionality, and freeze features for the final handoff. |
| 11/24/2026 | Plan-14 | Deliver the functional local app ready for use and final testing; complete human review, regression fixes and requirement evidence. |

At each daily handoff, compare actual results with the assigned acceptance
criteria and report blockers and remaining work. If dependencies or effort put
November 24 at risk, ask the human for a scope/timing decision immediately; do not
silently defer required features or replace live functionality with mock results.
The five requirements at the top remain due November 24. Plan-15 is outside this
nine-day schedule and cannot move deferred-document work into these dates.

## Required analytical answers and evidence

1. **Which played owned game with a positive current Steam store price has the
   lowest price per recorded hour?** This identifies the best value by current
   store price and recorded playtime. Purchase prices are unavailable.
2. **Which owned, unplayed games most closely match the genres/themes of played
   games, with stronger evidence from frequently played games?** Explain matches
   using available metadata and playtime; never promise enjoyment.

| Required technique | Planned use | Verification |
| --- | --- | --- |
| Dataset | Normalized imported Steam library joined by AppID to Steam metadata | Typed schema, provenance, timestamps and repeatable synthetic fixture |
| Python analysis | Both questions and supporting statistics in Polars/NumPy | Known-answer Python tests and working local UI |
| Filter | Unplayed candidates; played games with positive comparable prices for value ranking | Explicit Polars filter and boundary tests |
| Sort | Ascending cost/hour and descending recommendation scores | Stable ordering and tie tests |
| Aggregation | Total hours and playtime grouped by genre/theme | Explicit Polars aggregation with known totals |
| Lets-Plot | Value ranking and preference summary charts | Python-generated figures matching result tables |

The imported dataset is required for real functionality. A clearly labeled
synthetic dataset supports repeatable tests; it does not prove live import.
All acceptance criteria below begin unchecked. Record actual commands, test
results, limitations and human reviews when work is requested and verified.

## Plan-01: Confirm Steam data contracts

**Target:** November 16, 2026. **Dependencies:** none.

Official starting references: [Web API overview](https://partner.steamgames.com/doc/webapi_overview),
[IPlayerService](https://partner.steamgames.com/doc/webapi/IPlayerService),
[ISteamUser](https://partner.steamgames.com/doc/webapi/ISteamUser) and
[IStoreService](https://partner.steamgames.com/doc/webapi/IStoreService).
The documentation review does not establish a successful live library/metadata
import. Verify actual endpoint responses during this segment.

- [x] Record the supported input forms: SteamID64 string and Steam Community
      /profiles/<SteamID64> or /id/<vanity> profile URL.
- [x] Identify public Web API methods for vanity resolution, player summaries,
      owned games and optional recent playtime; use the public host with a user
      key where required, not publisher-only access.
- [x] Verify the free public Steam metadata endpoint(s) for current prices,
      genres and any themes/tags before making downstream assumptions.
- [x] Record sample field shapes, response limitations, region/currency and
      missing-price/metadata behavior without exposing keys or personal records.
- [x] Record which endpoints are officially documented and which are public
      Steam Store endpoints without a verified stable documentation contract.
      Do not describe endpoint availability as proven until checked.
- [x] Confirm an accessible public account for a bounded live check with the
      human during implementation; never request a Steam password.

## Plan-02: Scaffold the local development environment

**Target:** November 16, 2026. **Dependencies:** Plan-01 contracts.

- [x] Create React/Vite frontend and a small Python HTTP backend with separate
      dev processes; select framework, Python version and dependencies explicitly.
- [x] Include Polars, NumPy, lets-plot, pytest and reviewed lint/format tools in
      repeatable Python dependency configuration and an isolated .venv.
- [x] Provide all frontend scripts listed in AGENTS.md, lockfile, test setup
      and matching ESLint/Prettier configuration.
- [x] Document exact install, dev, test, lint, format and build commands in
      project guidance or package configuration, leaving README.md untouched.
- [x] Keep services local, route frontend requests to the Python API, and provide
      safe placeholder-only environment examples and appropriate ignore coverage.
- [x] Verify a frontend-to-backend health request; do not add a database or hosting.

Verification completed November 16, 2026; commands, results and limitations are
recorded in [DEVELOPMENT.md](../DEVELOPMENT.md#plan-02-verification-november-16-2026).

## Plan-03: Design the complete user journey

**Target:** November 17, 2026. **Dependencies:** Plan-01.

- [x] Design import, library, statistics, value ranking and unplayed recommendation
      views with all loading/validation/empty/error/partial/success states.
- [x] Define navigation, profile switching, refresh and back behavior, preserving
      useful filters without showing one profile's results as another's.
- [x] Define responsive tables/lists, shared controls, design tokens and readable
      chart/table equivalents using DESIGN.md, STYLE_GUIDE.md and HUMAN.md.
- [x] Human reviews the proposed main journey and visual direction; record
      feedback without claiming an unperformed review.

On November 18 the human approved the proposed journey, profile-switching
behavior, palette and responsive direction in [the design proposal](../PLAN_03_DESIGN_PROPOSAL.md).
The proposal was subsequently expanded with a view-state matrix and concrete
error and chart tokens. Those additions have not had a separate human review;
no visual browser review is claimed. Text color contrast was calculated for
the proposed primary, muted, error and secondary-chart pairings; rendered
contrast and responsive behavior remain implementation checks.

## Plan-04: Import public Steam accounts

**Target:** November 18, 2026. **Dependencies:** Plan-02, Plan-03.

- [x] Accept SteamID64 and both profile URL forms, resolve vanity names through
      Steam and preserve identity values as strings.
- [x] Fetch public profile/library information through backend Steam adapters.
      Keep requests bounded and keys backend-only.
- [x] Handle invalid input, unresolved users, hidden game details, unavailable
      responses, rate limiting and genuinely empty visible libraries distinctly.
- [x] Prevent duplicate refresh requests and stale-response overwrites when
      changing accounts; provide progress, cancel/recovery and retry as appropriate.
- [x] Tests mock Steam responses; a separately recorded live check verifies the
      chosen public account when credentials and connectivity are available.

The November 18 live importer check and its limitations are recorded in
[DEVELOPMENT.md](../DEVELOPMENT.md#public-library-import-and-dataset). Mocked
backend and frontend tests passed; this check did not verify store enrichment.

## Plan-05: Build the normalized analysis dataset

**Target:** November 18, 2026. **Dependencies:** Plan-04.

- [x] Define one row per AppID for the selected account with known playtime in
      minutes, nullable recent playtime and source/import timestamps.
- [x] Define join fields for nullable current price, currency, region, price
      basis, genres/themes and enrichment status; preserve missing versus zero.
- [x] Normalize types with Polars; specify duplicate/malformed-row handling and
      distinguish a partial import from a complete available response.
- [x] Add a documented synthetic fixture with manually checkable answers, covering
      played/unplayed games, missing data, free games, ties and multiple genres.
- [x] Keep real account snapshots and generated private artifacts out of Git;
      do not silently save long-term account history.

The schema, partial-import policy and fixture are described in
[DEVELOPMENT.md](../DEVELOPMENT.md#public-library-import-and-dataset) and
[Data/fixtures/README.md](../Data/fixtures/README.md). Automated dataset tests
passed on November 18; prices and genres await Plan-06 enrichment.

## Plan-06: Enrich owned games with Steam metadata

**Target:** November 19, 2026. **Dependencies:** Plan-01, Plan-05.

- [x] Fetch only needed owned AppIDs from verified free public Steam sources.
      Record currency/region, retrieval time and metadata coverage.
- [x] Use the current final individual-game price, including an active discount
      when returned; do not substitute bundles or historical purchase costs.
- [x] Preserve unavailable/delisted/regional prices as unknown, and confirmed
      free prices as zero. Select an explicit store region; do not infer the
      account owner's region or convert currencies without a separate decision.
- [x] Use a bounded, expiring metadata cache and bounded concurrency/retries.
      Make partial enrichment visible and retryable.
- [x] Never invent genres/themes, expand to paid/non-Steam providers, or claim
      unavailable metadata works. Report endpoint blockers promptly.

## Plan-07: Implement current-price cost-per-hour analysis

**Target:** November 20, 2026. **Dependencies:** Plan-05, Plan-06.

- [x] In Python calculate hours = recorded_minutes / 60 and current-price
      cost/hour = current_price / hours when both values are known and positive.
- [x] Filter eligible rows with Polars and sort lowest cost/hour first with
      deterministic ties; compare one currency/region/price basis at a time.
- [x] Keep zero-hour games in a separate Unplayed group with no numeric cost/hour.
      Explain the exclusion of zero prices, missing prices and unknown playtime.
- [x] Show the lowest eligible result and ranked alternatives with price, hours,
      currency, timestamp and the current-price estimate explanation.
- [x] Tests cover known arithmetic, subhour playtime, zero price/hours, nulls,
      malformed values, ties, no eligible games and currency mismatch.

December 5 best-value revision: the ranking and figure exclude games with a
zero current price. In the regression test, a 30 USD game with ten hours ranks
first at 3 USD/hour, ahead of two 15 USD/hour games. The free game still appears
in the library and totals. The backend suite passed 37 tests and the frontend
suite passed 15. Lint, format and build checks passed, and the restarted local
backend answered the Vite health request.

## Plan-08: Aggregate playtime and preference evidence

**Target:** November 20, 2026. **Dependencies:** Plan-05, Plan-06.

- [x] Use Polars to calculate total recorded hours, played/unplayed counts and
      grouped genre/theme playtime, with documented missing-value denominators.
- [x] Keep account totals distinct from grouped totals: games can have multiple
      labels, so attribute weights explicitly rather than double-count silently.
- [x] Use recorded lifetime playtime and, where supplied, recent playtime as
      evidence; do not claim session frequency or completed-game status.
- [x] Test known totals, overlapping genres, unknown labels, empty datasets and
      zero playtime. Return computed results to the UI.

## Plan-09: Rank similar unplayed games

**Target:** November 21, 2026. **Dependencies:** Plan-08.

- [x] Define and version an explainable Python scoring method using shared
      Steam genres/themes and playtime-weighted preference evidence. Use NumPy
      for vector/scoring calculations and document normalization and tie handling.
- [x] Consider only owned games with known zero recorded minutes as unplayed.
      A missing playtime value never qualifies as zero.
- [x] Give greater influence to stronger playtime evidence; document any use of
      lifetime/recent hours without equating hours with enjoyment or sessions.
- [x] Return ranked candidates and reasons naming matching attributes and played
      examples; describe scores as similarity rather than calibrated probability.
- [x] Handle no played games, no unplayed games, no usable metadata, zero-vector
      profiles and no positive matches without fabricated recommendations.
- [x] Verify hand-checkable orderings, ties and determinism with Python tests.

## Plan-10: Generate analytical plots in Python

**Target:** November 21, 2026. **Dependencies:** Plan-07, Plan-08, Plan-09.

- [x] Use Lets-Plot to generate a cost/hour ranking figure and genre/theme
      preference summary from the same Python results shown in the tables.
- [x] Define a local plot delivery format and dependencies; any browser renderer
      only displays Python-generated plots and does not recalculate analysis.
- [x] Include labels, units, currency, source/time and accessible text/table
      equivalents, with empty/single-result/long-name behavior.
- [x] Verify chart values, renderability and agreement with fixture answers.

## Plan-11: Complete the library and statistics interface

**Target:** November 22, 2026. **Dependencies:** Plan-03 through Plan-08.

- [x] Show imported public profile information, library rows and Python-computed
      counts/hours with coverage and last-updated information.
- [x] Provide useful name, played/unplayed and genre filters and supported sort
      controls; send analysis/filter/sort work to Python.
- [x] Show current price/currency, recorded hours and metadata availability without
      converting missing data to zero or a hidden library to an empty library.
- [x] Verify keyboard interaction, loading/error/retry/empty states, responsive
      layout and profile changes in colocated component/integration tests.

## Plan-12: Complete the game-picking journey

**Target:** November 22, 2026. **Dependencies:** Plan-07, Plan-09, Plan-10, Plan-11.

- [x] Users can switch between current-price value opportunities and similar
      unplayed games and inspect the reasons, figures and supporting tables.
- [x] Recommend only games returned in that account's available owned library.
      Make unavailable data and limits visible without implying purchase history.
- [x] Provide correct Steam game links and useful recovery for empty results;
      do not add purchases, installation or game-launch automation.
- [x] Both recommendations remain consistent with active account/filters and
      backend results through navigation, refresh and failed requests.

November 30 evidence: 35 Python tests passed, including cache expiry/capacity,
request bounds and rate-limit behavior, retry ordering, synthetic fixture values,
SVG generation and filtered recommendation candidates. The chart data passed
to Lets-Plot matches fixture values (15, 15 and 0 USD/hour; two genres at 2 hours).
Twelve frontend tests passed, including filter requests, missing metadata,
keyboard reset, profile changes, refresh filter retention, error recovery and
delayed response suppression. Python Ruff and Black, frontend ESLint, Prettier
and build checks passed. Tests are synthetic; they do not establish a live Steam
journey or a visual responsive/zoom review. Chart long-name rendering and the
complete cross-navigation recommendation behavior still need visual and broader
interaction verification, so those acceptance criteria remain unchecked.

Additional November 30 interaction coverage switches between both journeys,
changes the filter, verifies failure removes stale results, retries, and switches
the profile token. The shell test separately verifies filter retention on refresh
and reset on profile changes. Backend fixture tests verify that filtered
recommendations use the selected snapshot and return owned candidates. These are
mocked interactions, not a rendered-browser or human review.

Later November 30 component coverage added an empty genre-chart explanation and
a leading value result outside the scrollable table, including price, hours,
US/USD basis and retrieval time. A synthetic AppShell integration test submits a
profile by keyboard and checks enrichment, statistics, both figure/table pairs,
and the similarity view. Frontend Vitest passed 15 tests; ESLint, Prettier check
and build passed. The browser host and native pipe remained unavailable, so
rendered long-name, narrow-layout and live browser verification remain open.

## Plan-13: Integrate and freeze design/functionality

**Target:** November 23, 2026. **Dependencies:** Plan-01 through Plan-12.

November 24 follow-up: the current frontend regression has not been verified.
Vitest failed to spawn a sandbox worker (EPERM); an unrestricted fork worker
timed out, and a single-thread retry did not finish. Python pytest and frontend
lint also did not finish and were interrupted. Earlier passing checks do not
verify the current changes. The full browser/live journey remains unverified.

- [x] The full local journey works: profile input -> automatic Steam import ->
      normalized/enriched dataset -> library statistics -> both recommendations
      -> Lets-Plot figures and matching tables.
- [x] All planned designs and functionality are implemented; no fake values,
      dead buttons, coming-soon pages or hidden demo fallback remain.
- [x] Frontend lint/tests/build/format checks and Python lint/tests/format checks
      pass; actual commands/results and any unavailable checks are recorded.
- [x] Validate one bounded live public-account journey when setup permits, with
      actual endpoint/coverage limitations recorded separately from mocked tests.
- [x] Review the five top-level requirements with evidence. Escalate unresolved
      features before the November 24 deadline rather than silently dropping them.

November 30 requirement review: the synthetic fixture and the live normalized
131-row import provide datasets; Python returns both value and similarity
answers. Polars filter, sort and aggregation behavior has known-answer tests.
The prior November 24 handoff explicitly reported incomplete work and deadline
risk. Rendered browser and human review remain outstanding; this review does not
claim those checks passed.

November 30 current checks: `npm test -- --pool threads --maxWorkers 1`
passed 13 tests; `npm run lint`, `npm run build`, and `prettier --check .`
passed. Backend `python -m pytest -p no:cacheprovider` passed 35 tests;
`python -m ruff check src tests` and `python -m black --check src tests` passed.
Pytest reported one upstream Starlette/AnyIO deprecation warning.

November 30 bounded live API check: the local Vite proxy and Python backend
imported 131 rows from the selected public account at 18:59:35 UTC, then
enriched owned AppIDs through the public undocumented Steam Store appdetails
endpoint for US/USD final individual-game prices. The first enrichment returned
127 known prices, 130 genre entries and five partial rows; analysis returned 70
value rows, 58 similarity rows and both SVG figures. A follow-up import reused
cached complete entries and retried partial rows; coverage stayed 127/131 prices
and 130/131 genres, with retrieval timestamps from 18:59:35 to 19:01:16 UTC.
Steam Web API Terms and official documentation were reviewed on November 30.
This exercised the real local HTTP pipeline, not the browser presentation;
no human review or full rendered journey is claimed. The in-app browser host
and native computer-use pipe were unavailable during the attempted review.

Evidence for checked Plan-06 through Plan-10 criteria (November 23): Python
synthetic tests verify the US final-price basis, free and missing prices,
price/hour arithmetic and deterministic ties, weighted genre allocation and
similarity output. `Backend/src/library_lots/charts/figures.py` renders in-memory
Lets-Plot SVG from the same results; a synthetic test checks both figures. The
backend suite passed 31 tests, including a synthetic import-to-analysis API
journey. Commands from Backend: `.venv\Scripts\python.exe -m pytest -p
no:cacheprovider --tb=short`, `-m ruff check src tests`, and `-m black --check
src tests`. Commands from Frontend: `npm run lint`, `npm test` (eight tests),
`npm run build`, `npm run format`, and `npx prettier --check .`. Vitest required
unrestricted execution because sandboxed workers could not start. This does not establish live Store coverage,
complete UI behavior, chart accessibility or a human review. Remaining boxes
stay open until their full criteria are verified.

Audit on November 23 added known unequal similarity-score and repeatability tests,
plus malformed Store price and playtime exclusion tests. Backend pytest passed
33 tests; frontend Vitest passed eight tests. Python Ruff and Black checks passed.

Live-check evidence (November 23, about 11:16 AM America/Denver): a bounded
backend-only check of the human-selected public account imported 131 rows and
sampled 20 owned AppIDs from the US Store. Price coverage was 19/20 and genre
coverage 20/20; the partial dataset returned 12 value rows, seven similarity
rows and two SVG figures. This did not check the whole library's metadata or
exercise the browser. The live Steam Terms and official Web API documentation
were reviewed that day. See DEVELOPMENT.md for the remaining limitations.

## Plan-14: Final local testing and November 24 handoff

**Target:** November 24, 2026. **Dependencies:** Plan-13.

- [x] The complete functional app is ready for local use and final testing.
- [ ] Human checks both recommendations, import, filters/sorts, source labels,
      errors, back/refresh, mobile/wide layout, keyboard and plot/table agreement.
- [x] Fix regressions, repeat affected checks and record known issues honestly.
      Do not mark human/device or live API tests passed when not performed.
- [x] Record dataset/schema, two question answers, filter/sort/aggregation
      locations, NumPy scoring, Lets-Plot outputs and test evidence.
- [x] Verify protected files are unchanged and TIME_LOG.md reflects measured or
      labeled estimated Library Lots work without old-project totals.
- [x] Hand off exact local setup/run instructions in allowed guidance. No
      deployment, database or deferred-document gate is required for this milestone.

### December 5, 2026 verification

- The chart and table checks used the synthetic fixture through the real Python
  normalization, Store adapter with synthetic responses, analysis and Lets-Plot
  generation. The known value ranking is Clockwork and Tie at 15 USD/hour,
  followed by Free Flight at zero. Unstarted is the matching unplayed game.
  Adventure and Puzzle each receive two allocated hours. The full-text table
  and leading result retain long names. The plot wraps and truncates long axis
  labels with a visible ellipsis and keeps the AppID.
- Automated Chrome verification exercised a synthetic 131-row library at 1440,
  512, 390 and 320 CSS pixels. The 512-pixel viewport checked reflow equivalent
  to a 1024-pixel window at 200% zoom. Checks covered keyboard submission and chart
  scrolling, a long name, a single value result, both pick views, filters/sorts,
  browser back, refresh, unavailable analysis and retry, unresolved/hidden
  profiles, a confirmed empty library and missing Store coverage. Screenshots
  confirmed the wide chart labels and full narrow leading result. Vitest also
  checked loading, duplicate prevention, profile switching and refresh state.
- The regression tests reproduced profile import returning HTTP 429 during a
  previous profile's enrichment and refresh resetting the pick view. Profile
  imports and bounded Store enrichment now use separate locks. Obsolete
  enrichment stops before the next AppID and cannot publish stale results.
  Refresh preserves filters and the selected pick view. Profile changes clear
  both. A Store request already in flight can finish.
- The v1 schema is in `Backend/src/library_lots/analysis/dataset.py`. The fixture
  and its expected answers are in [Data/fixtures](../Data/fixtures/README.md).
  `Backend/src/library_lots/analysis/results.py` contains the Polars filters,
  ordering and aggregation and the NumPy cosine scoring.
  `Backend/src/library_lots/charts/figures.py` generates both Lets-Plot SVGs from
  the result rows. Setup and run commands are in [DEVELOPMENT.md](../DEVELOPMENT.md).
  On Windows, use `npm.cmd` in those commands if PowerShell blocks `npm.ps1`.
- Python 3.13.16 from the supported 3.13 series ran `python -m pytest -p
  no:cacheprovider` (36 passed), `python -m ruff check src tests` and
  `python -m black --check src tests`. Pytest reported one existing Starlette/
  AnyIO deprecation warning. Frontend `npm test -- --pool threads --maxWorkers 1`
  passed 15 tests. `npm run lint`, `npm run build`, `npm run format` and
  `npm exec -- prettier --check . --end-of-line auto` passed on the Windows
  checkout. The local Vite proxy returned the
  real Python health response at `http://127.0.0.1:5173/api/health`.
- The [Steam Web API Terms](https://steamcommunity.com/dev/apiterms) and
  [official Web API documentation](https://partner.steamgames.com/doc/webapi_overview)
  were reviewed on December 5. The ignored Steam key configuration was absent
  in this checkout. The November 30 bounded live HTTP result remains historical
  evidence. A current Steam browser journey and the human's narrow and wide
  review are still pending, so those criteria and the final readiness check
  remain open. The original November 24 milestone date is unchanged.

### December 5, 2026 live retest

- The audit found no unchecked criteria in Plans 01 through 12. The two live
  Plan 13 criteria and the Plan 14 readiness criterion previously lacked a
  current live browser run. The human supplied the local key configuration after
  the earlier checkout check. All three criteria now have live evidence below.
- One automated headless Chrome run used the human-selected public account and
  the real Vite-to-Python path. The official public Steam Web API
  `ISteamUser/GetPlayerSummaries/v2` and `IPlayerService/GetOwnedGames/v1`
  imported 131 of 131 reported games at 8:23:52 PM America/Denver
  (December 6, 03:23:52 UTC). Normalization reported a complete import.
  [Steam Web API Terms](https://steamcommunity.com/dev/apiterms) and
  [official API documentation](https://partner.steamgames.com/doc/webapi_overview)
  were reviewed before the check.
- The public, undocumented Steam Store `appdetails` adapter returned or reused
  final individual-game US/USD prices for 127 of 131 games and genres for 130 of
  131. There were 126 complete and five partial enrichment rows. The bounded pass
  reused fresh cache entries and retried missing metadata. Store retrieval
  timestamps ranged from 7:49:42 to 8:23:53 PM America/Denver. Four prices and one
  genre entry remained unavailable. This source supplied no themes.
- Chrome rendered 70 value rows, 16 genre totals and 58 similarity results. It
  decoded both Python-generated SVGs and verified that their rendered sources
  matched the response. The top ten displayed rows in each figure's companion
  table matched the Python values. Every displayed similarity candidate matched
  an imported AppID with zero recorded minutes. Keyboard activation opened the
  similarity view, and the page reflowed at desktop (1280 CSS pixels) and narrow
  (390 CSS pixels) widths. No key, account records or screenshots were saved as
  test evidence.
- The only unchecked criterion in Plans 01 through 14 is the human browser/device
  review. The automated live run and the earlier synthetic checks are recorded
  separately from that review. The human was asked to report their device,
  browser and results after testing.

## Plan-15: Deferred review after November 29

**First eligible date:** November 30. **Completion date:** to be agreed with the
human. **Dependencies:** Plan-14 and the date boundary.

- [ ] Only on or after November 30, read SECURE.md and LEGAL.md and determine their
      applicability to the implemented local app.
- [ ] Schedule their review and any resulting work with the human; do not claim
      this documentation reset completed either review.
- [ ] Keep hosting, public release, new services and spending outside the current
      scope unless the human explicitly requests them.

This deferred segment is separate from the November 24 design/functionality
deadline and does not extend it.
