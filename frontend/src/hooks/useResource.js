import { useEffect, useState } from 'react';
import axios from 'axios';
export function useResource(load) {
  const [result, setResult] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);
  useEffect(() => {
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
  }, [load, version]);
  return { ...result, reload: () => setVersion((value) => value + 1) };
}
