import React, { useState, useEffect, useContext } from 'react';
import axios from '../utils/http';
import { useParams, Link } from 'react-router-dom';
import * as BiIcons from 'react-icons/bi';
import * as FaIcons from 'react-icons/fa';
import { useBookmark } from '../context/BookmarkContext';
import AuthContext from '../context/AuthContext';
import { getApiUrl, ENDPOINTS } from '../utils/config';
import './ByteDetail.css';

const ByteDetail = () => {
  const [byte, setByte] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const { id } = useParams();
  const { addBookmark, removeBookmark, checkBookmarkStatus } = useBookmark();
  const { user } = useContext(AuthContext);
  
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setByte(null);
    axios.get(`${getApiUrl(ENDPOINTS.BYTE_DETAIL)}/${id}`, { signal: controller.signal })
      .then(({ data }) => setByte(data.data))
      .catch(err => { if (err.code !== 'ERR_CANCELED') setError('Failed to load byte details'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    let active = true;
    setIsBookmarked(false);
    if (byte?._id && user?._id) {
      checkBookmarkStatus(byte._id).then(value => { if (active) setIsBookmarked(value); });
    }
    return () => { active = false; };
  }, [byte?._id, user?._id, checkBookmarkStatus]);

  const handleBookmarkClick = async (e) => {
    e.stopPropagation();
    if (!byte?._id) {
      console.error('Cannot bookmark: byte data not available');
      return;
    }
    
    try {
      const success = isBookmarked ? await removeBookmark(byte._id) : await addBookmark(byte._id);
      if (success) setIsBookmarked(!isBookmarked);
    } catch (error) {
      console.error('Error toggling bookmark:', error);
    }
  };

  if (loading) return <div className="byte-detail-loading" role="status" aria-live="polite">Loading Byte…</div>;
  if (error) return <div className="byte-detail-error" role="alert">{error}</div>;
  if (!byte) return <div className="byte-detail-error" role="status">Byte not found</div>;

  return (
    <section className="byte-detail">
      <div className="byte-detail-header">
        <Link to="/all-bytes" className="back-link">
          <BiIcons.BiArrowBack />
          <span>Back to all bytes</span>
        </Link>
        
        <div className="byte-meta-actions">
          <span className="byte-category">{byte.category || 'Psychology'}</span>
          {user && (
            <button
              type="button"
              className={`bookmark-btn ${isBookmarked ? 'bookmarked' : ''}`}
              onClick={handleBookmarkClick}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
              aria-pressed={isBookmarked}
            >
              {isBookmarked ? <BiIcons.BiBookmarkAlt /> : <BiIcons.BiBookmark />}
            </button>
          )}
        </div>
      </div>
      
      <div className="byte-content">
        <h1 className="byte-title">{byte.title}</h1>
        
        <div className="byte-date">
          <FaIcons.FaCalendarAlt />
          <time dateTime={byte.datePublished}>{new Date(byte.datePublished).toLocaleDateString()}</time>
        </div>
        
        <div className="byte-section">
          <h3>
            <FaIcons.FaInfoCircle />
            Summary
          </h3>
          <p>{byte.summary}</p>
        </div>
        
        <div className="byte-section">
          <h3>
            <FaIcons.FaLightbulb />
            Example
          </h3>
          <p>{byte.example}</p>
        </div>
        
        {byte.tags && byte.tags.length > 0 && (
          <div className="byte-section">
            <h3>
              <FaIcons.FaTags />
              Tags
            </h3>
            <div className="tags-container">
              {byte.tags.map((tag, idx) => (
                <span key={idx} className="tag">{tag}</span>
              ))}
            </div>
          </div>
        )}
        
        <Link to="/practice" className="read-more-link">Try live questions <BiIcons.BiRightArrowAlt /></Link>
      </div>
    </section>
  );
};

export default ByteDetail;
