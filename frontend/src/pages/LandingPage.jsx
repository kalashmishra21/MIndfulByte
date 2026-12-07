import { useContext, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiBookOpen, FiCheckCircle, FiCompass, FiMoon, FiSun } from 'react-icons/fi';
import AuthContext from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Hero from '../components/Hero';
import './LandingPage.css';

const steps = [
  { icon: FiCompass, number: '01', title: 'Find a fresh perspective', detail: 'Read one short, useful idea from psychology.' },
  { icon: FiBookOpen, number: '02', title: 'Make it yours', detail: 'Try a small reflection and follow the questions that matter to you.' },
  { icon: FiCheckCircle, number: '03', title: 'Carry it forward', detail: 'Save the ideas you love and build a gentle daily rhythm.' },
];

const LandingPage = () => {
  const { user } = useContext(AuthContext);
  const { isDark, toggleTheme } = useTheme();
  useEffect(() => {
    document.body.classList.add('landing-body');
    return () => document.body.classList.remove('landing-body');
  }, []);

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link className="landing-brand" to="/" aria-label="MindfulByte home"><span aria-hidden="true">✳</span> MindfulByte</Link>
        <nav aria-label="Landing navigation">
          <button type="button" className="landing-theme" onClick={toggleTheme} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>{isDark ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />} {isDark ? 'Light' : 'Dark'}</button>
          <a href="#how-it-works">How it works</a>
          <Link to={user ? '/dashboard' : '/login'}>{user ? 'Dashboard' : 'Log in'}</Link>
          <Link className="landing-nav-cta" to={user ? '/dashboard' : '/signup'}>{user ? 'Open app' : 'Get started'} <FiArrowUpRight aria-hidden="true" /></Link>
        </nav>
      </header>
      <main>
        <Hero publicView />
        <section className="landing-steps" id="how-it-works" aria-labelledby="landing-steps-title">
          <div className="landing-section-heading"><span>HOW MINDFULBYTE WORKS</span><h2 id="landing-steps-title">A little practice. A lasting shift.</h2><p>No pressure to do more. Just a thoughtful place to begin.</p></div>
          <div className="landing-step-grid">
            {steps.map(step => <article className="landing-step" key={step.number}>
              <div className="landing-step-top"><span className="landing-step-icon"><step.icon aria-hidden="true" /></span><span>{step.number} / 03</span></div>
              <h3>{step.title}</h3><p>{step.detail}</p>
            </article>)}
          </div>
        </section>
        <section className="landing-invite" aria-labelledby="landing-invite-title">
          <span>A MOMENT FOR YOURSELF</span><h2 id="landing-invite-title">Your next insight starts here.</h2>
          <p>Curiosity grows one small step at a time.</p>
          <Link to={user ? '/dashboard' : '/signup'}>{user ? 'Continue learning' : 'Create your free account'} <FiArrowUpRight aria-hidden="true" /></Link>
        </section>
      </main>
      <footer className="landing-footer"><span>✳ MindfulByte</span><span>Explore · Reflect · Grow</span></footer>
    </div>
  );
};

export default LandingPage;
