import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PanelRight, X } from 'lucide-react';
import SchemaPanel from './SchemaPanel';

// One schema panel per page. Every SQL block and exercise registers its database here;
// the panel shows the database of the block nearest the top of the screen, and a column
// click goes into that block's editor.
const Ctx = createContext(null);

export function usePageSchema(datasetId, db, editorRef) {
  const ctx = useContext(Ctx);
  const ref = useRef(null);
  const reg = ctx?.register;
  useLayoutEffect(() => {
    if (!reg) return undefined;
    return reg({ ref, db, datasetId, editorRef });
  }, [reg, db, datasetId, editorRef]);
  return { ref, changed: ctx?.bump || (() => {}) };
}

export function PageSchemaProvider({ children, pageKey }) {
  const entries = useRef(new Set());
  const [count, setCount] = useState(0);
  const [active, setActive] = useState(null);
  const [tick, setTick] = useState(0);

  const pick = useCallback(() => {
    const top = 80; // just under the top bar
    let best = null;
    let bestTop = Infinity;
    for (const e of entries.current) {
      const el = e.ref.current;
      if (!el || !el.offsetParent) continue; // hidden (another lesson step)
      const r = el.getBoundingClientRect();
      if (r.bottom < top) continue; // scrolled past
      if (r.top < bestTop) {
        bestTop = r.top;
        best = e;
      }
    }
    setActive((cur) => (cur === best ? cur : best));
  }, []);

  const register = useCallback(
    (e) => {
      entries.current.add(e);
      setCount(entries.current.size);
      requestAnimationFrame(pick);
      return () => {
        entries.current.delete(e);
        setCount(entries.current.size);
        requestAnimationFrame(pick);
      };
    },
    [pick]
  );
  const bump = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(pick);
    };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    // lesson steps show and hide blocks without scrolling
    const mo = new MutationObserver(on);
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      mo.disconnect();
    };
  }, [pick]);
  useEffect(() => {
    requestAnimationFrame(pick);
  }, [pageKey, pick]);

  const value = useMemo(() => ({ register, bump, active, count, tick }), [register, bump, active, count, tick]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePageSchemaState() {
  return useContext(Ctx);
}

// The rail itself: sticky on wide screens, a "Schema" button and sheet on narrow ones.
export function PageSchemaRail() {
  const ctx = useContext(Ctx);
  const [open, setOpen] = useState(false);
  if (!ctx || !ctx.count) return null;
  const a = ctx.active;
  const body = a ? (
    <SchemaPanel db={a.db} tick={ctx.tick} onInsert={(name) => a.editorRef.current?.insert(name)} />
  ) : (
    <p className="sp-empty">Scroll to a SQL block to see its tables.</p>
  );
  const head = (
    <div className="ps-head">
      <span className="ps-title">Schema</span>
      {a && <span className="db-chip">db: {a.datasetId || 'scratch'}</span>}
    </div>
  );
  return (
    <>
      <aside className="page-schema" aria-label="Schema of the database in use">
        {head}
        <p className="ps-tip">Click a column to add it to the editor.</p>
        {body}
      </aside>
      <button className="ghost ps-fab" onClick={() => setOpen(true)} aria-expanded={open}>
        <PanelRight className="btn-icon" aria-hidden="true" />
        Schema
      </button>
      {open && (
        <div className="ps-sheet" role="dialog" aria-label="Schema">
          <div className="ps-sheet-bar">
            {head}
            <button className="quiet icon" onClick={() => setOpen(false)} aria-label="Close schema">
              <X className="btn-icon" aria-hidden="true" />
            </button>
          </div>
          {a ? (
            <SchemaPanel
              db={a.db}
              tick={ctx.tick}
              onInsert={(name) => {
                a.editorRef.current?.insert(name);
                setOpen(false);
              }}
            />
          ) : (
            body
          )}
        </div>
      )}
    </>
  );
}
