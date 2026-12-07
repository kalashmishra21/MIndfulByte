import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => (
  <footer className="footer">
    <div className="footer-container">
      <div className="footer-section">
        <h3 className="footer-title">MindfulByte</h3>
        <p className="footer-tagline">A thoughtful idea each day, at your own pace.</p>
      </div>
      <div className="footer-section">
        <h3 className="footer-heading">Explore</h3>
        <nav className="footer-links-inline" aria-label="Footer navigation">
          <Link to="/dashboard">Today's byte</Link>
          <Link to="/all-bytes">Explore bytes</Link>
          <Link to="/practice">Thinking practice</Link>
          <Link to="/bookmarks">Bookmarks</Link>
          <Link to="/badges">Your badges</Link>
        </nav>
      </div>
    </div>
    <div className="footer-bottom"><p>MindfulByte · Make space for curiosity.</p></div>
  </footer>
);

export default Footer;
