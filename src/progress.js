import { useSyncExternalStore } from 'react';

const KEY = 'querylab-progress-v1';
let state = load();
const listeners = new Set();

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { visited: {}, solved: {} };
  } catch {
    return { visited: {}, solved: {} };
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
  listeners.forEach((l) => l());
}

export function markVisited(id) {
  if (state.visited[id]) return;
  state = { ...state, visited: { ...state.visited, [id]: Date.now() } };
  save();
}
export function markSolved(id) {
  if (state.solved[id]) return;
  state = { ...state, solved: { ...state.solved, [id]: Date.now() } };
  save();
}
export function resetProgress() {
  state = { visited: {}, solved: {} };
  save();
}
export function useProgress() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}
