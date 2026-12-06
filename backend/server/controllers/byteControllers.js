const asyncHandler = require('express-async-handler');
const { restRequest } = require('../config/supabase');

const serializeByte = row => row && ({
  _id: row.id,
  title: row.title,
  summary: row.summary,
  example: row.example,
  category: row.category,
  datePublished: row.date_published,
  quiz: {
    question: row.quiz_question,
    options: row.quiz_options,
    correctAnswer: row.quiz_correct_answer,
  },
  tags: row.tags || [],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toDatabaseByte = byte => ({
  title: byte.title,
  summary: byte.summary,
  example: byte.example,
  category: byte.category,
  ...(byte.datePublished ? { date_published: byte.datePublished } : {}),
  quiz_question: byte.quiz.question,
  quiz_options: byte.quiz.options,
  quiz_correct_answer: byte.quiz.correctAnswer,
  tags: byte.tags || [],
});

const findBytes = async (query, options = {}) => {
  const { data } = await restRequest(`/bytes?${query}`, options);
  return data || [];
};

const createByte = asyncHandler(async (req, res) => {
  const { data } = await restRequest('/bytes', {
    method: 'POST', token: req.authToken,
    headers: { Prefer: 'return=representation' }, body: toDatabaseByte(req.body),
  });
  res.status(201).json({ success: true, data: serializeByte(data?.[0]) });
});

const getTodayByte = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const start = encodeURIComponent(today.toISOString());
  const end = encodeURIComponent(tomorrow.toISOString());
  let rows = await findBytes(`select=*&date_published=gte.${start}&date_published=lt.${end}&order=date_published.desc&limit=1`);
  let message;
  if (!rows.length) {
    rows = await findBytes('select=*&order=date_published.desc&limit=1');
    message = 'No byte for today, showing the most recent one';
  }
  if (!rows.length) return res.status(404).json({ message: 'No bytes found' });
  res.json({ success: true, data: serializeByte(rows[0]), ...(message ? { message } : {}) });
});

const getAllBytes = asyncHandler(async (req, res) => {
  const requestedPage = req.query.chunkCount ?? '1';
  if (typeof requestedPage !== 'string' || !/^[1-9]\d{0,3}$/.test(requestedPage)) return res.status(400).json({ message: 'Page must be a number from 1 to 9999' });
  const page = Number(requestedPage);
  if (['category', 'tag'].some(key => req.query[key] !== undefined && (typeof req.query[key] !== 'string' || req.query[key].length > 60))) return res.status(400).json({ message: 'Filters must be short text' });
  const pageSize = 6;
  const query = new URLSearchParams({ select: '*', order: 'date_published.desc' });
  if (req.query.category) query.set('category', `ilike.*${String(req.query.category).replace(/[,*()]/g, '')}*`);
  if (req.query.tag) query.set('tags', `cs.{${String(req.query.tag).replace(/[{},]/g, '')}}`);

  const { data, headers } = await restRequest(`/bytes?${query}`, {
    headers: { Range: `${(page - 1) * pageSize}-${page * pageSize - 1}`, 'Range-Unit': 'items', Prefer: 'count=exact' },
  });
  const count = Number(headers.get('content-range')?.split('/')[1]) || 0;
  const metadataRows = await findBytes('select=category,tags&limit=1000');
  const categories = [...new Set(metadataRows.map(row => row.category).filter(Boolean))].sort();
  const tags = [...new Set(metadataRows.flatMap(row => row.tags || []))].sort();
  res.json({
    success: true,
    data: (data || []).map(serializeByte),
    pagination: { totalCount: count, totalPages: Math.ceil(count / pageSize), currentPage: page, pageSize },
    metadata: { categories, tags },
  });
});

const getByteById = asyncHandler(async (req, res) => {
  const id = encodeURIComponent(req.params.id);
  const rows = await findBytes(`select=*&id=eq.${id}&limit=1`);
  if (!rows.length) return res.status(404).json({ message: `Byte not found with id: ${req.params.id}` });
  res.json({ success: true, data: serializeByte(rows[0]) });
});

module.exports = { createByte, getTodayByte, getAllBytes, getByteById, serializeByte };
