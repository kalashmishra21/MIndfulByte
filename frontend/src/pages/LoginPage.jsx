import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import GoogleSignInButton from '../components/GoogleSignInButton';
import AuthContext from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './Auth.css';
import * as BiIcons from 'react-icons/bi';
import * as FaIcons from 'react-icons/fa';
import { FiMoon, FiSun } from 'react-icons/fi';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const { login, googleLogin, error, clearError, user, submitting } = useContext(AuthContext);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  // Add auth-page class to body for dark theme and remove scrollbar
  useEffect(() => {
    document.body.classList.add('auth-page');
    
    // Cleanup function to remove the class when component unmounts
    return () => {
      document.body.classList.remove('auth-page');
    };
  }, []);

  const { email, password } = formData;

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMessage('');
    setSuccessMessage('');
    clearError();
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    
    if (!email || !password) {
      setErrorMessage('Please fill in all fields');
      return;
    }

    try {
      const userData = await login(email, password);
      if (userData) {
        setSuccessMessage('Login successful! Redirecting...');
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      console.error('Login error:', error);
      const errorMsg = error.response?.data?.message || 
                      error.message || 
                      'Login failed. Please try again.';
      
      // Handle specific error cases
      if (errorMsg.includes('User not found') || errorMsg.includes('No account found') || errorMsg.includes('No user found')) {
        setErrorMessage('No account found with this email. Redirecting to signup page...');
        setTimeout(() => {
          navigate('/signup');
        }, 2500);
      } else if (errorMsg.includes('Invalid password') || errorMsg.includes('Incorrect password') || errorMsg.includes('Invalid credentials')) {
        setErrorMessage('Incorrect password. Please try again.');
      } else {
        setErrorMessage(errorMsg);
      }
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      if (!credentialResponse.credential) throw new Error('Google did not return a credential');
      const userData = await googleLogin(credentialResponse.credential);
      if (userData) {
        setSuccessMessage('Google login successful! Redirecting...');
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      console.error('Google login error:', error);
      let errorMessage = 'Failed to sign in with Google';
      
      if (error.response?.status === 403) {
        errorMessage = 'This Google account is not authorized to access this application';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setErrorMessage(errorMessage);
    }
  };

  const handleGoogleError = (error) => {
    console.error('Google login error:', error);
    setErrorMessage('Failed to sign in with Google. Please try again or use email/password.');
  };

  return (
    <div className="auth-container">
      <nav className="auth-topbar" aria-label="Account navigation">
        <Link to="/" className="auth-brand"><BiIcons.BiCalendarCheck aria-hidden="true" /> MindfulByte</Link>
        <div className="auth-nav-actions"><button type="button" className="auth-theme" onClick={toggleTheme} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>{isDark ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />} {isDark ? 'Light' : 'Dark'}</button><Link to="/" className="auth-back">← Back to home</Link></div>
      </nav>
      <div className="auth-form-container">
        <div className="auth-header">
          <span className="auth-eyebrow">YOUR SPACE AWAITS</span>
          <h2>Welcome back.</h2>
          <p>Pick up where your curiosity left off.</p>
        </div>
        
        {(errorMessage || error) && (
          <div className={`message ${errorMessage?.includes('Redirecting') ? 'info' : 'error'}`}>
            <span className="message-icon">
              {errorMessage?.includes('Redirecting') ? 
                <FaIcons.FaInfoCircle /> : 
                <FaIcons.FaExclamationTriangle />
              }
            </span>
            <span className="message-text">
              {errorMessage || error}
            </span>
          </div>
        )}

        {successMessage && (
          <div className="message success">
            <span className="message-icon">
              <FaIcons.FaCheckCircle />
            </span>
            <span className="message-text">
              {successMessage}
            </span>
          </div>
        )}
        
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label htmlFor="email" className="form-label">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={onChange}
              placeholder="Enter your email"
              className="form-input"
              autoComplete="email"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password" className="form-label">Password</label>
            <div className="password-input-container">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                value={password}
                onChange={onChange}
                placeholder="Enter your password"
                className="form-input password-input"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaIcons.FaEyeSlash /> : <FaIcons.FaEye />}
              </button>
            </div>
          </div>
          
          <button type="submit" className="auth-button" disabled={submitting}>
            {submitting ? "Signing in…" : "Log In"}
          </button>
        </form>
        
        <div className="divider">
          <span>OR</span>
        </div>
        
        <GoogleSignInButton onSuccess={handleGoogleSuccess} onError={handleGoogleError} />
        
        <p className="auth-redirect">
          Don't have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
