import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as BiIcons from 'react-icons/bi';
import axios from '../utils/http';
import { useBookmark } from '../context/BookmarkContext';
import AuthContext from '../context/AuthContext';
import { getApiUrl, ENDPOINTS } from '../utils/config';
import './Bytes.css';

const Bytes = () => {
  const [todayByte, setTodayByte] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const { addBookmark, removeBookmark, checkBookmarkStatus } = useBookmark();
  const { user } = useContext(AuthContext);

  useEffect(() => {
    const controller = new AbortController();
    axios.get(getApiUrl(ENDPOINTS.TODAY_BYTE), { signal: controller.signal })
      .then(({ data }) => setTodayByte(data.data))
      .catch(err => { if (err.code !== 'ERR_CANCELED') setError('Failed to load today’s byte. Please try again later.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let active = true;
    setIsBookmarked(false);
    if (todayByte?._id && user?._id) {
      checkBookmarkStatus(todayByte._id).then(value => { if (active) setIsBookmarked(value); });
    }
    return () => { active = false; };
  }, [todayByte?._id, user?._id, checkBookmarkStatus]);

  const toggleBookmark = async () => {
    if (!todayByte?._id) return;
    const success = isBookmarked ? await removeBookmark(todayByte._id) : await addBookmark(todayByte._id);
    if (success) setIsBookmarked(!isBookmarked);
  };

  const tiltCard = event => {
    if (event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    event.currentTarget.style.setProperty('--card-tilt-x', `${(-y * 6).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--card-tilt-y', `${(x * 6).toFixed(2)}deg`);
  };
  const resetCardTilt = event => {
    event.currentTarget.style.removeProperty('--card-tilt-x');
    event.currentTarget.style.removeProperty('--card-tilt-y');
  };

  if (loading) return <div className="bytes-loading" role="status">Loading today’s byte…</div>;
  if (error) return <div className="bytes-error" role="alert">{error}</div>;
  if (!todayByte) return <div className="bytes-error">No byte is available yet.</div>;

  return (
    <section className="bytes-section" id="today-byte">
      <h2 className="bytes-title">Today's Byte</h2>
      <div className="byte-card" onPointerMove={tiltCard} onPointerLeave={resetCardTilt}>
        <div className="welcome-message"><p>Read today's idea, then try a fresh thinking challenge.</p></div>
        <div className="byte-header">
          <h3>{todayByte.title}</h3>
          <div className="byte-actions">
            <span className="byte-tag">{todayByte.category || 'Learning'}</span>
            {user && <button type="button" className={`bookmark-btn ${isBookmarked ? 'bookmarked' : ''}`}
              onClick={toggleBookmark} aria-label={isBookmarked ? 'Remove bookmark' : 'Save bookmark'} aria-pressed={isBookmarked}>
              {isBookmarked ? <BiIcons.BiBookmarkAlt /> : <BiIcons.BiBookmark />}
            </button>}
          </div>
        </div>
        <p className="byte-summary">{todayByte.summary}</p>
        <Link to={`/byte/${todayByte._id}`} className="read-more-link">Read more <BiIcons.BiRightArrowAlt /></Link>
        <Link to="/practice" className="read-more-link">Try live questions <BiIcons.BiRightArrowAlt /></Link>
      </div>
    </section>
  );
};

export default Bytes;
