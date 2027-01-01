import type { Challenge, ChallengeEntry } from '../api/types';
import { addDays, dayKey, daysBetween } from './dates';

type Rules = Pick<Challenge, 'mode' | 'target' | 'lowest' | 'starts_on' | 'ends_on'>;

export interface Score {
  /** Somme, meilleure performance ou nombre de jours réussis ; null si rien n'est encore noté */
  value: number | null;
  /** But atteint (toujours faux s'il n'y a pas de but) */
  done: boolean;
}

/** Total noté chaque jour (jour local). */
export function byDay(entries: Pick<ChallengeEntry, 'amount' | 'created_at'>[]): Map<string, number> {
  const days = new Map<string, number>();
  for (const e of entries) {
    const k = dayKey(new Date(e.created_at));
    days.set(k, (days.get(k) ?? 0) + e.amount);
  }
  return days;
}

export const dayCount = (c: Pick<Challenge, 'starts_on' | 'ends_on'>) => daysBetween(c.starts_on, c.ends_on) + 1;

export function scoreOf(c: Rules, entries: Pick<ChallengeEntry, 'amount' | 'created_at'>[]): Score {
  if (entries.length === 0) return { value: null, done: false };
  const amounts = entries.map((e) => e.amount);
  switch (c.mode) {
    case 'daily': {
      const days = byDay(entries);
      let value = 0;
      for (let d = c.starts_on; d <= c.ends_on; d = addDays(d, 1)) if ((days.get(d) ?? 0) >= (c.target ?? 1)) value++;
      return { value, done: value >= dayCount(c) };
    }
    case 'best':
      return { value: c.lowest ? Math.min(...amounts) : Math.max(...amounts), done: false };
    default: {
      // Arrondi pour éviter 0,1 + 0,2 = 0,30000000000000004
      const value = Math.round(amounts.reduce((a, b) => a + b, 0) * 100) / 100;
      return { value, done: c.mode === 'total' && value >= (c.target ?? Infinity) };
    }
  }
}

/** Ordre du classement : le meilleur d'abord, ceux qui n'ont rien noté à la fin. */
export function compareScores(c: Pick<Challenge, 'mode' | 'lowest'>, a: Score, b: Score): number {
  if (a.value === null || b.value === null) return Number(a.value === null) - Number(b.value === null);
  return c.mode === 'best' && c.lowest ? a.value - b.value : b.value - a.value;
}

/** Longueur de la barre, de 0 à 1 : vers le but s'il y en a un, sinon par rapport au premier. */
export function barOf(c: Rules, s: Score, leader: Score): number {
  if (s.value === null || !leader.value) return 0;
  if (c.mode === 'total') return s.value / (c.target ?? 1);
  if (c.mode === 'daily') return s.value / dayCount(c);
  return c.mode === 'best' && c.lowest ? leader.value / s.value : s.value / leader.value;
}
