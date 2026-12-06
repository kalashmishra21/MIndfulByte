const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

async function unusedPort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

test('server starts without Supabase configuration and reports readiness failure promptly', async t => {
  const port = await unusedPort();
  const env = { ...process.env, PORT: String(port) };
  delete env.SUPABASE_URL;
  delete env.SUPABASE_PUBLISHABLE_KEY;
  const child = spawn(process.execPath, ['server.js'], { cwd: root, env, stdio: 'ignore' });
  t.after(() => { if (!child.killed) child.kill('SIGTERM'); });
  let response;
  const deadline = Date.now() + 2500;
  while (!response && Date.now() < deadline) {
    try { response = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(300) }); }
    catch { await new Promise(resolve => setTimeout(resolve, 50)); }
  }
  assert.ok(response, 'HTTP server should start even if Supabase is not configured');
  assert.equal(response.status, 200);
  assert.equal((await fetch(`http://127.0.0.1:${port}/ready`)).status, 503);
  const started = Date.now();
  const login = await fetch(`http://127.0.0.1:${port}/api/users/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'test@example.com', password: 'test' }),
  });
  assert.equal(login.status, 503);
  assert.ok(Date.now() - started < 500, 'unconfigured API should fail promptly');
});
