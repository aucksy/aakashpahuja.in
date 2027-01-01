import { useEffect, useState } from 'react';

const QUERY = '(max-width: 900px), (max-height: 520px)';

/** Phones (upright AND on their side) and small tablets: no room for the pinned
 *  desktop stages, so the same content is stacked. */
export function useStacked(): boolean {
  const [stacked, setStacked] = useState(() => window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const on = () => setStacked(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return stacked;
}
