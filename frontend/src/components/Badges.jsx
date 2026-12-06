import React, { useEffect, useContext, useState } from 'react';
import axios from '../utils/http';
import * as FaIcons from 'react-icons/fa';
import AuthContext from '../context/AuthContext';
import { getApiUrl, ENDPOINTS } from '../utils/config';
import './Badges.css';

import { BADGE_TYPES, BADGE_INFO } from '../utils/constants';

const badgeInfo = {
  [BADGE_TYPES.WEEK_STREAK]: {
    icon: <FaIcons.FaMedal className="badge-icon bronze" />,
    title: BADGE_INFO[BADGE_TYPES.WEEK_STREAK].label,
    description: BADGE_INFO[BADGE_TYPES.WEEK_STREAK].description
  },
  [BADGE_TYPES.BIWEEK_STREAK]: {
    icon: <FaIcons.FaMedal className="badge-icon silver" />,
    title: BADGE_INFO[BADGE_TYPES.BIWEEK_STREAK].label,
    description: BADGE_INFO[BADGE_TYPES.BIWEEK_STREAK].description
  },
  [BADGE_TYPES.MONTH_STREAK]: {
    icon: <FaIcons.FaMedal className="badge-icon gold" />,
    title: BADGE_INFO[BADGE_TYPES.MONTH_STREAK].label,
    description: BADGE_INFO[BADGE_TYPES.MONTH_STREAK].description
  }
};

const Badges = () => {
  const { user } = useContext(AuthContext);
  const [streakData, setStreakData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStreakData = async () => {
      try {
        const config = {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        };
        const response = await axios.get(getApiUrl(ENDPOINTS.STREAKS), config);
        setStreakData(response.data.data);
      } catch (error) {
        console.error('Error fetching streak data:', error);
        setError('Failed to load badges');
      } finally {
        setLoading(false);
      }
    };

    if (user?.token) {
      fetchStreakData();
    } else {
      setLoading(false);
    }
  }, [user?.token]);

  if (loading) return <div className="badges-loading">Loading badges...</div>;
  if (error) return <div className="badges-error">{error}</div>;

  return (
    <div className="badges-container">
      <div className="badges-header">
        <h2>Your Badges</h2>
        <div className="streak-stats">
          <div className="streak-stat current">
            <div className="streak-icon-wrapper">
              <FaIcons.FaFire className={`streak-flame ${streakData?.currentStreak > 0 ? 'active' : ''}`} />
            </div>
            <div className="streak-info">
              <span className="stat-label">Current Streak</span>
              <span className="stat-value">
                {streakData?.currentStreak || 0}
                <span className="stat-unit">days</span>
              </span>
              <span className="stat-hint">Answer one Byte each day to keep it going.</span>
            </div>
          </div>
          <div className="streak-stat longest">
            <div className="streak-icon-wrapper">
              <FaIcons.FaTrophy className="streak-trophy" />
            </div>
            <div className="streak-info">
              <span className="stat-label">Longest Streak</span>
              <span className="stat-value">
                {streakData?.maxStreak || 0}
                <span className="stat-unit">days</span>
              </span>
              <span className="stat-hint">Your personal best so far.</span>
            </div>
          </div>
        </div>
      </div>

      <div className="badges-grid">
        {Object.entries(badgeInfo).map(([type, info]) => {
          const earnedBadge = streakData?.badges?.find(badge => badge.type === type);
          const earned = Boolean(earnedBadge);
          const threshold = BADGE_INFO[type].threshold;
          const currentStreak = Math.max(0, streakData?.currentStreak || 0);
          const progress = earned ? threshold : Math.min(currentStreak, threshold);
          const badgeClass = earned ? 'badge earned' : 'badge locked';
          
          return (
            <article key={type} className={badgeClass}>
              <div className="badge-icon-wrapper">
                {info.icon}
                {!earned && <FaIcons.FaLock className="lock-icon" />}
              </div>
              <h3>{info.title}</h3>
              <p>{info.description}</p>
              {!earned && (
                <div className="badge-progress">
                  <div className="badge-progress-label">
                    <span>Progress</span>
                    <span>{progress} / {threshold} days</span>
                  </div>
                  <div
                    className="badge-progress-track"
                    role="progressbar"
                    aria-label={`${info.title} progress`}
                    aria-valuemin={0}
                    aria-valuemax={threshold}
                    aria-valuenow={progress}
                  >
                    <span style={{ width: `${(progress / threshold) * 100}%` }} />
                  </div>
                </div>
              )}
              {earned && (
                <span className="earned-date">
                  Earned {new Date(earnedBadge.earnedAt).toLocaleDateString()}
                </span>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default Badges;
