const asyncHandler = require('express-async-handler');
const { authRequest, restRequest } = require('../config/supabase');

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ message: 'Not authorized, no token' });
  const token = header.slice(7);
  let authUser;
  try {
    ({ data: authUser } = await authRequest('/user', { token }));
  } catch (error) {
    if ([401, 403].includes(error.status)) return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
    throw error;
  }
  if (!authUser?.id) return res.status(401).json({ message: 'Not authorized, invalid token' });

  const { data: profiles } = await restRequest(`/profiles?id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`, { token });
  if (!profiles?.length) return res.status(401).json({ message: 'Not authorized, profile not found' });
  const profile = profiles[0];
  req.authToken = token;
  req.user = {
    _id: profile.id,
    firstName: profile.first_name,
    lastName: profile.last_name,
    email: profile.email,
    phone: profile.phone,
    profilePicture: profile.profile_picture,
    role: profile.role,
  };
  next();
});

module.exports = { protect };
