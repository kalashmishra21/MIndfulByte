const asyncHandler = require('express-async-handler');
const { authRequest, publicUrl, restRequest, storageRequest } = require('../config/supabase');

const getProfile = async (id, token) => {
  const query = new URLSearchParams({ id: `eq.${id}`, select: '*', limit: '1' });
  const { data } = await restRequest(`/profiles?${query}`, { token });
  return data?.[0] || null;
};

const getUserProfile = asyncHandler(async (req, res) => {
  const profile = await getProfile(req.user._id, req.authToken);
  if (!profile) return res.status(404).json({ message: 'User not found' });
  res.json({
    _id: profile.id, firstName: profile.first_name, lastName: profile.last_name,
    email: profile.email, phone: profile.phone, profilePicture: profile.profile_picture,
  });
});

const updateUserProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, profilePicture } = req.body || {};
  let emailChangeRequested = false;
  if ([firstName, lastName, email, phone, profilePicture].some(value => value !== undefined && typeof value !== 'string')) {
    return res.status(400).json({ message: 'Profile fields must be text' });
  }
  if (typeof firstName === 'string' && (firstName.trim().length < 2 || firstName.trim().length > 25)) {
    return res.status(400).json({ message: 'First name must be between 2 and 25 characters' });
  }
  if (typeof lastName === 'string' && lastName.trim().length > 25) return res.status(400).json({ message: 'Last name cannot exceed 25 characters' });
  if (typeof phone === 'string' && phone.trim().length > 15) return res.status(400).json({ message: 'Phone number cannot exceed 15 characters' });
  if (email !== undefined && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) return res.status(400).json({ message: 'Please provide a valid email address' });
  if (email && email.trim().toLowerCase() !== req.user.email) {
    await authRequest('/user', { method: 'PUT', token: req.authToken, body: { email: email.trim().toLowerCase() } });
    emailChangeRequested = true;
  }
  const changes = {};
  if (typeof firstName === 'string') changes.first_name = firstName.trim();
  if (typeof lastName === 'string') changes.last_name = lastName.trim();
  if (typeof phone === 'string') changes.phone = phone.trim();
  if (typeof profilePicture === 'string') changes.profile_picture = profilePicture;
  if (Object.keys(changes).length) {
    const query = new URLSearchParams({ id: `eq.${req.user._id}`, select: '*' });
    const { data } = await restRequest(`/profiles?${query}`, {
      method: 'PATCH', token: req.authToken,
      headers: { Prefer: 'return=representation' }, body: changes,
    });
    if (!data?.length) return res.status(404).json({ message: 'User not found' });
    const updated = data[0];
    return res.json({
      _id: updated.id, firstName: updated.first_name, lastName: updated.last_name,
      email: updated.email, phone: updated.phone, profilePicture: updated.profile_picture,
      ...(emailChangeRequested && updated.email !== email.trim().toLowerCase()
        ? { message: 'Profile updated. Check your new email to confirm the address change.' }
        : {}),
    });
  }
  return getUserProfile(req, res);
});

const uploadProfilePicture = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  const extensionByType = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const extension = extensionByType[req.file.mimetype];
  if (!extension) return res.status(400).json({ message: 'Choose a JPG, PNG, or WebP image' });
  const filename = `${req.user._id}/${Date.now()}-${require('node:crypto').randomUUID()}.${extension}`;
  const path = `/object/profile-photos/${filename}`;
  await storageRequest(path, {
    method: 'POST', token: req.authToken,
    headers: { 'Content-Type': req.file.mimetype, 'x-upsert': 'false' }, body: req.file.buffer,
  });
  const url = publicUrl(`profile-photos/${filename}`);
  const query = new URLSearchParams({ id: `eq.${req.user._id}` });
  await restRequest(`/profiles?${query}`, {
    method: 'PATCH', token: req.authToken, headers: { Prefer: 'return=minimal' },
    body: { profile_picture: url },
  });
  res.json({ profilePictureUrl: url, message: 'Profile picture uploaded successfully' });
});

const removeProfilePicture = asyncHandler(async (req, res) => {
  const current = req.user.profilePicture || '';
  const marker = '/object/public/profile-photos/';
  const index = current.indexOf(marker);
  if (index >= 0) {
    const objectPath = decodeURIComponent(current.slice(index + marker.length));
    await storageRequest('/object/profile-photos', {
      method: 'DELETE', token: req.authToken, body: { prefixes: [objectPath] },
    }).catch(error => {
      if (![404, 400].includes(error.status)) throw error;
    });
  }
  const query = new URLSearchParams({ id: `eq.${req.user._id}` });
  await restRequest(`/profiles?${query}`, {
    method: 'PATCH', token: req.authToken, headers: { Prefer: 'return=minimal' },
    body: { profile_picture: null },
  });
  res.json({ profilePictureUrl: null, message: 'Profile picture removed successfully' });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current password and new password are required' });
  }
  if (newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters long' });
  await authRequest('/token?grant_type=password', {
    method: 'POST', body: { email: req.user.email, password: currentPassword },
  });
  await authRequest('/user', { method: 'PUT', token: req.authToken, body: { password: newPassword } });
  res.json({ message: 'Password updated successfully' });
});

module.exports = {
  getUserProfile, updateUserProfile,
  uploadProfilePicture, removeProfilePicture, changePassword,
};
