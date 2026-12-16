import { useEffect, useState, useCallback } from 'react';
import { createDb, getSchema } from '../db/engine';

// Each interactive block gets its own throwaway database so experiments never leak.
export function useDb(datasetId, setup = '') {
  const [db, setDb] = useState(null);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    let made = null;
    createDb(datasetId, setup)
      .then((d) => {
        made = d;
        if (alive) setDb(d);
        else d.close();
      })
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
      made?.close();
    };
  }, [datasetId, setup, version]);

  const reset = useCallback(() => {
    setDb(null);
    setVersion((v) => v + 1);
  }, []);
  return { db, error, reset };
}

export function editorSchema(db) {
  if (!db) return {};
  const out = {};
  for (const t of getSchema(db)) out[t.name] = t.columns.map((c) => c.name);
  return out;
}
