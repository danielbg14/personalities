/** mm:ss from milliseconds (rounded up so 59.2s still reads 01:00 → 00:59 transitions feel natural). */
export function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function normalizeRoomCode(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
}

/** ABC123 → "ABC 123" */
export function formatRoomCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

export function initials(name: string): string {
  const clean = name.trim();
  if (!clean) return '?';
  return Array.from(clean).slice(0, 2).join('').toUpperCase();
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('bg-BG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatTimeOfDay(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('bg-BG', { hour: '2-digit', minute: '2-digit' }).format(d);
}

export function winRate(wins: number, gamesPlayed: number): string {
  if (gamesPlayed <= 0) return '—';
  return `${Math.round((wins / gamesPlayed) * 100)}%`;
}

export const WORD_MODE_LABELS = {
  RANDOM: 'Случайна личност',
  CATEGORY: 'От категория',
  CUSTOM: 'Своя личност',
} as const;

export const WORD_MODE_HINTS = {
  RANDOM: 'Системата избира личност за всеки играч.',
  CATEGORY: 'Личностите идват от избрана категория.',
  CUSTOM: 'Всеки въвежда личност (име), която опонентът трябва да отгатне.',
} as const;

export const PLAY_MODE_LABELS = {
  ALTERNATING: 'Редуване',
  FIXED_ASKER: 'Един пита',
} as const;

export const PLAY_MODE_HINTS = {
  ALTERNATING: 'Въпрос → отговор → смяна на ролите.',
  FIXED_ASKER: 'Единият пита, докато познае; после другият пита за своята личност.',
} as const;

export const RESULT_LABELS = { WIN: 'Победа', LOSS: 'Загуба', DRAW: 'Равенство' } as const;
