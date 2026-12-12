'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchMe } from '@/lib/client-api';
import type { PublicUserDto } from '@/lib/dto';

interface State {
  user: PublicUserDto | null;
  loading: boolean;
}

/** Loads the signed-in user (or null) from /api/auth/me. */
export function useCurrentUser() {
  const [state, setState] = useState<State>({ user: null, loading: true });

  const refresh = useCallback(async () => {
    try {
      const user = await fetchMe();
      setState({ user, loading: false });
      return user;
    } catch {
      setState({ user: null, loading: false });
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((user) => {
        if (!cancelled) setState({ user, loading: false });
      })
      .catch(() => {
        if (!cancelled) setState({ user: null, loading: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setUser = useCallback((user: PublicUserDto | null) => setState({ user, loading: false }), []);

  return { user: state.user, loading: state.loading, refresh, setUser };
}
