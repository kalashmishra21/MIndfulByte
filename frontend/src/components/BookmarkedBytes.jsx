import React, { useEffect, useRef, useContext } from 'react';
import { Link } from 'react-router-dom';
import * as BiIcons from 'react-icons/bi';
import { useBookmark } from '../context/BookmarkContext';
import AuthContext from '../context/AuthContext';
import './Bytes.css';

const BookmarkedBytes = () => {
  const { user } = useContext(AuthContext);
  const { bookmarks, loading, error, fetchBookmarks, removeBookmark, isBookmarksLoaded } = useBookmark();
  const fetchInitiated = useRef(false);

  useEffect(() => {
    // Only fetch if user is authenticated, bookmarks haven't been loaded and we haven't initiated a fetch
    if (user?.token && !isBookmarksLoaded && !fetchInitiated.current) {
      fetchInitiated.current = true;
      fetchBookmarks().catch(err => {
        console.error('Error fetching bookmarks:', err);
        fetchInitiated.current = false; // Reset on error to allow retry
      });
    }
  }, [user?.token, fetchBookmarks, isBookmarksLoaded]);

  const handleRemoveBookmark = async (e, byteId) => {
    e.stopPropagation();
    try {
      await removeBookmark(byteId);
    } catch (error) {
      console.error('Error removing bookmark:', error);
    }
  };

  if (loading) return <div className="bytes-loading">Loading bookmarks...</div>;
  if (error) return <div className="bytes-error">{error}</div>;

  return (
    <section className="bytes-section">
      <h2 className="bytes-title">Bookmarked Bytes</h2>
      
      {bookmarks.length === 0 ? (
        <div className="no-bookmarks">
          <BiIcons.BiBookmarkAlt className="no-bookmarks-icon" />
          <p>No bookmarked bytes yet</p>
          <Link to="/all-bytes" className="browse-bytes-btn">
            Browse Bytes
          </Link>
        </div>
      ) : (
        <div className="bytes-grid">
          {bookmarks.map(({ byte }) => (
            <article
              key={byte._id} 
              className="byte-card"
            >
              <div className="byte-header">
                <h3><Link className="byte-card-link" to={`/byte/${byte._id}`}>{byte.title}</Link></h3>
                <div className="byte-actions">
                  <span className="byte-tag">{byte.category}</span>
                  <button 
                    className="bookmark-btn bookmarked"
                    onClick={(e) => handleRemoveBookmark(e, byte._id)}
                    aria-label={`Remove ${byte.title} from bookmarks`}
                  >
                    <BiIcons.BiBookmarkAlt />
                  </button>
                </div>
              </div>
              
              <p className="byte-summary">{byte.summary}</p>
              
              {byte.tags && byte.tags.length > 0 && (
                <div className="byte-tags">
                  {byte.tags.map((tag, index) => (
                    <span key={index} className="tag">{tag}</span>
                  ))}
                </div>
              )}
              <Link className="byte-card-read" to={`/byte/${byte._id}`}>Read this byte <span aria-hidden="true">↗</span></Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default BookmarkedBytes;
