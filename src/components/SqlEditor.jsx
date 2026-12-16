import { lazy, Suspense } from 'react';

export const MIN_LINES_PX = 5 * 21 + 24; // five lines plus padding

// CodeMirror is the largest thing in the app, so it loads on first use. Until it arrives the
// box shows the starting text at the same size, so the page does not jump when it swaps in.
const Impl = lazy(() => import('./SqlEditorImpl'));

function Placeholder({ value, placeholder, minHeight = 90 }) {
  return (
    <div className="editor editor-wait" aria-busy="true">
      <pre style={{ minHeight: `${Math.max(minHeight, MIN_LINES_PX)}px` }}>{value || <span className="editor-ph">{placeholder}</span>}</pre>
    </div>
  );
}

export default function SqlEditor(props) {
  return (
    <Suspense fallback={<Placeholder {...props} />}>
      <Impl {...props} />
    </Suspense>
  );
}
