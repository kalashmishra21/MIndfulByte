const config = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const apiKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !apiKey) {
    const error = new Error('Supabase is not configured');
    error.status = 503;
    throw error;
  }
  return { url, apiKey };
};

const request = async (path, { method = 'GET', token, body, headers = {} } = {}) => {
  const { url, apiKey } = config();
  const requestHeaders = { apikey: apiKey, ...headers };
  if (token) requestHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined && !Buffer.isBuffer(body)) requestHeaders['Content-Type'] = 'application/json';

  const response = await fetch(`${url}${path}`, {
    method,
    headers: requestHeaders,
    ...(body === undefined ? {} : { body: Buffer.isBuffer(body) ? body : JSON.stringify(body) }),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); }
    catch { data = text; }
  }

  if (!response.ok) {
    const error = new Error(data?.msg || data?.message || data?.error_description || data?.error || 'Supabase request failed');
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }
  return { data, headers: response.headers };
};

const authRequest = (path, options = {}) => request(`/auth/v1${path}`, options);
const restRequest = (path, options = {}) => request(`/rest/v1${path}`, options);
const storageRequest = (path, options = {}) => request(`/storage/v1${path}`, options);
const publicUrl = path => `${config().url}/storage/v1/object/public/${path}`;

module.exports = { authRequest, config, publicUrl, request, restRequest, storageRequest };
