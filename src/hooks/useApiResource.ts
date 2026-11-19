import { useCallback, useEffect, useState } from 'react';

export interface ApiResourceState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Generic API resource loader: handles loading, error and refetch.
 * Pass a stable `fetcher` (memoize with useCallback if it depends on props).
 */
export function useApiResource<T>(
  fetcher: () => Promise<T>,
): ApiResourceState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const executeLoad = useCallback(
    async (isCancelled?: () => boolean) => {
      try {
        const result = await fetcher();
        if (isCancelled?.()) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (isCancelled?.()) return;
        setData(null);
        setError(err instanceof Error ? err.message : 'Error inesperado');
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [fetcher],
  );

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoading(true);
      setError(null);
      await executeLoad(() => cancelled);
    });
    return () => {
      cancelled = true;
    };
  }, [executeLoad]);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    await executeLoad();
  }, [executeLoad]);

  return { data, loading, error, refetch };
}
