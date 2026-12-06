const { test } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const httpFetch = global.fetch.bind(global);

process.env.SUPABASE_URL = 'https://project.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key';
const userId = '01234567-89ab-4cde-8012-3456789abcde';
const makeResponse = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json' },
});

test('streak updates are idempotent per UTC day and award badges at milestones', async () => {
  let today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let state = {
    id: 'streak-row', user_id: userId, current_streak: 6, max_streak: 6,
    last_solved_date: yesterday, badges: [],
  };
  let saves = 0;
  global.fetch = async (url, options = {}) => {
    url = String(url);
    if (url.endsWith('/auth/v1/user')) return makeResponse(200, { id: userId, email: 'real@example.com' });
    if (url.includes('/rest/v1/profiles')) return makeResponse(200, [{
      id: userId, first_name: 'Real', last_name: 'User', email: 'real@example.com', role: 'user',
    }]);
    if (url.includes('/rest/v1/streaks') && (!options.method || options.method === 'GET')) return makeResponse(200, state ? [state] : []);
    if (url.includes('/rest/v1/streaks') && options.method === 'POST') {
      saves++;
      state = { ...JSON.parse(options.body), id: 'streak-row' };
      return makeResponse(201, [state]);
    }
    if (url.includes('/rest/v1/streaks') && options.method === 'PATCH') {
      state = { ...state, ...JSON.parse(options.body) };
      return makeResponse(200, [state]);
    }
    throw new Error(`Unexpected request ${url}`);
  };

  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const request = (method, route) => httpFetch(`http://127.0.0.1:${server.address().port}/api/streaks${route}`, {
    method, headers: { Authorization: 'Bearer signed-in-token' },
  });
  try {
    const first = await request('PUT', '/update');
    assert.equal(first.status, 200);
    const firstData = (await first.json()).data;
    assert.equal(firstData.currentStreak, 7);
    assert.deepEqual(firstData.newBadges.map(badge => badge.type), ['week-streak']);
    assert.equal(state.max_streak, 7);
    assert.equal(saves, 1);

    const second = (await (await request('PUT', '/update')).json()).data;
    assert.equal(second.currentStreak, 7);
    assert.deepEqual(second.newBadges, []);
    assert.equal(saves, 1);

    const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
    state.last_solved_date = threeDaysAgo;
    const afterGap = (await (await request('PUT', '/update')).json()).data;
    assert.equal(afterGap.currentStreak, 1);
    assert.equal(afterGap.maxStreak, 7);
    assert.equal(today, new Date().toISOString().slice(0, 10));
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
