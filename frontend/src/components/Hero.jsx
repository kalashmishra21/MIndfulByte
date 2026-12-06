import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowDown, FiArrowUpRight, FiBookOpen, FiCompass, FiHeart } from 'react-icons/fi';
import './Hero.css';

const practices = [
  { label: 'Notice', icon: FiCompass, title: 'Pause and notice.', prompt: 'What is one thing you are feeling right now?', detail: 'A small check-in can make space for a clearer next step.' },
  { label: 'Explore', icon: FiBookOpen, title: 'Get curious.', prompt: 'What would you like to understand a little better?', detail: 'Follow a question, and see where it takes you.' },
  { label: 'Grow', icon: FiHeart, title: 'Take it with you.', prompt: 'What is one kind action you can take today?', detail: 'Insight becomes useful when you bring it into your day.' },
];

const Hero = ({ publicView = false }) => {
  const [selected, setSelected] = useState(0);
  const current = practices[selected];

  const tiltScene = (event) => {
    if (event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    event.currentTarget.style.setProperty('--tilt-x', `${(x * 11).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${(-y * 9).toFixed(2)}deg`);
  };

  const resetScene = (event) => {
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
  };

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-content">
        <div className="hero-copy">
          <span className="hero-kicker"><span className="hero-kicker-dot" /> A daily moment for your mind</span>
          <h1 id="hero-title" className="hero-title">A little insight.<br /><em>A little more you.</em></h1>
          <p className="hero-subtitle">Explore an idea from psychology, try a quick reflection, and take something meaningful into your day.</p>
          <div className="hero-actions">
            {publicView ? <Link className="hero-primary" to="/signup">Start your journey <FiArrowUpRight aria-hidden="true" /></Link> : <a className="hero-primary" href="#today-byte">Explore today’s byte <FiArrowUpRight aria-hidden="true" /></a>}
            <Link className="hero-secondary" to={publicView ? '/login' : '/all-bytes'}>{publicView ? 'I already have an account' : 'Browse the library'} <FiArrowUpRight aria-hidden="true" /></Link>
          </div>
          <div className="hero-note"><span className="hero-note-line" /> One idea at a time, at your pace.</div>
        </div>
        <div className="hero-scene" onPointerMove={tiltScene} onPointerLeave={resetScene}>
          <div className="hero-scene-layer" aria-hidden="true" />
          <div className="hero-practice" aria-label="Interactive reflection preview">
            <div className="hero-practice-top"><span>YOUR MOMENT OF CLARITY</span><span>0{selected + 1} / 03</span></div>
            <div className="hero-practice-symbol" aria-hidden="true"><current.icon /></div>
            <div className="hero-practice-body" key={current.label} aria-live="polite">
              <span className="hero-practice-label">A gentle place to begin</span>
              <h2>{current.title}</h2>
              <p className="hero-practice-question">{current.prompt}</p>
              <p className="hero-practice-detail">{current.detail}</p>
            </div>
            <div className="hero-practice-tabs" role="group" aria-label="Choose a reflection prompt">
              {practices.map((practice, index) => (
                <button key={practice.label} className={selected === index ? 'active' : ''} type="button" onClick={() => setSelected(index)} aria-pressed={selected === index}>
                  <practice.icon aria-hidden="true" /> {practice.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <a className="hero-scroll" href={publicView ? '#how-it-works' : '#today-byte'}>Keep exploring <FiArrowDown aria-hidden="true" /></a>
    </section>
  );
};

export default Hero;
