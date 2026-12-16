import { useState } from 'react';
import { markSolved, useProgress } from '../progress';

// Multiple choice check-yourself question.
export default function Quiz({ id, q, options, answer, explain }) {
  const [picked, setPicked] = useState(null);
  const progress = useProgress();
  const solved = !!progress.solved[id];
  const choose = (i) => {
    setPicked(i);
    if (i === answer) markSolved(id);
  };
  return (
    <div className={`quiz ${solved ? 'is-solved' : ''}`}>
      <div className="ex-head">
        <span className="tag tag-quiz">{solved ? '✓ Got it' : 'Quick check'}</span>
        <div className="ex-prompt">{q}</div>
      </div>
      <div className="options">
        {options.map((o, i) => (
          <button
            key={i}
            className={`option ${picked === i ? (i === answer ? 'right' : 'wrong') : ''} ${picked !== null && i === answer ? 'reveal' : ''}`}
            onClick={() => choose(i)}
          >
            <span className="opt-letter">{String.fromCharCode(65 + i)}</span> {o}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className={picked === answer ? 'verdict good' : 'verdict bad'}>
          {picked === answer ? '✓ Correct. ' : '✗ Not quite. '}
          {explain}
        </div>
      )}
    </div>
  );
}
