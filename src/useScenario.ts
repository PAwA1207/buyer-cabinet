import { useCallback, useEffect, useState } from 'react';
import { isScenarioId } from './domain/scenarios';
import type { ProcessingStatus } from './domain/status';

const PARAM = 'state';

function readFromUrl(): ProcessingStatus | null {
  const value = new URLSearchParams(window.location.search).get(PARAM);
  return isScenarioId(value) ? value : null;
}

/** Выбранное состояние живёт в адресе: на любое можно дать прямую ссылку, работает «Назад». */
export function useScenario(initial: ProcessingStatus) {
  const [selected, setSelected] = useState(readFromUrl);

  useEffect(() => {
    const sync = () => setSelected(readFromUrl());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const select = useCallback((id: ProcessingStatus) => {
    const url = new URL(window.location.href);
    url.searchParams.set(PARAM, id);
    window.history.pushState(null, '', url);
    setSelected(id);
  }, []);

  return [selected ?? initial, select] as const;
}
