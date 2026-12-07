import { createContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import axios from '../utils/http';
import { getApiUrl } from '../utils/config';

const AuthContext = createContext();

const profileFromSession = async session => {
  if (!session?.access_token || !session.user) return null;
  const { user, access_token, refresh_token, expires_in } = session;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return {
    _id: user.id,
    firstName: profile?.first_name || user.user_metadata?.first_name || user.user_metadata?.full_name?.split(' ')[0] || '',
    lastName: profile?.last_name || user.user_metadata?.last_name || '',
    email: user.email,
    phone: profile?.phone,
    profilePicture: profile?.profile_picture,
    role: profile?.role || 'user',
    token: access_token,
    refreshToken: refresh_token,
    expiresAt: Date.now() + (expires_in || 3600) * 1000,
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    // Remove the old API-managed session. Supabase now owns session persistence.
    localStorage.removeItem('user');
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const next = await profileFromSession(session);
      if (active) { setUser(next); setLoading(false); }
    }).catch(() => { if (active) setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer the profile request so it runs outside Supabase's auth lock.
      setTimeout(() => { profileFromSession(session).then(next => { if (active) setUser(next); }).catch(() => {}); }, 0);
    });
    axios.get(getApiUrl('/health')).catch(() => {});
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const authenticate = async action => {
    setError(null);
    setSubmitting(true);
    try {
      const { data, error: authError } = await action();
      if (authError) throw authError;
      if (!data?.session) return { requiresEmailConfirmation: true, message: 'Check your email to confirm your account before signing in.' };
      const next = await profileFromSession(data.session);
      setUser(next);
      return next;
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
      throw err;
    } finally { setSubmitting(false); }
  };

  const register = ({ firstName, lastName, email, password }) => authenticate(() => supabase.auth.signUp({
    email: email.trim().toLowerCase(), password,
    options: { data: { first_name: firstName, last_name: lastName, full_name: `${firstName} ${lastName}`.trim() } },
  }));
  const login = (email, password) => authenticate(() => supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password }));
  const googleLogin = async () => {
    setError(null);
    const { error: authError } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/dashboard` } });
    if (authError) { setError(authError.message); throw authError; }
  };
  const logout = useCallback(() => { setUser(null); supabase.auth.signOut().catch(() => {}); }, []);
  const handleAuthError = useCallback(err => { if (err.response?.status === 401) logout(); }, [logout]);
  const clearError = () => setError(null);
  return <AuthContext.Provider value={{ user, setUser, loading, submitting, error, register, login, googleLogin, logout, clearError, handleAuthError }}>{children}</AuthContext.Provider>;
};

export default AuthContext;
