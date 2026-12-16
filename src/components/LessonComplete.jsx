import { useEffect, useRef, useState } from 'react';
import { CircleCheck, ArrowRight } from 'lucide-react';

const COLORS = ['var(--color-accent)', 'var(--color-amber)', 'var(--color-code-number)', 'var(--color-accent-wash-2)'];

// The end of a lesson: a done state, what comes next, and one small confetti burst
// (only when the reader allows motion, and only the first time it comes into view).
export default function LessonComplete({ next, go }) {
  const ref = useRef(null);
  const [burst, setBurst] = useState(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    let timer;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setBurst(
          Array.from({ length: 26 }, (_, i) => ({
            dx: Math.round((Math.random() - 0.5) * 360),
            dy: Math.round(-60 - Math.random() * 120),
            r: Math.round(Math.random() * 540 - 270),
            c: COLORS[i % COLORS.length],
            d: Math.round(Math.random() * 120),
          }))
        );
        timer = setTimeout(() => setBurst(null), 1400);
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);
  return (
    <section className="lesson-done" ref={ref} aria-label="Lesson complete">
      <div className="lc-check" aria-hidden="true">
        <CircleCheck />
      </div>
      <div className="lc-body">
        <b>Lesson complete</b>
        <span>{next ? `Up next: ${next.title}` : 'That was the last page. Pick anything from the sidebar to revise.'}</span>
      </div>
      {next && (
        <button className="primary big" onClick={() => go(next.id)}>
          Next lesson
          <ArrowRight className="btn-icon" aria-hidden="true" />
        </button>
      )}
      {burst && (
        <span className="confetti" aria-hidden="true">
          {burst.map((p, i) => (
            <i key={i} style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--r': `${p.r}deg`, '--c': p.c, animationDelay: `${p.d}ms` }} />
          ))}
        </span>
      )}
    </section>
  );
}
