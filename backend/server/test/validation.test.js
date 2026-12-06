const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateByteData, validateUserRegistration } = require('../middleware/validation');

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

test('registration validation trims names and bounds account fields', () => {
  const valid = { firstName: 'Alex', lastName: 'User', email: 'alex@example.com', password: 'secure-pass' };
  assert.equal(run(validateUserRegistration, valid).nextCalled, true);
  for (const body of [undefined, [], { ...valid, firstName: '   ' },
    { ...valid, email: 'a'.repeat(250) + '@example.com' }, { ...valid, password: 'x'.repeat(129) }]) {
    const result = run(validateUserRegistration, body);
    assert.equal(result.status, 400);
    assert.equal(result.nextCalled, false);
  }
});
