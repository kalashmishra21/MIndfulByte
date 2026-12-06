const { test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Streak = require('../models/Streak');
const app = require('../server');

process.env.JWT_SECRET = 'test-streak-secret';

test('streak updates are idempotent for a UTC day and reset after a gap', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const originalFindUser = User.findById;
  const originalFindStreak = Streak.findOne;
  const token = jwt.sign({ id: '0123456789abcdef01234567' }, process.env.JWT_SECRET);
  const day = new Date();
  const today = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  let saves = 0;
  const streak = {
    currentStreak: 6, maxStreak: 6, lastSolvedDate: new Date(today - 86400000), badges: [],
    async save() { saves++; }
  };
  User.findById = () => ({ select: async () => ({ _id: '0123456789abcdef01234567' }) });
  Streak.findOne = async () => streak;
  mongoose.connection.readyState = 1;
  const request = (method, route) => fetch(`http://127.0.0.1:${server.address().port}/api/streaks${route}`, {
    method, headers: { Authorization: `Bearer ${token}` }
  });
  try {
    const first = await request('PUT', '/update');
    assert.equal(first.status, 200);
    const firstData = (await first.json()).data;
    assert.equal(firstData.currentStreak, 7);
    assert.deepEqual(firstData.newBadges.map(badge => badge.type), ['week-streak']);
    assert.equal(streak.maxStreak, 7);
    assert.equal(saves, 2);

    const second = (await (await request('PUT', '/update')).json()).data;
    assert.equal(second.currentStreak, 7);
    assert.deepEqual(second.newBadges, []);
    assert.equal(saves, 2);

    streak.lastSolvedDate = new Date(today - 3 * 86400000);
    assert.equal((await (await request('GET', '/')).json()).data.currentStreak, 0);
    assert.equal(saves, 3);
    assert.equal((await (await request('PUT', '/update')).json()).data.currentStreak, 1);
    assert.equal(streak.maxStreak, 7);
  } finally {
    mongoose.connection.readyState = 0;
    User.findById = originalFindUser;
    Streak.findOne = originalFindStreak;
    await new Promise(resolve => server.close(resolve));
  }
});
