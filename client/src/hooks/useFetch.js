import { useCallback, useEffect, useState } from 'react';

export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({
    data: null,
    meta: null,
    loading: true,
    error: null,
  });
  const [nonce, setNonce] = useState(0);

  const refetch = useCallback(() => {
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true, error: null }));

    Promise.resolve()
      .then(() => fetcher(controller.signal))
      .then((res) => {
        if (controller.signal.aborted) {
          return;
        }
        setState({
          data: res?.data ?? null,
          meta: res?.meta ?? null,
          loading: false,
          error: null,
        });
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return;
        }
        setState({
          data: null,
          meta: null,
          loading: false,
          error: err,
        });
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, ...deps]);

  return {
    ...state,
    refetch,
  };
}
