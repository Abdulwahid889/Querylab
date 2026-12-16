import { useEffect, useRef } from 'react';
import { EditorView, keymap, placeholder as ph } from '@codemirror/view';
import { EditorState, Prec } from '@codemirror/state';
import { basicSetup } from 'codemirror';
import { sql, SQLite } from '@codemirror/lang-sql';
import { syntaxHighlighting } from '@codemirror/language';
import { oneDarkHighlightStyle } from '@codemirror/theme-one-dark';

const theme = EditorView.theme({
  '&': { fontSize: '14px', backgroundColor: 'var(--code-bg)', color: 'var(--code-fg)' },
  '.cm-content': { fontFamily: 'var(--mono)', padding: '10px 0', caretColor: 'var(--accent)', fontVariantLigatures: 'none' },
  '.cm-gutters': { backgroundColor: 'var(--code-bg)', color: 'var(--muted)', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--code-active)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-tooltip': { backgroundColor: 'var(--panel)', border: '1px solid var(--line)' },
});

export default function SqlEditor({ value, onChange, onRun, schema, minHeight = 90, placeholder, language }) {
  const host = useRef(null);
  const view = useRef(null);
  const runRef = useRef(onRun);
  const changeRef = useRef(onChange);
  runRef.current = onRun;
  changeRef.current = onChange;

  useEffect(() => {
    const exts = [
      basicSetup,
      theme,
      EditorView.lineWrapping,
      Prec.highest(
        keymap.of([
          { key: 'Mod-Enter', run: () => (runRef.current?.(), true) },
          { key: 'Shift-Enter', run: () => (runRef.current?.(), true) },
        ])
      ),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) changeRef.current?.(u.state.doc.toString());
      }),
      EditorView.theme({ '.cm-content, .cm-gutter': { minHeight: `${minHeight}px` } }),
    ];
    if (language !== 'plain') exts.push(sql({ dialect: SQLite, schema: schema || {}, upperCaseKeywords: true }));
    if (placeholder) exts.push(ph(placeholder));
    if (document.documentElement.dataset.theme === 'dark') exts.push(syntaxHighlighting(oneDarkHighlightStyle));
    view.current = new EditorView({
      state: EditorState.create({ doc: value || '', extensions: exts }),
      parent: host.current,
    });
    return () => view.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(schema || {}), language]);

  // External value change (reset / load example)
  useEffect(() => {
    const v = view.current;
    if (v && value !== v.state.doc.toString()) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value || '' } });
    }
  }, [value]);

  return <div className="editor" ref={host} />;
}
