const asyncHandler = require('express-async-handler');
const { restRequest } = require('../config/supabase');
const { BADGE_TYPES } = require('../utils/constants');

const dayNumber = value => {
  const date = value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
};
const todayUtc = () => new Date().toISOString().slice(0, 10);
const getStreak = async (userId, token) => {
  const query = new URLSearchParams({ user_id: `eq.${userId}`, select: '*', limit: '1' });
  const { data } = await restRequest(`/streaks?${query}`, { token });
  return data?.[0] || null;
};
const maybeNewBadges = streak => {
  const current = new Set((streak.badges || []).map(badge => badge.type));
  const candidates = [
    [BADGE_TYPES.WEEK_STREAK, 7],
    [BADGE_TYPES.BIWEEK_STREAK, 15],
    [BADGE_TYPES.MONTH_STREAK, 30],
  ];
  const earned = candidates
    .filter(([type, days]) => streak.current_streak >= days && !current.has(type))
    .map(([type]) => ({ type, earnedAt: new Date().toISOString() }));
  streak.badges = [...(streak.badges || []), ...earned];
  return earned;
};
const saveStreak = async (userId, token, streak) => {
  const query = new URLSearchParams({ on_conflict: 'user_id', select: '*' });
  const { data } = await restRequest(`/streaks?${query}`, {
    method: 'POST', token,
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: { user_id: userId, current_streak: streak.current_streak, max_streak: streak.max_streak, last_solved_date: streak.last_solved_date, badges: streak.badges || [] },
  });
  return data?.[0];
};
const serialize = row => ({
  currentStreak: row?.current_streak || 0,
  maxStreak: row?.max_streak || 0,
  ...(row?.last_solved_date ? { lastSolvedDate: row.last_solved_date } : {}),
  badges: row?.badges || [],
});

exports.updateStreak = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const today = todayUtc();
  const existing = await getStreak(userId, req.authToken);
  let streak = existing
    ? { current_streak: existing.current_streak, max_streak: existing.max_streak, last_solved_date: existing.last_solved_date, badges: existing.badges || [] }
    : { current_streak: 0, max_streak: 0, last_solved_date: null, badges: [] };

  if (streak.last_solved_date) {
    const daysSinceLastSolve = dayNumber(today) - dayNumber(streak.last_solved_date);
    if (daysSinceLastSolve <= 0) {
      return res.json({ success: true, data: { ...serialize(streak), newBadges: [], message: 'Streak already updated for today' } });
    }
    streak.current_streak = daysSinceLastSolve === 1 ? streak.current_streak + 1 : 1;
  } else {
    streak.current_streak = 1;
  }
  streak.max_streak = Math.max(streak.max_streak, streak.current_streak);
  streak.last_solved_date = today;
  const newBadges = maybeNewBadges(streak);
  const saved = await saveStreak(userId, req.authToken, streak);
  res.json({ success: true, data: { ...serialize(saved), newBadges } });
});

exports.getStreakInfo = asyncHandler(async (req, res) => {
  const streak = await getStreak(req.user._id, req.authToken);
  if (!streak) return res.json({ success: true, data: { currentStreak: 0, maxStreak: 0, badges: [] } });
  const data = serialize(streak);
  if (streak.last_solved_date && dayNumber(todayUtc()) - dayNumber(streak.last_solved_date) > 1 && streak.current_streak !== 0) {
    const { data: updated } = await restRequest(`/streaks?id=eq.${encodeURIComponent(streak.id)}`, {
      method: 'PATCH', token: req.authToken, headers: { Prefer: 'return=representation' },
      body: { current_streak: 0 },
    });
    data.currentStreak = updated?.[0]?.current_streak ?? 0;
  }
  res.json({ success: true, data });
});
