import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, CornerDownLeft } from 'lucide-react';
import { ALL } from '../lessons';

// Ctrl/⌘ + K: jump to any page by typing part of its title or module.
export function matchPages(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return ALL;
  return ALL.filter((it) => {
    const hay = `${it.title} ${it.module}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export default function CommandPalette({ open, onClose, go, visited }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef(null);
  const list = useRef(null);
  const hits = useMemo(() => matchPages(q), [q]);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setSel(0);
    const last = document.activeElement;
    requestAnimationFrame(() => input.current?.focus());
    return () => last?.focus?.();
  }, [open]);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  if (!open) return null;
  const pick = (it) => {
    onClose();
    go(it.id);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(hits.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter' && hits[sel]) {
      e.preventDefault();
      pick(hits[sel]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') {
      e.preventDefault(); // keep focus in the dialog
    }
  };

  return (
    <div className="cmdk-scrim" onMouseDown={onClose}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Go to a page" onMouseDown={(e) => e.stopPropagation()}>
        <div className="cmdk-field">
          <Search className="btn-icon" aria-hidden="true" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Go to a lesson, tool or practice set"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={hits[sel] ? `cmdk-${hits[sel].id}` : undefined}
            aria-label="Search pages"
          />
          <kbd>Esc</kbd>
        </div>
        <ul className="cmdk-list" id="cmdk-list" role="listbox" ref={list}>
          {hits.map((it, i) => (
            <li
              key={it.id}
              id={`cmdk-${it.id}`}
              role="option"
              aria-selected={i === sel}
              className={i === sel ? 'on' : ''}
              onMouseMove={() => setSel(i)}
              onClick={() => pick(it)}
            >
              <span className={`dot ${visited[it.id] ? 'seen' : ''}`} />
              <span className="cmdk-title">{it.title}</span>
              <span className="cmdk-module">{it.module}</span>
              {i === sel && <CornerDownLeft className="cmdk-enter" aria-hidden="true" />}
            </li>
          ))}
          {!hits.length && <li className="cmdk-empty">No page matches "{q}".</li>}
        </ul>
      </div>
    </div>
  );
}
