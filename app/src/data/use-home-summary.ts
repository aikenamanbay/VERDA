// React hook for the Home screen: loading, error and manual refresh.
import { useCallback, useEffect, useState } from 'react';

import { fetchHomeSummary, readErrorMessage, type HomeSummary } from './greenhouse';

type State =
  | { status: 'loading' }
  | { status: 'ready'; data: HomeSummary }
  | { status: 'error'; message: string };

async function loadState(): Promise<State> {
  try {
    return { status: 'ready', data: await fetchHomeSummary() };
  } catch (error) {
    // No old numbers on failure, so they are never shown as fresh Firebase data.
    return { status: 'error', message: readErrorMessage(error) };
  }
}

export function useHomeSummary() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [refreshing, setRefreshing] = useState(false);
  const [version, setVersion] = useState(0);

  // Runs when Home opens and again after every refresh() call.
  useEffect(() => {
    let active = true;
    loadState().then((next) => {
      if (!active) return;
      setState(next);
      setRefreshing(false);
    });
    return () => {
      active = false;
    };
  }, [version]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    setVersion((value) => value + 1);
  }, []);

  return { state, refreshing, refresh };
}
