const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
let server, base;
const realFetch = global.fetch;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  global.fetch = realFetch;
  await new Promise(resolve => server.close(resolve));
});

test('practice questions come from the external provider and are cached by topic', async () => {
  let calls = 0;
  global.fetch = async url => {
    calls++;
    assert.match(url, /the-trivia-api\.com\/v2\/questions/);
    assert.match(url, /tags=science:mathematics/);
    return new Response(JSON.stringify([{ id: 'q-1', type: 'text_choice', question: { text: 'What is 2 + 2?' }, correctAnswer: '4', incorrectAnswers: ['3', '5', '6'], difficulty: 'medium' }]), { status: 200 });
  };
  const first = await realFetch(`${base}/api/practice/questions?topic=mathematics`);
  assert.equal(first.status, 200);
  const body = await first.json();
  assert.equal(body.questions[0].correctAnswer, '4');
  assert.equal(body.questions[0].options.length, 4);
  assert.equal((await realFetch(`${base}/api/practice/questions?topic=mathematics`)).status, 200);
  assert.equal(calls, 1);
  assert.equal((await realFetch(`${base}/api/practice/questions?topic=unknown`)).status, 400);
});

test('provider errors never fall back to stored questions', async () => {
  global.fetch = async () => new Response('Unavailable', { status: 503 });
  const result = await realFetch(`${base}/api/practice/questions?topic=general`);
  assert.equal(result.status, 503);
  assert.match((await result.json()).message, /unavailable/);
});

test('DSA challenges come from the external problemset with safe links', async () => {
  global.fetch = async url => {
    assert.match(url, /codeforces\.com\/api\/problemset\.problems/);
    return new Response(JSON.stringify({ status: 'OK', result: { problems: [
      { contestId: 100, index: 'A', name: 'Array practice', rating: 1200, tags: ['data structures'] },
      { contestId: 101, index: 'B', name: 'Harder practice', rating: 2500, tags: [] },
    ] } }), { status: 200 });
  };
  const result = await realFetch(`${base}/api/practice/questions?topic=dsa`);
  assert.equal(result.status, 200);
  const body = await result.json();
  assert.equal(body.source, 'Codeforces');
  assert.equal(body.challenges.length, 1);
  assert.equal(body.challenges[0].url, 'https://codeforces.com/problemset/problem/100/A');
});
