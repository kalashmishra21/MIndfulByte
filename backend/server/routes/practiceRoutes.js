const express = require('express');
const router = express.Router();

const TOPICS = {
  computing: 'tags=science:computing,science:technology',
  mathematics: 'tags=science:mathematics',
  science: 'categories=science',
  general: 'categories=general_knowledge',
  dsa: 'codeforces',
};
const cache = new Map();

router.get('/questions', async (req, res, next) => {
  const topic = req.query.topic || 'computing';
  if (typeof topic !== 'string' || !Object.hasOwn(TOPICS, topic)) {
    return res.status(400).json({ message: 'Choose a valid practice topic' });
  }
  const cached = cache.get(topic);
  if (cached && cached.expires > Date.now()) return res.json(cached.payload);
  try {
    if (topic === 'dsa') {
      const response = await fetch('https://codeforces.com/api/problemset.problems?tags=data%20structures', { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`Challenge provider returned ${response.status}`);
      const data = await response.json();
      if (data.status !== 'OK' || !Array.isArray(data.result?.problems)) throw new Error('Challenge provider returned invalid data');
      const candidates = data.result.problems.filter(problem => Number.isInteger(problem.contestId) && /^[A-Z][0-9]?$/.test(problem.index) && problem.rating >= 900 && problem.rating <= 1800);
      if (!candidates.length) throw new Error('No DSA challenges available');
      const offset = Math.floor(Date.now() / (24 * 60 * 60 * 1000)) % candidates.length;
      const challenges = Array.from({ length: Math.min(8, candidates.length) }, (_, index) => candidates[(offset + index) % candidates.length])
        .map(problem => ({ id: `${problem.contestId}-${problem.index}`, title: problem.name, rating: problem.rating, tags: problem.tags, url: `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}` }));
      const payload = { topic, source: 'Codeforces', challenges };
      cache.set(topic, { payload, expires: Date.now() + 5 * 60 * 1000 });
      return res.json(payload);
    }
    const url = `https://the-trivia-api.com/v2/questions?limit=8&difficulties=medium,hard&contentFilter=family&${TOPICS[topic]}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Question provider returned ${response.status}`);
    const results = await response.json();
    if (!Array.isArray(results)) throw new Error('Question provider returned invalid data');
    const questions = results.filter(item => item?.type === 'text_choice' && item.question?.text && item.correctAnswer && Array.isArray(item.incorrectAnswers))
      .map(item => ({
        id: item.id,
        question: item.question.text,
        options: [item.correctAnswer, ...item.incorrectAnswers].sort((a, b) => (a + item.id).localeCompare(b + item.id)),
        correctAnswer: item.correctAnswer,
        difficulty: item.difficulty,
        explanation: item.explanation || '',
      }));
    if (!questions.length) throw new Error('No questions available for this topic');
    const payload = { topic, source: 'The Trivia API', questions };
    cache.set(topic, { payload, expires: Date.now() + 5 * 60 * 1000 });
    res.json(payload);
  } catch (error) {
    if (cached) return res.json(cached.payload);
    res.status(503).json({ message: 'Live questions are unavailable right now. Please retry shortly.' });
  }
});

module.exports = router;
