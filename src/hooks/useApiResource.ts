import { useCallback, useEffect, useState } from 'react';

export interface RefetchOptions {
  /** true: actualiza los datos sin mostrar el estado de carga (para polling). */
  silent?: boolean;
}

export interface ApiResourceState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: (options?: RefetchOptions) => Promise<void>;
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

  const load = useCallback(
    async (options?: RefetchOptions) => {
      if (!options?.silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const result = await fetcher();
        setData(result);
        setError(null);
      } catch (err) {
        // En un refresco silencioso se conservan los datos que ya había.
        if (!options?.silent) setData(null);
        setError(err instanceof Error ? err.message : 'Error inesperado');
      } finally {
        if (!options?.silent) setLoading(false);
      }
    },
    [fetcher],
  );

  // Carga inicial: el estado solo se actualiza al resolver la promesa, y se
  // ignora la respuesta si el componente ya se desmontó.
  useEffect(() => {
    let cancelled = false;
    fetcher()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setData(null);
        setError(err instanceof Error ? err.message : 'Error inesperado');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetcher]);

  return { data, loading, error, refetch: load };
}

/** Ejecuta `refetch({ silent: true })` cada `ms` mientras el componente vive. */
export function usePolling(refetch: (options?: RefetchOptions) => Promise<void>, ms: number): void {
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refetch({ silent: true });
    }, ms);
    return () => window.clearInterval(id);
  }, [refetch, ms]);
}
