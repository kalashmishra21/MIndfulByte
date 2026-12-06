const asyncHandler = require('express-async-handler');
const { restRequest } = require('../config/supabase');
const { serializeByte } = require('./byteControllers');

const serializeBookmark = row => ({
  _id: row.id,
  user: row.user_id,
  byte: serializeByte(row.byte),
  createdAt: row.created_at,
});

exports.addBookmark = asyncHandler(async (req, res) => {
  const { byteId } = req.body;
  if (typeof byteId !== 'string') return res.status(400).json({ message: 'Byte ID is required' });
  const { data: bytes } = await restRequest(`/bytes?id=eq.${encodeURIComponent(byteId)}&select=id&limit=1`);
  if (!bytes?.length) return res.status(404).json({ message: 'Byte not found' });
  const { data } = await restRequest('/bookmarks?select=*,byte:bytes(*)', {
    method: 'POST', token: req.authToken,
    headers: { Prefer: 'return=representation' },
    body: { user_id: req.user._id, byte_id: byteId },
  });
  res.status(201).json({ success: true, data: serializeBookmark(data?.[0]) });
});

exports.removeBookmark = asyncHandler(async (req, res) => {
  const query = new URLSearchParams({ user_id: `eq.${req.user._id}`, byte_id: `eq.${req.params.byteId}`, select: 'id' });
  const { data } = await restRequest(`/bookmarks?${query}`, {
    method: 'DELETE', token: req.authToken, headers: { Prefer: 'return=representation' },
  });
  if (!data?.length) return res.status(404).json({ message: 'Bookmark not found' });
  res.json({ success: true, message: 'Bookmark removed successfully' });
});

exports.getUserBookmarks = asyncHandler(async (req, res) => {
  const query = new URLSearchParams({
    user_id: `eq.${req.user._id}`, select: '*,byte:bytes(*)', order: 'created_at.desc',
  });
  const { data } = await restRequest(`/bookmarks?${query}`, { token: req.authToken });
  res.json({ success: true, data: (data || []).map(serializeBookmark) });
});

exports.isBookmarked = asyncHandler(async (req, res) => {
  const query = new URLSearchParams({
    user_id: `eq.${req.user._id}`, byte_id: `eq.${req.params.byteId}`, select: 'id', limit: '1',
  });
  const { data } = await restRequest(`/bookmarks?${query}`, { token: req.authToken });
  res.json({ success: true, isBookmarked: Boolean(data?.length) });
});
