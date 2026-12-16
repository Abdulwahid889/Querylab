import { useEffect, useState, useLayoutEffect } from 'react';

// A short coach-mark tour. Each step points at an element on the page.
const STEPS = [
  { sel: '.sidebar', text: 'This is the course map. Lessons go top to bottom. A filled dot means you have opened that page.', place: 'right' },
  { sel: '.lesson-steps', text: 'Lessons are split into small steps. Read one, try the example, then press Next. You can switch to "Whole page" any time.', place: 'bottom' },
  { sel: '.sqlblock', text: 'Every grey box like this is a real database. Press ▶ Run (or Ctrl/⌘ + Enter) to run the SQL. Change it and run again, you cannot break anything.', place: 'bottom' },
  { sel: '.stat', text: 'Practice questions check your answer automatically. Your score shows up here and is saved in this browser.', place: 'bottom' },
  { sel: '.help-btn', text: 'Lost? Press ? to replay this tour, change your learning path or open the glossary.', place: 'bottom' },
];

export default function Tour({ onDone }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState(null);
  const step = STEPS[i];

  useLayoutEffect(() => {
    const el = document.querySelector(step.sel);
    if (!el) {
      setBox(null);
      return;
    }
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    const sidebarHidden = step.sel === '.sidebar' && r.right <= 0;
    setBox(sidebarHidden ? null : { top: r.top, left: r.left, width: r.width, height: Math.min(r.height, window.innerHeight - r.top - 10) });
  }, [i, step.sel]);

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onDone]);

  const pad = 6;
  const tipStyle = box
    ? step.place === 'right' && window.innerWidth > 900
      ? { top: Math.max(70, box.top + 20), left: box.left + box.width + 18 }
      : { top: Math.min(box.top + box.height + 16, window.innerHeight - 220), left: Math.max(12, Math.min(box.left, window.innerWidth - 360)) }
    : { top: '35%', left: '50%', transform: 'translateX(-50%)' };

  return (
    <div className="tour" role="dialog" aria-label="Site tour">
      {box ? (
        <div className="tour-hole" style={{ top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} />
      ) : (
        <div className="tour-dim" />
      )}
      <div className="tour-tip" style={tipStyle}>
        <div className="tour-count">
          {i + 1} / {STEPS.length}
        </div>
        <p>{step.text}</p>
        <div className="ex-actions">
          <button className="ghost" onClick={onDone}>
            Skip
          </button>
          {i > 0 && (
            <button className="ghost" onClick={() => setI(i - 1)}>
              Back
            </button>
          )}
          <button className="primary" onClick={() => (i < STEPS.length - 1 ? setI(i + 1) : onDone())}>
            {i < STEPS.length - 1 ? 'Next' : 'Got it, start learning'}
          </button>
        </div>
      </div>
    </div>
  );
}
