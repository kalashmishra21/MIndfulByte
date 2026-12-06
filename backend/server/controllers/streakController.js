const Streak = require('../models/Streak');
const asyncHandler = require('express-async-handler');
const { BADGE_TYPES } = require('../utils/constants');

const checkAndAwardBadges = async (streak) => {
  const existingBadges = new Set(streak.badges.map(badge => badge.type));
  const newBadges = [];

  if (streak.currentStreak >= 30 && !existingBadges.has(BADGE_TYPES.MONTH_STREAK)) {
    newBadges.push({ type: BADGE_TYPES.MONTH_STREAK });
  }
  if (streak.currentStreak >= 15 && !existingBadges.has(BADGE_TYPES.BIWEEK_STREAK)) {
    newBadges.push({ type: BADGE_TYPES.BIWEEK_STREAK });
  }
  if (streak.currentStreak >= 7 && !existingBadges.has(BADGE_TYPES.WEEK_STREAK)) {
    newBadges.push({ type: BADGE_TYPES.WEEK_STREAK });
  }

  if (newBadges.length) {
    streak.badges.push(...newBadges);
    await streak.save();
  }
  return newBadges;
};

// Normalize to UTC so streaks behave consistently across deploy regions and DST.
const dayNumber = date => Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
const startOfToday = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

exports.updateStreak = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const today = startOfToday();
  let streak = await Streak.findOne({ user: userId });

  if (!streak) {
    streak = await Streak.create({
      user: userId, currentStreak: 1, maxStreak: 1, lastSolvedDate: today, badges: []
    });
  } else {
    const daysSinceLastSolve = streak.lastSolvedDate
      ? dayNumber(today) - dayNumber(new Date(streak.lastSolvedDate)) : 1;

    if (daysSinceLastSolve <= 0) {
      return res.status(200).json({
        success: true,
        data: {
          currentStreak: streak.currentStreak, maxStreak: streak.maxStreak,
          lastSolvedDate: streak.lastSolvedDate, badges: streak.badges,
          newBadges: [], message: 'Streak already updated for today'
        }
      });
    }

    streak.currentStreak = daysSinceLastSolve === 1 ? streak.currentStreak + 1 : 1;
    streak.maxStreak = Math.max(streak.maxStreak, streak.currentStreak);
    streak.lastSolvedDate = today;
    await streak.save();
  }

  const newBadges = await checkAndAwardBadges(streak);
  res.status(200).json({
    success: true,
    data: {
      currentStreak: streak.currentStreak, maxStreak: streak.maxStreak,
      lastSolvedDate: streak.lastSolvedDate, badges: streak.badges, newBadges
    }
  });
});

exports.getStreakInfo = asyncHandler(async (req, res) => {
  const streak = await Streak.findOne({ user: req.user._id });
  if (!streak) {
    return res.json({ success: true, data: { currentStreak: 0, maxStreak: 0, badges: [] } });
  }

  if (streak.lastSolvedDate && dayNumber(startOfToday()) - dayNumber(new Date(streak.lastSolvedDate)) > 1 && streak.currentStreak !== 0) {
    streak.currentStreak = 0;
    await streak.save();
  }

  return res.json({
    success: true,
    data: {
      currentStreak: streak.currentStreak, maxStreak: streak.maxStreak,
      lastSolvedDate: streak.lastSolvedDate, badges: streak.badges
    }
  });
});
