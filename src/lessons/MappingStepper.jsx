import { useState } from 'react';
import ERDiagram, { RelTables } from '../components/ERDiagram';
import { LIBRARY, MAPPING_STEPS, tablesAt } from './erModels';

export default function MappingStepper() {
  const [step, setStep] = useState(-1);
  const s = step >= 0 ? MAPPING_STEPS[step] : null;
  return (
    <div className="stepper">
      <div className="steps">
        <button className={`step ${step === -1 ? 'active' : ''}`} onClick={() => setStep(-1)}>
          ER diagram
        </button>
        {MAPPING_STEPS.map((m, i) => (
          <button key={i} className={`step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`} onClick={() => setStep(i)}>
            <span className="step-n">{i + 1}</span>
            {m.title.split('·')[1].trim()}
          </button>
        ))}
      </div>
      <ERDiagram model={LIBRARY} highlight={s ? s.highlight : []} dim />
      {s ? (
        <>
          <h4>{s.title}</h4>
          <p>{s.text}</p>
          <RelTables tables={tablesAt(step)} fresh={s.fresh} />
        </>
      ) : (
        <p className="muted">
          A small library. Double rectangle = weak entity, double diamond = identifying relationship, double line = total participation, double ellipse = multivalued, dashed ellipse = derived, underline = key, dashed underline = partial key. Press the steps above to map it.
        </p>
      )}
      <div className="ex-actions">
        <button className="ghost" disabled={step < 0} onClick={() => setStep(step - 1)}>
          ← Back
        </button>
        <button className="primary" disabled={step >= MAPPING_STEPS.length - 1} onClick={() => setStep(step + 1)}>
          Next step →
        </button>
      </div>
    </div>
  );
}
