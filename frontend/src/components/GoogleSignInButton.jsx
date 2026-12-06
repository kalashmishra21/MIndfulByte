import { useLayoutEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { API_CONFIG } from '../utils/config';

const GoogleSignInButton = ({ onSuccess, onError }) => {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(null);

  useLayoutEffect(() => {
    if (!containerRef.current) return undefined;
    setWidth(Math.min(400, Math.max(200, Math.floor(containerRef.current.clientWidth))));
    return undefined;
  }, []);

  return (
    <div className="google-btn-container" ref={containerRef}>
      {API_CONFIG.GOOGLE_CLIENT_ID ? width ? (
        <GoogleLogin onSuccess={onSuccess} onError={onError} width={width} size="large" theme="outline" shape="rectangular" text="continue_with" logo_alignment="left" useOneTap={false} auto_select={false} />
      ) : <span aria-hidden="true" /> : <p>Google sign-in is unavailable. Continue with email and password.</p>}
    </div>
  );
};

export default GoogleSignInButton;
