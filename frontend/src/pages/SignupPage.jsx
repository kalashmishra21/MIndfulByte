import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import GoogleSignInButton from '../components/GoogleSignInButton';
import AuthContext from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './Auth.css';
import * as BiIcons from 'react-icons/bi';
import * as FaIcons from 'react-icons/fa';
import { FiMoon, FiSun } from 'react-icons/fi';

const SignupPage = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const { register, googleLogin, error, clearError, user, submitting } = useContext(AuthContext);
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

  const { fullName, email, password, confirmPassword } = formData;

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
    
    if (!fullName || !email || !password || !confirmPassword) {
      setErrorMessage('Please fill in all fields');
      return;
    }
    
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match');
      return;
    }
    
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Please agree to the Terms of Service and Privacy Policy');
      return;
    }
    
    try {
    const nameParts = fullName.trim().split(/\s+/);
    const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || '';

      const userData = await register({
        firstName,
        lastName,
        email,
        password,
      });

      if (userData?.requiresEmailConfirmation) {
        setSuccessMessage(userData.message || 'Check your email to confirm your account before signing in.');
      } else if (userData?.token) {
        setSuccessMessage('Account created successfully! Redirecting...');
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      console.error('Signup error:', error);
      const errorMsg = error.response?.data?.message || 
                      error.message || 
                      'Registration failed. Please try again.';
      
      if (errorMsg.includes('User already exists') || errorMsg.includes('Email already registered')) {
        setErrorMessage('An account with this email already exists. Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 2500);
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
        setSuccessMessage('Google signup successful! Redirecting...');
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      console.error('Google signup error:', error);
      let errorMessage = 'Failed to sign up with Google';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setErrorMessage(errorMessage);
    }
  };

  const handleGoogleError = (error) => {
    console.error('Google signup error:', error);
    setErrorMessage('Failed to sign up with Google. Please try again or use email/password.');
  };

  return (
    <div className="auth-container auth-signup">
      <nav className="auth-topbar" aria-label="Account navigation">
        <Link to="/" className="auth-brand"><BiIcons.BiCalendarCheck aria-hidden="true" /> MindfulByte</Link>
        <div className="auth-nav-actions"><button type="button" className="auth-theme" onClick={toggleTheme} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>{isDark ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />} {isDark ? 'Light' : 'Dark'}</button><Link to="/" className="auth-back">← Back to home</Link></div>
      </nav>
      <div className="auth-form-container">
        <div className="auth-header">
          <span className="auth-eyebrow">BEGIN YOUR JOURNEY</span>
          <h2>Find your rhythm.</h2>
          <p>Create your space for daily discovery.</p>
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
            <label htmlFor="fullName" className="form-label">Full Name</label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              value={fullName}
              onChange={onChange}
              placeholder="Enter your full name"
              className="form-input"
              autoComplete="name"
              required
              minLength="2"
            />
          </div>
          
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
                placeholder="Create a password"
                className="form-input password-input"
                autoComplete="new-password"
                required
                minLength="6"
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
          
          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
            <div className="password-input-container">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                name="confirmPassword"
                value={confirmPassword}
                onChange={onChange}
                placeholder="Confirm your password"
                className="form-input password-input"
                autoComplete="new-password"
                required
                minLength="6"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <FaIcons.FaEyeSlash /> : <FaIcons.FaEye />}
              </button>
            </div>
          </div>
          
          <div className="terms-checkbox">
            <input type="checkbox" id="terms" checked={agreeTerms} onChange={() => setAgreeTerms(!agreeTerms)} required />
            <label htmlFor="terms">I understand my learning progress and account details are saved to my profile.</label>
          </div>
          
          <button type="submit" className="auth-button" disabled={submitting}>
            {submitting ? "Creating account…" : "Sign Up"}
          </button>
        </form>
        
        <div className="divider">
          <span>OR</span>
        </div>
        
        <GoogleSignInButton onSuccess={handleGoogleSuccess} onError={handleGoogleError} />
        
        <p className="auth-redirect">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default SignupPage;
