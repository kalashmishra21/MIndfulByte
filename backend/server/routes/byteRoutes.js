const express = require('express');
const router = express.Router();
const { validateByteData } = require('../middleware/validation');
const { protect } = require('../middleware/authMiddleware');
const {
  createByte,
  getTodayByte,
  getAllBytes,
  getByteById,
} = require('../controllers/byteControllers');

// Create a new byte
router.post('/', protect, (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
  next();
}, validateByteData, createByte);

// Get today's byte
router.get('/today', getTodayByte);

// Get all bytes
router.get('/', getAllBytes);

// Get byte by ID
router.get('/:id', getByteById);

module.exports = router;
