import { useEffect, useRef } from 'react';
import { EditorView, keymap, placeholder as ph } from '@codemirror/view';
import { EditorState, Prec } from '@codemirror/state';
import { basicSetup } from 'codemirror';
import { sql, SQLite } from '@codemirror/lang-sql';
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

// Code surface (light paper in light mode); every colour is a design token so light and dark follow the theme.
const theme = EditorView.theme(
  {
    '&': { fontSize: '14px', backgroundColor: 'var(--color-graphite)', color: 'var(--color-graphite-ink)' },
    '.cm-content': { fontFamily: 'var(--font-mono)', padding: '12px 0', caretColor: 'var(--color-ink)', fontVariantLigatures: 'none' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--color-ink)', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: 'var(--color-graphite)', color: 'var(--color-graphite-muted)', border: 'none', paddingLeft: '4px' },
    '.cm-activeLine': { backgroundColor: 'var(--color-graphite-2)' },
    '.cm-activeLineGutter': { backgroundColor: 'var(--color-graphite-2)', color: 'var(--color-graphite-ink)' },
    '&.cm-focused': { outline: 'none' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'var(--color-code-select)' },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--color-graphite-3)', color: 'var(--color-graphite-ink)', outline: 'none' },
    '.cm-placeholder': { color: 'var(--color-graphite-muted)', whiteSpace: 'nowrap' },
    '.cm-foldPlaceholder': { backgroundColor: 'var(--color-graphite-3)', border: 'none', color: 'var(--color-graphite-ink)' },
    '.cm-tooltip': { backgroundColor: 'var(--color-surface)', color: 'var(--color-ink)', border: '1px solid var(--color-rule)', borderRadius: '6px' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--color-accent)', color: 'var(--color-accent-ink)' },
    '.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--font-mono)' },
  }
);

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier], color: 'var(--color-code-keyword)', fontWeight: '700' },
  { tag: [t.string, t.special(t.string)], color: 'var(--color-code-string)' },
  { tag: [t.number, t.bool, t.null], color: 'var(--color-code-number)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--color-code-comment)', fontStyle: 'italic' },
  { tag: [t.typeName, t.standard(t.name)], color: 'var(--color-code-keyword)', fontWeight: '700' },
  { tag: [t.operator, t.punctuation, t.separator, t.paren], color: 'var(--color-graphite-muted)' },
  { tag: [t.name, t.propertyName, t.variableName], color: 'var(--color-graphite-ink)' },
]);

import { MIN_LINES_PX } from './SqlEditor';

// apiRef (optional) receives { insert(text) } so a schema panel can drop a name at the cursor.
export default function SqlEditorImpl({ value, onChange, onRun, schema, minHeight = 90, placeholder, language, apiRef }) {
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
      Prec.high(syntaxHighlighting(highlight)),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': language === 'plain' ? 'Expression editor' : 'SQL editor' }),
      Prec.highest(
        keymap.of([
          { key: 'Mod-Enter', run: () => (runRef.current?.(), true) },
          { key: 'Shift-Enter', run: () => (runRef.current?.(), true) },
        ])
      ),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) changeRef.current?.(u.state.doc.toString());
      }),
      // about five lines to start; the editor grows as you type
      EditorView.theme({ '.cm-content, .cm-gutter': { minHeight: `${Math.max(minHeight, MIN_LINES_PX)}px` } }),
    ];
    if (language !== 'plain') exts.push(sql({ dialect: SQLite, schema: schema || {}, upperCaseKeywords: true }));
    if (placeholder) exts.push(ph(placeholder));
    view.current = new EditorView({
      state: EditorState.create({ doc: value || '', extensions: exts }),
      parent: host.current,
    });
    if (apiRef) {
      apiRef.current = {
        insert(text) {
          const v = view.current;
          if (!v) return;
          v.dispatch(v.state.replaceSelection(text));
          v.focus();
        },
      };
    }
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
