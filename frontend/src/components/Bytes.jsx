import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as BiIcons from 'react-icons/bi';
import axios from '../utils/http';
import { useBookmark } from '../context/BookmarkContext';
import { useStreak } from '../context/StreakContext';
import AuthContext from '../context/AuthContext';
import { getApiUrl, ENDPOINTS } from '../utils/config';
import './Bytes.css';

const Bytes = () => {
  const [todayByte, setTodayByte] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [question, setQuestion] = useState(null);
  const [questionLoading, setQuestionLoading] = useState(true);
  const [questionError, setQuestionError] = useState('');
  const [questionRetry, setQuestionRetry] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [answered, setAnswered] = useState(false);
  const { addBookmark, removeBookmark, checkBookmarkStatus } = useBookmark();
  const { updateStreak } = useStreak();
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
    const controller = new AbortController();
    setQuestionLoading(true);
    setQuestionError('');
    axios.get(`${getApiUrl(ENDPOINTS.PRACTICE)}?topic=general`, { signal: controller.signal })
      .then(({ data }) => {
        if (!data.questions?.length) throw new Error('No questions available right now.');
        setQuestion(data.questions[0]);
        setSelectedAnswer('');
        setAnswered(false);
      })
      .catch(err => { if (err.code !== 'ERR_CANCELED') setQuestionError(err.response?.data?.message || err.message || 'Could not load a question.'); })
      .finally(() => { if (!controller.signal.aborted) setQuestionLoading(false); });
    return () => controller.abort();
  }, [questionRetry]);

  const checkAnswer = () => {
    if (!question || !selectedAnswer || answered) return;
    setAnswered(true);
    if (selectedAnswer === question.correctAnswer) updateStreak().catch(() => {});
  };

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
        <div className="daily-question" aria-live="polite">
          <div className="daily-question-heading"><span>QUICK CHALLENGE</span><span>Live · The Trivia API</span></div>
          {questionLoading ? <p role="status">Finding a question…</p> : questionError ? (
            <div role="alert"><p>{questionError}</p><button type="button" className="daily-question-retry" onClick={() => setQuestionRetry(value => value + 1)}>Try again</button></div>
          ) : question ? <>
            <h4>{question.question}</h4>
            <div className="daily-answer-options" role="radiogroup" aria-label="Answer choices">
              {question.options.map(option => <label key={option} className={`${selectedAnswer === option ? 'selected' : ''} ${answered && option === question.correctAnswer ? 'correct' : ''} ${answered && option === selectedAnswer && option !== question.correctAnswer ? 'incorrect' : ''}`}>
                <input type="radio" name="daily-answer" value={option} checked={selectedAnswer === option} disabled={answered} onChange={() => setSelectedAnswer(option)} />
                <span>{option}</span>
              </label>)}
            </div>
            {answered && <p className="daily-answer-feedback" role="status">{selectedAnswer === question.correctAnswer ? 'Correct! Well done.' : `The answer is ${question.correctAnswer}.`} {question.explanation}</p>}
            {!answered && <button type="button" className="daily-answer-submit" disabled={!selectedAnswer} onClick={checkAnswer}>Check answer <BiIcons.BiRightArrowAlt aria-hidden="true" /></button>}
          </> : null}
        </div>
        <Link to={`/byte/${todayByte._id}`} className="read-more-link">Read more <BiIcons.BiRightArrowAlt /></Link>
        <Link to="/practice" className="read-more-link">Try live questions <BiIcons.BiRightArrowAlt /></Link>
      </div>
    </section>
  );
};

export default Bytes;
