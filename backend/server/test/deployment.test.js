const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
test('Render uses the MindfulByte Supabase project without a server secret key', () => {
  const config = fs.readFileSync(path.join(root, 'render.yaml'), 'utf8');
  assert.match(config, /SUPABASE_URL/);
  assert.match(config, /SUPABASE_PUBLISHABLE_KEY/);
  assert.doesNotMatch(config, /MONGO_URI|JWT_SECRET|SERVICE_ROLE_KEY/);
});
