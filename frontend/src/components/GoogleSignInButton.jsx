import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { API_CONFIG } from '../utils/config';

const GoogleSignInButton = ({ onSuccess, onError }) => {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(320);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const resize = () => setWidth(Math.min(400, Math.max(200, Math.floor(containerRef.current.clientWidth))));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="google-btn-container" ref={containerRef}>
      {API_CONFIG.GOOGLE_CLIENT_ID ? (
        <GoogleLogin onSuccess={onSuccess} onError={onError} width={width} size="large" theme="outline" shape="rectangular" text="continue_with" logo_alignment="left" useOneTap={false} auto_select={false} />
      ) : <p>Google sign-in is unavailable. Continue with email and password.</p>}
    </div>
  );
};

export default GoogleSignInButton;
