import axios from 'axios';
import { supabase } from './supabase';

const client = axios.create({ timeout: 20000 });

client.interceptors.request.use(async config => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

client.interceptors.response.use(response => response, async error => {
  const original = error.config;
  if (error.response?.status !== 401 || !original || original._sessionRetried) throw error;
  original._sessionRetried = true;
  const { data, error: refreshError } = await supabase.auth.refreshSession();
  if (refreshError || !data.session?.access_token) throw error;
  original.headers.Authorization = `Bearer ${data.session.access_token}`;
  return client(original);
});

export default client;
