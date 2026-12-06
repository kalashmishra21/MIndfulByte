const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');

process.env.SUPABASE_URL = 'https://project.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key';
const profile = {
  id: '01234567-89ab-4cde-8012-3456789abcde', first_name: 'Real', last_name: 'User',
  email: 'real@example.com', phone: null, profile_picture: null, role: 'user',
};
const session = {
  access_token: 'access-token', refresh_token: 'refresh-token', expires_in: 3600,
  user: { id: profile.id, email: profile.email },
};
let server, base, originalFetch;
const httpFetch = global.fetch.bind(global);
before(async () => {
  originalFetch = global.fetch;
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  global.fetch = originalFetch;
  await new Promise(resolve => server.close(resolve));
});
const response = (status, data, headers = {}) => new Response(data === null ? null : JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json', ...headers },
});
const post = (path, body, headers = {}) => httpFetch(base + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
});
const installFetch = handler => { global.fetch = async (url, options) => handler(String(url), options); };

test('health stays available while readiness accurately reports Supabase access', async () => {
  installFetch(async url => {
    assert.match(url, /\/rest\/v1\/bytes/);
    return response(200, []);
  });
  assert.equal((await httpFetch(base + '/health')).status, 200);
  assert.equal((await httpFetch(base + '/ready')).status, 200);
  const previousUrl = process.env.SUPABASE_URL;
  delete process.env.SUPABASE_URL;
  try { assert.equal((await httpFetch(base + '/ready')).status, 503); }
  finally { process.env.SUPABASE_URL = previousUrl; }
});

test('password login normalizes email and returns a Supabase session with its profile', async () => {
  const calls = [];
  installFetch(async (url, options) => {
    calls.push({ url, options });
    if (url.includes('/auth/v1/token?grant_type=password')) {
      const body = JSON.parse(options.body);
      assert.equal(body.email, 'real@example.com');
      assert.equal(body.password, 'correct horse');
      return response(200, session);
    }
    if (url.includes('/rest/v1/profiles')) return response(200, [profile]);
    throw new Error(`Unexpected request ${url}`);
  });

  assert.equal((await post('/api/users/login', { email: {}, password: 'x' })).status, 400);
  const login = await post('/api/users/login', { email: ' REAL@EXAMPLE.COM ', password: 'correct horse' });
  assert.equal(login.status, 200);
  const data = await login.json();
  assert.equal(data._id, profile.id);
  assert.equal(data.firstName, 'Real');
  assert.equal(data.token, session.access_token);
  assert.equal(data.refreshToken, session.refresh_token);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.headers.Authorization, `Bearer ${session.access_token}`);
});

test('missing JSON bodies and invalid pagination receive client errors', async () => {
  const barePost = path => httpFetch(base + path, { method: 'POST' });
  assert.equal((await barePost('/api/users')).status, 400);
  assert.equal((await barePost('/api/users/login')).status, 400);
  assert.equal((await barePost('/api/users/google')).status, 400);
  assert.equal((await barePost('/api/users/refresh')).status, 400);
  assert.equal((await httpFetch(base + '/api/byte?chunkCount=1oops')).status, 400);
  assert.equal((await httpFetch(base + '/api/byte?chunkCount=10000')).status, 400);
});

test('signup asks users to confirm their email when Auth does not issue a session yet', async () => {
  installFetch(async url => {
    assert.match(url, /\/auth\/v1\/signup$/);
    return response(200, { id: profile.id, email: profile.email });
  });
  const result = await post('/api/users', {
    firstName: 'Real', lastName: 'User', email: 'real@example.com', password: 'six-or-more',
  });
  assert.equal(result.status, 202);
  assert.equal((await result.json()).requiresEmailConfirmation, true);
});

test('refresh endpoint rotates the Supabase session and returns the current profile', async () => {
  let refreshRequested = false;
  installFetch(async (url, options) => {
    if (url.includes('/auth/v1/token?grant_type=refresh_token')) {
      refreshRequested = JSON.parse(options.body).refresh_token === 'old-refresh-token';
      return response(200, { ...session, access_token: 'new-access-token', refresh_token: 'new-refresh-token' });
    }
    if (url.includes('/rest/v1/profiles')) return response(200, [profile]);
    throw new Error(`Unexpected request ${url}`);
  });
  const result = await post('/api/users/refresh', { refreshToken: 'old-refresh-token' });
  assert.equal(result.status, 200);
  assert.equal(refreshRequested, true);
  const data = await result.json();
  assert.equal(data.token, 'new-access-token');
  assert.equal(data.refreshToken, 'new-refresh-token');
});

test('Google login reports when the Supabase provider has not been configured', async () => {
  installFetch(async url => {
    assert.match(url, /grant_type=id_token/);
    return response(400, { message: 'Unsupported provider: Provider is not enabled' });
  });
  const result = await post('/api/users/google', { credential: 'google-id-token' });
  assert.equal(result.status, 400);
  assert.match((await result.json()).message, /not configured in Supabase/i);
});

test('daily Byte endpoint falls back to the latest item and preserves the API response shape', async () => {
  let reads = 0;
  installFetch(async url => {
    assert.match(url, /\/rest\/v1\/bytes/);
    reads++;
    if (url.includes('date_published=gte')) return response(200, []);
    return response(200, [{
      id: '123e4567-e89b-42d3-a456-426614174000', title: 'A small insight',
      summary: 'A'.repeat(110), example: 'B'.repeat(110), category: 'Learning',
      date_published: '2026-12-05T00:00:00Z', quiz_question: 'What helps?',
      quiz_options: ['Rest', 'Rush'], quiz_correct_answer: 'Rest', tags: ['focus'],
    }]);
  });
  const result = await httpFetch(base + '/api/byte/today');
  assert.equal(result.status, 200);
  const data = await result.json();
  assert.equal(reads, 2);
  assert.equal(data.data._id, '123e4567-e89b-42d3-a456-426614174000');
  assert.deepEqual(data.data.quiz, { question: 'What helps?', options: ['Rest', 'Rush'], correctAnswer: 'Rest' });
  assert.match(data.message, /most recent one/);
});

test('protected writes reject missing and non-admin tokens before touching content', async () => {
  let byteWrites = 0;
  installFetch(async (url) => {
    if (url.endsWith('/auth/v1/user')) return response(200, { id: profile.id, email: profile.email });
    if (url.includes('/rest/v1/profiles')) return response(200, [profile]);
    if (url.includes('/rest/v1/bytes')) byteWrites++;
    throw new Error(`Unexpected request ${url}`);
  });
  const byte = {
    title: 'A small insight', summary: 'A'.repeat(110), example: 'B'.repeat(110), category: 'Learning',
    quiz: { question: 'What helps?', options: ['Rest', 'Rush'], correctAnswer: 'Rest' },
  };
  assert.equal((await post('/api/byte', byte)).status, 401);
  assert.equal((await post('/api/byte', byte, { Authorization: 'Bearer signed-in-token' })).status, 403);
  assert.equal(byteWrites, 0);
});

test('CORS rejects unknown origins and accepts the configured frontend', async () => {
  assert.equal((await httpFetch(base + '/health', { headers: { Origin: 'https://evil.example' } })).status, 403);
  const result = await httpFetch(base + '/health', { headers: { Origin: 'https://mindfulbyte-frontend.onrender.com' } });
  assert.equal(result.headers.get('access-control-allow-origin'), 'https://mindfulbyte-frontend.onrender.com');
});
