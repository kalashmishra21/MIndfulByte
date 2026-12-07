require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();
const { restRequest } = require('./config/supabase');

app.disable('x-powered-by');
app.set('trust proxy', 1);
const origins = [
  'http://localhost:5173', 'http://localhost:3000',
  'https://mindfulbyte-frontend.onrender.com',
  ...(process.env.FRONTEND_URL || '').split(','),
].filter(Boolean).map(value => value.trim().replace(/\/$/, ''));
app.use(cors({
  origin(origin, callback) {
    if (!origin || origins.includes(origin)) return callback(null, true);
    const error = new Error('Origin is not allowed');
    error.status = 403;
    callback(error);
  },
  credentials: true,
}));
app.use(express.json({ limit: '100kb' }));
app.get('/', (req, res) => res.json({ message: 'Welcome to MindfulByte API', version: '2.0.0' }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/ready', async (req, res) => {
  try {
    await restRequest('/bytes?select=id&limit=1');
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'database unavailable' });
  }
});

app.use('/api/byte', require('./routes/byteRoutes'));
app.use('/api/practice', require('./routes/practiceRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/bookmarks', require('./routes/bookmarkRoutes'));
app.use('/api/streaks', require('./routes/streakRoutes'));
app.use(require('./middleware/notFound'));
app.use(require('./middleware/errorHandler'));

function start() {
  const server = app.listen(process.env.PORT || 5001, '0.0.0.0', () => {
    console.log('MindfulByte API listening; Supabase readiness is reported by /ready');
  });
  const shutdown = () => server.close();
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  return server;
}

if (require.main === module) start();
module.exports = app;
