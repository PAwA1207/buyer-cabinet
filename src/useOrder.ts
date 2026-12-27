import { useCallback, useEffect, useState } from 'react';
import { fetchOrder } from './api/orderApi';
import type { Order } from './domain/order';

type State =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; order: Order };

export function useOrder() {
  const [state, setState] = useState<State>({ phase: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ phase: 'loading' });
    fetchOrder(controller.signal).then(
      (order) => setState({ phase: 'ready', order }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setState({ phase: 'error', message: error instanceof Error ? error.message : String(error) });
      },
    );
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { state, retry };
}
