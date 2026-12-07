import { FcGoogle } from 'react-icons/fc';

const GoogleSignInButton = ({ onClick, disabled }) => (
  <button type="button" className="google-auth-button" onClick={onClick} disabled={disabled}>
    <FcGoogle aria-hidden="true" />
    <span>Continue with Google</span>
  </button>
);

export default GoogleSignInButton;
