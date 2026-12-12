'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/client-api';
import type { CategoryDto } from '@/lib/dto';

/** Fetches categories once, only when `enabled` becomes true. */
export function useCategories(enabled: boolean) {
  const [categories, setCategories] = useState<CategoryDto[] | null>(null);

  useEffect(() => {
    if (!enabled || categories) return;
    let cancelled = false;
    apiFetch<{ categories: CategoryDto[] }>('/api/categories')
      .then((d) => {
        if (!cancelled) setCategories(d.categories);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, categories]);

  return categories;
}
