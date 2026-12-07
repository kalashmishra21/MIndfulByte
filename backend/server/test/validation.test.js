const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateByteData } = require('../middleware/validation');

const run = (validator, body) => {
  let status = 200;
  let nextCalled = false;
  const res = { status(code) { status = code; return this; } };
  let error;
  try { validator({ body }, res, () => { nextCalled = true; }); }
  catch (caught) { error = caught; }
  return { status, nextCalled, error };
};

const validByte = () => ({
  title: 'Pause and notice', category: 'Reflection', summary: 'A'.repeat(110), example: 'B'.repeat(110),
  quiz: { question: 'What helps?', options: ['Pause', 'Rush'], correctAnswer: 'Pause' }, tags: ['focus'],
});
test('Byte validation rejects missing, malformed, and ambiguous content before storage', () => {
  for (const body of [undefined, [], { ...validByte(), quiz: { options: 'not a list' } },
    { ...validByte(), quiz: { question: 'What helps?', options: ['Pause', 'Pause'], correctAnswer: 'Pause' } },
    { ...validByte(), tags: ['fine', 123] }]) {
    const result = run(validateByteData, body);
    assert.equal(result.status, 400);
    assert.equal(result.nextCalled, false);
    assert.ok(result.error instanceof Error);
  }
  assert.equal(run(validateByteData, validByte()).nextCalled, true);
});
