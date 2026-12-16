import { useSyncExternalStore } from 'react';

const KEY = 'querylab-prefs-v1';
let state = load();
const subs = new Set();
function load() {
  try {
    return { path: null, toured: false, onePage: false, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { path: null, toured: false, onePage: false };
  }
}
export function setPref(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f());
}
export function usePrefs() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state
  );
}

export const PATHS = {
  new: {
    label: 'I am new to databases',
    blurb: 'Start from zero. Small steps, lots of guidance, one idea at a time.',
    start: 'basics-tables',
  },
  some: {
    label: 'I know a bit of SQL',
    blurb: 'Skip the absolute basics and jump into SELECT, joins and grouping.',
    start: 'sql-select',
  },
  exam: {
    label: 'I have an exam soon',
    blurb: 'Go straight to the practice activities and mock quizzes.',
    start: 'p-q1',
  },
};
