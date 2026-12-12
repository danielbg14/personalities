'use client';

import { useEffect, useState } from 'react';

/**
 * Ticking wall-clock in ms. Returns 0 until mounted so server/first render stay deterministic
 * (Date.now() is never read during render).
 */
export function useNow(intervalMs = 250, enabled = true): number {
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [intervalMs, enabled]);

  return now;
}
