import { Children, isValidElement, useState, useEffect } from 'react';

// Splits a lesson into steps at each <h3>. Step 0 is the intro before the first heading.
export function splitSteps(fragment) {
  const kids = Children.toArray(fragment?.props?.children ?? fragment).filter(Boolean);
  const steps = [];
  let cur = { title: 'Overview', items: [] };
  for (const k of kids) {
    if (isValidElement(k) && k.type === 'h3') {
      if (cur.items.length) steps.push(cur);
      cur = { title: textOf(k.props.children), items: [k] };
    } else cur.items.push(k);
  }
  if (cur.items.length) steps.push(cur);
  // A short intro reads better glued to the first real step.
  if (steps.length > 1 && steps[0].title === 'Overview' && steps[0].items.length <= 3) {
    const [intro, first, ...rest] = steps;
    return [{ title: first.title, items: [...intro.items, ...first.items] }, ...rest];
  }
  return steps;
}
function textOf(c) {
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(textOf).join('');
  if (isValidElement(c)) return textOf(c.props.children);
  return '';
}

export default function LessonSteps({ content, onePage, setOnePage, next, go }) {
  const steps = splitSteps(content);
  const [i, setI] = useState(0);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [i]);

  if (steps.length <= 1)
    return (
      <>
        {content}
        {next && (
          <div className="ls-nav">
            <span />
            <button className="primary big" onClick={() => go(next.id)}>
              Next: {next.title} →
            </button>
          </div>
        )}
      </>
    );
  const cur = steps[i];
  return (
    <>
      <div className="lesson-steps">
        <div className="ls-top">
          <div className="ls-dots">
            {steps.map((s, j) => (
              <button
                key={j}
                className={`ls-dot ${j === i && !onePage ? 'on' : ''} ${j < i && !onePage ? 'done' : ''}`}
                title={s.title}
                onClick={() => {
                  setOnePage(false);
                  setI(j);
                }}
              >
                <span>{j + 1}</span>
                <em>{s.title}</em>
              </button>
            ))}
          </div>
          <label className="check small">
            <input type="checkbox" checked={onePage} onChange={(e) => setOnePage(e.target.checked)} /> Whole page
          </label>
        </div>
      </div>
      {onePage ? (
        content
      ) : (
        <>
          {cur.items}
          <div className="ls-nav">
            <button className="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
              ← Back
            </button>
            <span className="muted small">
              Step {i + 1} of {steps.length}
            </span>
            {i < steps.length - 1 ? (
              <button className="primary big" onClick={() => setI(i + 1)}>
                Next: {steps[i + 1].title} →
              </button>
            ) : next ? (
              <button className="primary big" onClick={() => go(next.id)}>
                Lesson done. Next lesson: {next.title} →
              </button>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
