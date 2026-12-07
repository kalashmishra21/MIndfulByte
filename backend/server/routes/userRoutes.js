const express = require('express');
const multer = require('multer');
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
  removeProfilePicture,
  changePassword,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const fileFilter = (req, file, cb) => {
  if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(null, true);
  cb(new Error('Choose a JPG, PNG, or WebP image'), false);
};
const upload = multer({ storage: multer.memoryStorage(), fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.post('/upload-profile-picture', protect, upload.single('profilePicture'), uploadProfilePicture);
router.delete('/remove-profile-picture', protect, removeProfilePicture);
router.put('/change-password', protect, changePassword);

module.exports = router;
