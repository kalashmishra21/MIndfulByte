import axios from 'axios';
import { getApiUrl } from './config';

const client = axios.create({ timeout: 20000 });
const readSavedUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); }
  catch { return null; }
};

client.interceptors.request.use(config => {
  const user = readSavedUser();
  if (user?.token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

client.interceptors.response.use(response => response, async error => {
  const original = error.config;
  if (error.response?.status !== 401 || !original || original._sessionRetried) throw error;
  const url = String(original.url || '');
  if (/\/api\/users(?:$|\/login$|\/google$|\/refresh$|\/logout$)/.test(url)) throw error;

  const saved = readSavedUser();
  if (!saved?.refreshToken) throw error;
  original._sessionRetried = true;
  try {
    const { data } = await axios.post(getApiUrl('/api/users/refresh'), { refreshToken: saved.refreshToken }, { timeout: 20000 });
    if (!data?.token || !data?.refreshToken) throw new Error('Session refresh did not return a new session');
    localStorage.setItem('user', JSON.stringify(data));
    original.headers = original.headers || {};
    original.headers.Authorization = `Bearer ${data.token}`;
    return client(original);
  } catch {
    localStorage.removeItem('user');
    throw error;
  }
});

export default client;
