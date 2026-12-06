import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import AppShell from './AppShell.jsx';

test('validates and loads a library, disabling duplicate requests', async () => {
  let finish;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    ),
  );
  const user = userEvent.setup();
  render(<AppShell />);
  await user.click(screen.getByRole('button', { name: 'Load library' }));
  expect(screen.getByRole('alert')).toHaveTextContent('17-digit');
  await user.type(screen.getByLabelText(/SteamID64 or Steam profile URL/), '76561198000000000');
  await user.click(screen.getByRole('button', { name: 'Load library' }));
  expect(screen.getByRole('button', { name: 'Loading…' })).toBeDisabled();
  finish({ ok: true, json: async () => ({ name: 'Example', imported_at: 'now', games: [] }) });
  expect(await screen.findByText(/No games were returned/)).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(1);
});
test('reports hidden details and allows retry', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: false, json: async () => ({ detail: 'hidden' }) }),
  );
  const user = userEvent.setup();
  render(<AppShell />);
  await user.type(screen.getByLabelText(/SteamID64 or Steam profile URL/), '76561198000000000');
  await user.click(screen.getByRole('button', { name: 'Load library' }));
  expect(await screen.findByText(/Game details are hidden/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Load library' })).toBeEnabled();
});

test('switching profiles discards an old response', async () => {
  let finish;
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      )
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ name: 'New', imported_at: 'now', games: [] }),
      }),
  );
  const user = userEvent.setup();
  render(<AppShell />);
  const input = screen.getByLabelText(/SteamID64 or Steam profile URL/);
  await user.type(input, '76561198000000000');
  await user.click(screen.getByRole('button', { name: 'Load library' }));
  await user.clear(input);
  await user.type(input, '76561198000000001');
  await user.click(screen.getByRole('button', { name: 'Load library' }));
  expect(await screen.findByText('Library: New')).toBeVisible();
  finish({ ok: true, json: async () => ({ name: 'Old', games: [] }) });
  expect(screen.queryByText('Library: Old')).not.toBeInTheDocument();
});

test('refresh preserves filters and changing profiles resets them', async () => {
  let imports = 0;
  const result = {
    games: [],
    stats: {
      count: 0,
      total_hours: 0,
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
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path) => ({
      ok: true,
      json: async () =>
        path.endsWith('import')
          ? { name: 'Example', imported_at: 'now', token: String(++imports), games: [{ appid: 1 }] }
          : path.endsWith('analyze')
            ? result
            : {},
    })),
  );
  const user = userEvent.setup();
  render(<AppShell />);
  const profile = screen.getByLabelText(/SteamID64 or Steam profile URL/);
  await user.type(profile, '76561198000000000');
  await user.click(screen.getByRole('button', { name: 'Load library' }));
  await user.type(await screen.findByLabelText('Game name'), 'Puzzle');
  await user.click(await screen.findByRole('button', { name: 'Similar unplayed games' }));
  await user.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(await screen.findByLabelText('Game name')).toHaveValue('Puzzle');
  expect(await screen.findByRole('button', { name: 'Similar unplayed games' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await user.clear(profile);
  await user.type(profile, '76561198000000001');
  await user.click(screen.getByRole('button', { name: 'Load library' }));
  expect(await screen.findByLabelText('Game name')).toHaveValue('');
  expect(
    await screen.findByRole('button', { name: 'Current-price value opportunities' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('completes the synthetic import, enrichment, statistics and both picking views', async () => {
  const result = {
    games: [
      {
        appid: 91,
        name: 'Played game',
        hours: 1,
        price: 5,
        currency: 'USD',
        genres: ['Puzzle'],
        enrichment_status: 'complete',
      },
    ],
    stats: {
      count: 2,
      total_hours: 1,
      played: 1,
      unplayed: 1,
      unknown: 0,
      genres: [{ genre: 'Puzzle', hours: 1 }],
      price_coverage: 2,
      genre_coverage: 2,
    },
    value: [
      {
        appid: 91,
        name: 'Played game',
        cost_per_hour: 5,
        hours: 1,
        price: 5,
        price_retrieved_at: 'test time',
      },
    ],
    similar: [
      {
        appid: 92,
        name: 'Unplayed game',
        score: 1,
        matches: ['Puzzle'],
        examples: [{ name: 'Played game', minutes: 60 }],
      },
    ],
    unplayed: [{ appid: 92, name: 'Unplayed game' }],
    figures: { value: '<svg/>', genres: '<svg/>' },
  };
  const calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path, options) => {
      calls.push({ path, body: JSON.parse(options.body) });
      if (path.endsWith('import'))
        return {
          ok: true,
          json: async () => ({
            name: 'Synthetic',
            imported_at: 'test time',
            token: 'snapshot',
            games: [{ appid: 91 }, { appid: 92 }],
          }),
        };
      return { ok: true, json: async () => (path.endsWith('analyze') ? result : {}) };
    }),
  );
  const user = userEvent.setup();
  render(<AppShell />);
  await user.type(screen.getByLabelText(/SteamID64 or Steam profile URL/), '76561198000000000');
  await user.keyboard('{Enter}');
  expect(await screen.findByText(/Recorded hours: 1/)).toBeVisible();
  expect(screen.getByRole('table', { name: 'Genre playtime' })).toHaveTextContent('Puzzle');
  expect(screen.getByRole('img', { name: /Genre playtime chart/ })).toBeVisible();
  expect(screen.getByRole('table', { name: /Current-price value ranking/ })).toHaveTextContent(
    '5.00',
  );
  expect(screen.getByRole('img', { name: /Current-price cost per hour chart/ })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Similar unplayed games' }));
  expect(screen.getByText(/Similarity 1.00/)).toHaveTextContent('Puzzle');
  expect(calls.some(({ path, body }) => path.endsWith('enrich') && body.token === 'snapshot')).toBe(
    true,
  );
  expect(
    calls.some(({ path, body }) => path.endsWith('analyze') && body.token === 'snapshot'),
  ).toBe(true);
});
