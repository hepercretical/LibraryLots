import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import LibraryResults from './LibraryResults.jsx';

test('shows analysis and sends filters to the backend', async () => {
  const result = {
    games: [],
    stats: { total_hours: 2, played: 1, unplayed: 0, unknown: 0, genres: [] },
    unplayed: [],
    value: [],
    similar: [],
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path) => ({
      ok: true,
      json: async () => (path.endsWith('analyze') ? result : {}),
    })),
  );
  const user = userEvent.setup();
  render(<LibraryResults library={{ token: 'test' }} />);
  expect(await screen.findByText(/Recorded hours: 2/)).toBeVisible();
  expect(screen.getByText(/No played games with a positive Steam price/)).toBeVisible();
  expect(screen.getByText(/Free games and other zero-price titles are excluded/)).toBeVisible();
  await user.type(screen.getByLabelText('Game name'), 'Puzzle');
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      '/api/library/analyze',
      expect.objectContaining({ body: expect.stringContaining('Puzzle') }),
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Similar unplayed games' }));
  expect(screen.getByText(/No positive matches/)).toBeVisible();
});

test('offers a retry after enrichment fails', async () => {
  let attempts = 0;
  const result = {
    games: [],
    stats: { total_hours: 0, played: 0, unplayed: 0, unknown: 0, genres: [] },
    unplayed: [],
    value: [],
    similar: [],
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path) => {
      if (path.endsWith('enrich')) return { ok: ++attempts > 1, json: async () => ({}) };
      return { ok: true, json: async () => result };
    }),
  );
  const user = userEvent.setup();
  render(<LibraryResults library={{ token: 'test' }} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Retry enrichment');
  await user.click(screen.getByRole('button', { name: 'Retry enrichment' }));
  await waitFor(() => expect(attempts).toBe(2));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('shows the price result and switches to a similarity explanation', async () => {
  const result = {
    games: [],
    stats: { total_hours: 1, played: 1, unplayed: 1, unknown: 0, genres: [] },
    unplayed: [{ appid: 2, name: 'Candidate' }],
    value: [
      { appid: 1, name: 'Played', cost_per_hour: 5, hours: 1, price: 5, price_retrieved_at: 'now' },
    ],
    similar: [
      {
        appid: 2,
        name: 'Candidate',
        score: 1,
        matches: ['Puzzle'],
        examples: [{ name: 'Played', minutes: 60 }],
      },
    ],
    figures: {},
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path) => ({
      ok: true,
      json: async () => (path.endsWith('analyze') ? result : {}),
    })),
  );
  const user = userEvent.setup();
  render(<LibraryResults library={{ token: 'test' }} />);
  expect(
    await screen.findByRole('table', { name: 'Current-price value ranking, lowest cost first' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Similar unplayed games' }));
  expect(screen.getByText(/Similarity 1.00/)).toHaveTextContent('Puzzle');
  expect(screen.getByText(/Similarity 1.00/)).toHaveTextContent('Played (60 minutes)');
});

test('presents the leading value outside the scrolling table and explains an empty genre chart', async () => {
  const result = {
    games: [],
    stats: {
      count: 1,
      total_hours: 1,
      played: 1,
      unplayed: 0,
      unknown: 0,
      genres: [],
      price_coverage: 1,
      genre_coverage: 0,
    },
    unplayed: [],
    value: [
      {
        appid: 1,
        name: 'A very long game name',
        cost_per_hour: 5,
        hours: 1,
        price: 5,
        price_retrieved_at: '2026-11-30',
      },
    ],
    similar: [],
    figures: {},
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path) => ({
      ok: true,
      json: async () => (path.endsWith('analyze') ? result : {}),
    })),
  );
  render(<LibraryResults library={{ token: 'test', imported_at: '2026-11-30' }} />);
  expect(await screen.findByText(/No genre playtime chart/)).toBeVisible();
  const lead = screen.getByRole('region', { name: 'Leading value opportunity' });
  expect(lead).toHaveTextContent('Lowest current-price cost per hour');
  expect(lead).toHaveTextContent('A very long game name');
  expect(lead).toHaveTextContent('5.00 USD per recorded hour');
  expect(lead).toHaveTextContent('2026-11-30');
});

test('removes stale results and offers recovery when analysis fails', async () => {
  const result = {
    games: [],
    stats: { total_hours: 2, played: 1, unplayed: 0, unknown: 0, genres: [] },
    unplayed: [],
    value: [],
    similar: [],
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path, options) => {
      if (path.endsWith('analyze') && JSON.parse(options.body).name) return { ok: false };
      return { ok: true, json: async () => result };
    }),
  );
  const user = userEvent.setup();
  render(<LibraryResults library={{ token: 'test' }} />);
  expect(await screen.findByText(/Recorded hours: 2/)).toBeVisible();
  await user.type(screen.getByLabelText('Game name'), 'x');
  expect(await screen.findByRole('alert')).toHaveTextContent('Results are unavailable');
  expect(screen.queryByText(/Recorded hours: 2/)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Retry results' })).toBeVisible();
});

test('sends selected filters and sort, shows missing metadata and permits keyboard recovery', async () => {
  const result = {
    games: [
      {
        appid: 12,
        name: 'Long game',
        hours: null,
        price: null,
        genres: null,
        enrichment_status: 'partial',
      },
    ],
    stats: {
      count: 1,
      total_hours: 0,
      played: 0,
      unplayed: 0,
      unknown: 1,
      genres: [],
      price_coverage: 0,
      genre_coverage: 0,
    },
    unplayed: [],
    value: [],
    similar: [],
    figures: {},
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path) => ({
      ok: true,
      json: async () => (path.endsWith('analyze') ? result : {}),
    })),
  );
  const user = userEvent.setup();
  render(<LibraryResults library={{ token: 'test', imported_at: 'test time' }} />);
  expect(await screen.findByText(/Playtime unavailable/)).toHaveTextContent(
    'Current Steam price unavailable',
  );
  expect(screen.getByText(/Some Steam Store metadata/)).toBeVisible();
  await user.selectOptions(screen.getByLabelText('Play status'), 'unplayed');
  await user.type(screen.getByLabelText('Genre'), 'Puzzle');
  await user.selectOptions(screen.getByLabelText('Sort'), 'hours');
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      '/api/library/analyze',
      expect.objectContaining({ body: expect.stringContaining('"sort":"hours"') }),
    ),
  );
  const reset = screen.getByRole('button', { name: 'Reset filters' });
  reset.focus();
  await user.keyboard('{Enter}');
  expect(screen.getByLabelText('Genre')).toHaveValue('');
  expect(screen.getByLabelText('Play status')).toHaveValue('all');
  expect(screen.getByRole('link', { name: 'Long game' })).toHaveAttribute(
    'href',
    'https://store.steampowered.com/app/12/',
  );
});

test('ignores a delayed analysis response after filters change', async () => {
  let resolveOld;
  const response = (hours) => ({
    ok: true,
    json: async () => ({
      games: [],
      stats: {
        count: 0,
        total_hours: hours,
        played: 0,
        unplayed: 0,
        unknown: 0,
        genres: [],
        price_coverage: 0,
        genre_coverage: 0,
      },
      value: [],
      unplayed: [],
      similar: [],
      figures: {},
    }),
  });
  vi.stubGlobal(
    'fetch',
    vi.fn((path, options) => {
      if (path.endsWith('enrich')) return Promise.resolve({ ok: true, json: async () => ({}) });
      if (JSON.parse(options.body).name) return Promise.resolve(response(9));
      return new Promise((resolve) => {
        resolveOld = resolve;
      });
    }),
  );
  const user = userEvent.setup();
  render(<LibraryResults library={{ token: 'test' }} />);
  await user.type(screen.getByLabelText('Game name'), 'x');
  expect(await screen.findByText(/Recorded hours: 9/)).toBeVisible();
  resolveOld(response(2));
  await waitFor(() => expect(screen.queryByText(/Recorded hours: 2/)).not.toBeInTheDocument());
  expect(screen.getByText(/Recorded hours: 9/)).toBeVisible();
});

test('both journeys follow the active profile and filters after failure and retry', async () => {
  let fail = false;
  const reply = (token, name) => ({
    games: [],
    stats: {
      count: 2,
      total_hours: 1,
      played: 1,
      unplayed: 1,
      unknown: 0,
      genres: [],
      price_coverage: 2,
      genre_coverage: 2,
    },
    value: [
      {
        appid: token === 'a' ? 1 : 3,
        name: `${token} value ${name}`,
        cost_per_hour: 5,
        hours: 1,
        price: 5,
      },
    ],
    similar: [
      {
        appid: token === 'a' ? 2 : 4,
        name: `${token} candidate ${name}`,
        score: 1,
        matches: ['Puzzle'],
        examples: [{ name: 'Played', minutes: 60 }],
      },
    ],
    unplayed: [],
    figures: {},
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path, options) => {
      if (path.endsWith('enrich')) return { ok: true, json: async () => ({}) };
      const { token, name } = JSON.parse(options.body);
      if (fail) return { ok: false };
      return { ok: true, json: async () => reply(token, name) };
    }),
  );
  const user = userEvent.setup();
  const { rerender } = render(<LibraryResults library={{ token: 'a' }} />);
  expect(await screen.findByRole('link', { name: 'a value' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Similar unplayed games' }));
  expect(screen.getByRole('link', { name: 'a candidate' })).toBeVisible();
  fail = true;
  await user.type(screen.getByLabelText('Game name'), 'x');
  expect(await screen.findByRole('alert')).toHaveTextContent('Results are unavailable');
  expect(screen.queryByRole('link', { name: /a candidate/ })).not.toBeInTheDocument();
  fail = false;
  await user.click(screen.getByRole('button', { name: 'Retry results' }));
  expect(await screen.findByRole('link', { name: 'a candidate x' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Current-price value opportunities' }));
  expect(screen.getByRole('link', { name: 'a value x' })).toBeVisible();
  rerender(<LibraryResults library={{ token: 'b' }} />);
  expect(await screen.findByRole('link', { name: 'b value x' })).toBeVisible();
  expect(screen.queryByRole('link', { name: /a value/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Similar unplayed games' }));
  expect(screen.getByRole('link', { name: 'b candidate x' })).toBeVisible();
});
