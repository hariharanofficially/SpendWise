import { useEffect, useState } from 'react';
import axios from 'axios';
export function useResource(load, enabled = true) {
  const [result, setResult] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setResult({ data: null, error: null, loading: true });
    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (!controller.signal.aborted && !axios.isCancel(error))
          setResult({ data: null, error, loading: false });
      });
    return () => controller.abort();
  }, [load, version, enabled]);
  return { ...result, enabled, reload: () => setVersion((value) => value + 1) };
}
