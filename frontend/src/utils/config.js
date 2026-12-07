// API Configuration
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5001' : 'https://mindfulbyte.onrender.com'),
};

// API endpoints
export const ENDPOINTS = {
  // Auth endpoints
  REGISTER: '/api/users',
  LOGIN: '/api/users/login',
  
  // User endpoints
  PROFILE: '/api/users/profile',
  UPLOAD_PROFILE_PICTURE: '/api/users/upload-profile-picture',
  REMOVE_PROFILE_PICTURE: '/api/users/remove-profile-picture',
  CHANGE_PASSWORD: '/api/users/change-password',
  
  // Byte endpoints
  TODAY_BYTE: '/api/byte/today',
  ALL_BYTES: '/api/byte',
  BYTE_DETAIL: '/api/byte',
  PRACTICE: '/api/practice/questions',
  
  // Bookmark endpoints
  BOOKMARKS: '/api/bookmarks',
  CHECK_BOOKMARK: '/api/bookmarks',
  
  // Streak endpoints
  STREAKS: '/api/streaks',
  UPDATE_STREAK: '/api/streaks/update'
};

// Helper function to get full API URL
export const getApiUrl = (endpoint) => {
  const baseUrl = API_CONFIG.BASE_URL.replace(/\/+$/, '');
  // Remove /api from baseUrl if endpoint already includes it
  const cleanBaseUrl = baseUrl.endsWith('/api') ? baseUrl.slice(0, -4) : baseUrl;
  const fullUrl = `${cleanBaseUrl}${endpoint}`;
  return fullUrl;
}; 
