import { useEffect, useState } from 'react';
import { FiArrowRight, FiRefreshCw } from 'react-icons/fi';
import axios from '../utils/http';
import { getApiUrl, ENDPOINTS } from '../utils/config';
import { useStreak } from '../context/StreakContext';
import './PracticePage.css';

const topics = [
  { id: 'computing', label: 'Computing' },
  { id: 'dsa', label: 'DSA challenges' },
  { id: 'mathematics', label: 'Mathematics' },
  { id: 'science', label: 'Science' },
  { id: 'general', label: 'General knowledge' },
];

const PracticePage = () => {
  const [topic, setTopic] = useState('computing');
  const [questions, setQuestions] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const { updateStreak } = useStreak();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setQuestions([]);
    setChallenges([]);
    setIndex(0);
    setSelected('');
    setSubmitted(false);
    setScore(0);
    axios.get(`${getApiUrl(ENDPOINTS.PRACTICE)}?topic=${topic}`, { signal: controller.signal })
      .then(({ data }) => { setQuestions(data.questions || []); setChallenges(data.challenges || []); })
      .catch(err => { if (err.code !== 'ERR_CANCELED') setError(err.response?.data?.message || 'Could not load live questions. Please retry.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [topic, retry]);

  const question = questions[index];
  const submit = () => {
    if (!selected || !question) return;
    setSubmitted(true);
    if (selected === question.correctAnswer) {
      setScore(value => value + 1);
      updateStreak().catch(() => {});
    }
  };
  const next = () => { setIndex(value => value + 1); setSelected(''); setSubmitted(false); };

  return (
    <main className="practice-page">
      <div className="practice-heading"><span>LIVE THINKING PRACTICE</span><h1>Give your curiosity a workout.</h1><p>Fresh questions and programming challenges from external sources. Pick a subject and work through a short set.</p></div>
      <div className="practice-topics" role="group" aria-label="Practice topic">
        {topics.map(item => <button key={item.id} type="button" className={topic === item.id ? 'active' : ''} aria-pressed={topic === item.id} onClick={() => setTopic(item.id)}>{item.label}</button>)}
      </div>
      <section className="practice-panel" aria-live="polite">
        {loading ? <p>Finding questions…</p> : error ? <div role="alert"><p>{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Try again</button></div> : topic === 'dsa' ? <>
          <div className="practice-meta"><span>Data structures & algorithms</span><span>Source: Codeforces</span></div>
          <h2>Choose a challenge to solve.</h2>
          <p>Each problem opens its full statement, examples and submission page on Codeforces.</p>
          <div className="practice-challenges">{challenges.map(challenge => <a key={challenge.id} href={challenge.url} target="_blank" rel="noopener noreferrer"><strong>{challenge.title}</strong><span>{challenge.rating} rating · {challenge.tags.slice(0, 2).join(' · ')}</span><FiArrowRight aria-hidden="true" /></a>)}</div>
        </> : question ? <>
          <div className="practice-meta"><span>{topics.find(item => item.id === topic)?.label}</span><span>{index + 1} / {questions.length} · {question.difficulty}</span></div>
          <h2>{question.question}</h2>
          <div className="practice-options" role="radiogroup" aria-label="Answer choices">
            {question.options.map(option => <label key={option} className={submitted ? option === question.correctAnswer ? 'correct' : option === selected ? 'incorrect' : '' : selected === option ? 'selected' : ''}>
              <input type="radio" name="practice-answer" value={option} checked={selected === option} disabled={submitted} onChange={() => setSelected(option)} />{option}
            </label>)}
          </div>
          {submitted && <p className="practice-feedback" role="status">{selected === question.correctAnswer ? 'Correct — nicely reasoned.' : `The answer is ${question.correctAnswer}.`} {question.explanation}</p>}
          <div className="practice-actions">{!submitted ? <button type="button" onClick={submit} disabled={!selected}>Check answer <FiArrowRight aria-hidden="true" /></button> : <button type="button" onClick={next}>{index + 1 < questions.length ? 'Next question' : 'See your score'} <FiArrowRight aria-hidden="true" /></button>}</div>
        </> : <div className="practice-finished"><h2>Session complete.</h2><p>You answered {score} of {questions.length} correctly.</p><button type="button" onClick={() => { setIndex(0); setScore(0); setSelected(''); setSubmitted(false); }}><FiRefreshCw aria-hidden="true" /> Practice again</button></div>}
      </section>
      <p className="practice-credit">Quiz questions: The Trivia API · CC BY-NC 4.0 (noncommercial use). DSA challenges: Codeforces; full statements open on their site.</p>
    </main>
  );
};

export default PracticePage;
