import { useState } from 'react';
import { Check, X, CircleCheck, CircleX } from 'lucide-react';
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
        <span className="tag tag-quiz">
          {solved && <CircleCheck className="btn-icon" aria-hidden="true" />}
          {solved ? 'Got it' : 'Quick check'}
        </span>
        <div className="ex-prompt">{q}</div>
      </div>
      <div className="options">
        {options.map((o, i) => (
          <button
            key={i}
            className={`option ${picked === i ? (i === answer ? 'right' : 'wrong') : ''} ${picked !== null && i === answer ? 'reveal' : ''}`}
            onClick={() => choose(i)}
          >
            <span className="opt-letter" aria-hidden={picked !== null && (picked === i || i === answer) ? 'true' : undefined}>
              {picked !== null && i === answer ? <Check /> : picked === i ? <X /> : String.fromCharCode(65 + i)}
            </span>
            <span className="opt-text">{o}</span>
          </button>
        ))}
      </div>
      {picked !== null && (
        <div key={picked} className={`${picked === answer ? 'verdict good' : 'verdict bad'} quiz-explain`} role="status">
          {picked === answer ? <CircleCheck className="btn-icon" aria-hidden="true" /> : <CircleX className="btn-icon" aria-hidden="true" />}
          <span>
            <b>{picked === answer ? 'Correct.' : 'Not quite.'}</b> {explain}
          </span>
        </div>
      )}
    </div>
  );
}
