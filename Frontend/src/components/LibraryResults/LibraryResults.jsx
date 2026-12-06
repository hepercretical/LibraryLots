import { useEffect, useState } from 'react';

import './LibraryResults.css';

const post = async (path, body) => {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Results are unavailable. Try again.');
  return response.json();
};

export default function LibraryResults({ library, filterState, journeyState }) {
  const localFilterState = useState({ name: '', status: 'all', genre: '', sort: 'name' });
  const [filters, setFilters] = filterState || localFilterState;
  const [resultState, setResultState] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [resultRevision, setResultRevision] = useState(0);
  const localJourneyState = useState('value');
  const [journey, setJourney] = journeyState || localJourneyState;
  const resultKey = JSON.stringify([library.token, filters, revision, resultRevision]);
  const currentResult = resultState?.key === resultKey ? resultState : null;
  const data = currentResult?.data;
  const resultError = currentResult?.error;
  const loadingResults = !currentResult;
  useEffect(() => {
    let active = true;
    post('/api/library/enrich', { token: library.token })
      .then(() => {
        if (active) setRevision((n) => n + 1);
      })
      .catch(() => {
        if (active) setError('Steam metadata could not be loaded. Retry enrichment.');
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [library.token]);
  useEffect(() => {
    let active = true;
    post('/api/library/analyze', { token: library.token, ...filters })
      .then((result) => {
        if (active) setResultState({ key: resultKey, data: result });
      })
      .catch(() => {
        if (active) setResultState({ key: resultKey, error: true });
      });
    return () => {
      active = false;
    };
  }, [library.token, filters, resultKey]);
  const change = (key) => (event) => setFilters({ ...filters, [key]: event.target.value });
  async function retry() {
    setBusy(true);
    setError('');
    try {
      await post('/api/library/enrich', { token: library.token });
      setRevision((n) => n + 1);
    } catch {
      setError('Steam metadata could not be loaded. Retry enrichment.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="library-results" aria-label="Library analysis">
      <nav aria-label="Library sections">
        <a href="#library-filters">Filters</a>
        <a href="#statistics">Statistics</a>
        <a href="#pick">Pick a game</a>
        <a href="#games">Library</a>
      </nav>
      <p role="status">
        {busy
          ? 'Loading Steam Store metadata…'
          : error
            ? 'Steam Store metadata is unavailable.'
            : 'Store metadata loaded where available.'}
      </p>
      {error && <p role="alert">{error}</p>}
      {loadingResults && <p role="status">Loading analysis for the selected filters…</p>}
      {resultError && (
        <div role="alert">
          Results are unavailable for these filters.
          <button type="button" onClick={() => setResultRevision((n) => n + 1)}>
            Retry results
          </button>
        </div>
      )}
      <p>
        Prices use the final US Steam Store price in USD for each game, including any active
        discount returned by Steam. The public Store endpoint is undocumented and may omit prices or
        genres.
      </p>
      <button type="button" onClick={retry} disabled={busy}>
        Retry enrichment
      </button>
      <h2 id="library-filters">Library filters</h2>
      <label htmlFor="search">Game name</label>
      <input id="search" value={filters.name} maxLength={200} onChange={change('name')} />
      <label htmlFor="status">Play status</label>
      <select id="status" value={filters.status} onChange={change('status')}>
        <option value="all">All</option>
        <option value="played">Played</option>
        <option value="unplayed">Unplayed</option>
      </select>
      <label htmlFor="genre">Genre</label>
      <input id="genre" value={filters.genre} maxLength={200} onChange={change('genre')} />
      <label htmlFor="sort">Sort</label>
      <select id="sort" value={filters.sort} onChange={change('sort')}>
        <option value="name">Name</option>
        <option value="hours">Recorded hours</option>
      </select>
      <button
        type="button"
        onClick={() => setFilters({ name: '', status: 'all', genre: '', sort: 'name' })}
      >
        Reset filters
      </button>
      {data && (
        <>
          <h2 id="statistics">Statistics</h2>
          <p>
            Recorded hours: {data.stats.total_hours}; selected games: {data.stats.count}; played:{' '}
            {data.stats.played}; unplayed: {data.stats.unplayed}; unknown playtime:{' '}
            {data.stats.unknown}.
          </p>
          <p>
            Price coverage: {data.stats.price_coverage} of {data.stats.count}; genre coverage:{' '}
            {data.stats.genre_coverage} of {data.stats.count}. Genre hours are divided equally among
            each game's listed genres. Games without genres are excluded from the genre totals.
          </p>
          {(data.stats.price_coverage < data.stats.count ||
            data.stats.genre_coverage < data.stats.count) && (
            <p>
              Some Steam Store metadata is unavailable or has not been requested. Retry enrichment
              to try again.
            </p>
          )}
          <table>
            <caption>Genre playtime</caption>
            <thead>
              <tr>
                <th scope="col">Genre</th>
                <th scope="col">Allocated hours</th>
              </tr>
            </thead>
            <tbody>
              {data.stats.genres.map((row) => (
                <tr key={row.genre}>
                  <th scope="row">{row.genre}</th>
                  <td>{row.hours.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.stats.genres.length === 0 && (
            <p>No genre playtime chart is available for the selected games and metadata.</p>
          )}
          {data.figures?.genres && (
            <figure>
              <div className="chart-scroll" role="region" aria-label="Genre chart" tabIndex="0">
                <img
                  alt="Genre playtime chart. The table above lists the values."
                  src={`data:image/svg+xml,${encodeURIComponent(data.figures.genres)}`}
                />
              </div>
              <figcaption>
                Top 10 genres from Steam metadata and recorded playtime, imported{' '}
                {library.imported_at}. See the table for all values.
              </figcaption>
            </figure>
          )}
          <h2 id="pick">Pick a game</h2>
          <button
            type="button"
            aria-pressed={journey === 'value'}
            onClick={() => setJourney('value')}
          >
            Current-price value opportunities
          </button>
          <button
            type="button"
            aria-pressed={journey === 'similar'}
            onClick={() => setJourney('similar')}
          >
            Similar unplayed games
          </button>
          {journey === 'value' && (
            <section>
              <h3>Best value by current Steam price</h3>
              <p>
                A lower cost per hour means more recorded playtime for the current Steam price. This
                estimate uses the retrieved store price. Purchase prices are unavailable. Free games
                and other zero-price titles are excluded, along with games missing prices or
                recorded playtime and games with zero hours.
              </p>
              {data.value.length > 0 && (
                <section aria-label="Leading value opportunity">
                  <p>
                    Lowest current-price cost per hour:{' '}
                    {data.value[0].name || `App ${data.value[0].appid}`} —{' '}
                    {data.value[0].cost_per_hour.toFixed(2)} USD per recorded hour;{' '}
                    {data.value[0].hours.toFixed(2)} recorded hours; current Steam price{' '}
                    {data.value[0].price.toFixed(2)} USD, US region, retrieved{' '}
                    {data.value[0].price_retrieved_at || 'unavailable'}.
                  </p>
                </section>
              )}
              {data.value.length ? (
                <div
                  role="region"
                  aria-label="Value ranking table"
                  tabIndex="0"
                  className="table-scroll"
                >
                  <table>
                    <caption>Current-price value ranking, lowest cost first</caption>
                    <thead>
                      <tr>
                        <th scope="col">Game</th>
                        <th scope="col" aria-sort="ascending">
                          USD per hour
                        </th>
                        <th scope="col">Hours</th>
                        <th scope="col">Current Steam price</th>
                        <th scope="col">Retrieved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.value.map((row) => (
                        <tr key={row.appid}>
                          <th scope="row">
                            <a href={`https://store.steampowered.com/app/${row.appid}/`}>
                              {row.name || `App ${row.appid}`}
                            </a>
                          </th>
                          <td>{row.cost_per_hour.toFixed(2)}</td>
                          <td>{row.hours.toFixed(2)}</td>
                          <td>{row.price.toFixed(2)} USD</td>
                          <td>{row.price_retrieved_at || 'unavailable'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>
                  No played games with a positive Steam price in this selection. Reset filters or
                  retry enrichment to look for available prices.
                </p>
              )}
              {data.figures?.value && (
                <figure>
                  <div className="chart-scroll" role="region" aria-label="Value chart" tabIndex="0">
                    <img
                      alt="Current-price cost per hour chart. The table above lists the values."
                      src={`data:image/svg+xml,${encodeURIComponent(data.figures.value)}`}
                    />
                  </div>
                  <figcaption>
                    Up to 10 played games with the lowest cost per hour, using US Steam Store prices
                    in USD. Retrieval times are listed in the table.
                  </figcaption>
                </figure>
              )}
            </section>
          )}
          {journey === 'similar' && (
            <section>
              <h3>Similar unplayed games</h3>
              <p>
                Similarity uses recorded lifetime playtime and shared genres; it does not predict
                enjoyment.
              </p>
              {data.similar.length ? (
                <ol>
                  {data.similar.map((row) => (
                    <li key={row.appid}>
                      <a href={`https://store.steampowered.com/app/${row.appid}/`}>
                        {row.name || `App ${row.appid}`}
                      </a>
                      : Similarity {row.score.toFixed(2)}; {row.matches.join(', ')}. Played
                      examples:{' '}
                      {row.examples
                        .map(
                          (example) =>
                            `${example.name || 'Unnamed game'} (${example.minutes} minutes)`,
                        )
                        .join(', ')}
                      .
                    </li>
                  ))}
                </ol>
              ) : (
                <p>
                  No positive matches with the available played-game and genre information. Reset
                  filters or retry enrichment to look for more metadata.
                </p>
              )}
            </section>
          )}
          <h2>Unplayed games</h2>
          {data.unplayed.length ? (
            <ul>
              {data.unplayed.map((game) => (
                <li key={game.appid}>{game.name || `App ${game.appid}`} - no cost per hour</li>
              ))}
            </ul>
          ) : (
            <p>No known unplayed games in the current selection.</p>
          )}
          <h2 id="games">Library</h2>
          {data.games.length ? (
            <ul>
              {data.games.map((game) => (
                <li key={game.appid}>
                  <a href={`https://store.steampowered.com/app/${game.appid}/`}>
                    {game.name || `App ${game.appid}`}
                  </a>{' '}
                  — {game.hours == null ? 'Playtime unavailable' : `${game.hours.toFixed(2)} hours`}{' '}
                  —{' '}
                  {game.price == null
                    ? 'Current Steam price unavailable'
                    : `${game.price.toFixed(2)} ${game.currency}`}{' '}
                  — {(game.genres || []).join(', ') || 'Genres unavailable'} — Metadata:{' '}
                  {game.enrichment_status || 'unavailable'}
                </li>
              ))}
            </ul>
          ) : (
            <p>No games match these filters.</p>
          )}
        </>
      )}
    </section>
  );
}
