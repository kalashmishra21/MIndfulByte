import React from 'react';
import * as FaIcons from 'react-icons/fa';
import * as BiIcons from 'react-icons/bi';
import './Hero.css';

const Hero = () => {
  return (
    <section className="hero">
      {/* Animated Background */}
      <div className="hero-background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
        <div className="gradient-orb gradient-orb-3"></div>
      </div>

      {/* Main Content */}
      <div className="hero-content">
        <div className="hero-badge">
          <FaIcons.FaStar className="badge-icon" />
          <span>Daily Learning Journey</span>
        </div>

        <h1 className="hero-title">
          <span className="title-highlight">A little insight.</span> Every day.
          <br />
          <span className="title-gradient">A little more you.</span>
        </h1>

        <p className="hero-subtitle">
          Embark on a journey of self-discovery and growth with our curated daily wisdom. 
          Every step forward is progress worth celebrating.
        </p>

        <div className="hero-quote">
          <div className="quote-mark">
            <FaIcons.FaQuoteLeft />
          </div>
          <blockquote>
            "The journey of self-discovery begins with a single step."
          </blockquote>
          <cite>- Daily Byte Wisdom</cite>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="scroll-indicator">
        <div className="scroll-arrow">
          <BiIcons.BiChevronDown />
        </div>
        <span>Scroll to explore</span>
      </div>
    </section>
  );
};

export default Hero;
