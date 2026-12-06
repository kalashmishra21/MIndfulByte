const { test } = require('node:test');
const assert = require('node:assert/strict');
const { config, restRequest } = require('../config/supabase');

test('Supabase requests require a URL and publishable key', async () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  try {
    assert.throws(config, { status: 503, message: 'Supabase is not configured' });
    await assert.rejects(restRequest('/bytes'), { status: 503 });
  } finally {
    if (url === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = url;
    if (key === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
    else process.env.SUPABASE_PUBLISHABLE_KEY = key;
  }
});

test('Supabase adapter sends the publishable key and signed-in user token separately', async () => {
  const originalFetch = global.fetch;
  process.env.SUPABASE_URL = 'https://project.supabase.co/';
  process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_public_key';
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://project.supabase.co/rest/v1/bytes?select=id');
    assert.equal(options.headers.apikey, 'sb_publishable_public_key');
    assert.equal(options.headers.Authorization, 'Bearer user-access-token');
    return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const { data } = await restRequest('/bytes?select=id', { token: 'user-access-token' });
    assert.deepEqual(data, []);
  } finally {
    global.fetch = originalFetch;
  }
});
