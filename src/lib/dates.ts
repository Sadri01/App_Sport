import type { Period } from '../api/types';

/** Date locale au format AAAA-MM-JJ (pas UTC : à 1 h du matin on est déjà demain). */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** Nombre de jours de a vers b (négatif si b est avant a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);
}

/** Un défi commence aujourd'hui et finit à la fin du jour, de la semaine (dimanche) ou du mois. */
export function periodEnd(period: Period, start: string): string {
  if (period === 'day') return start;
  const d = parseDay(start);
  if (period === 'week') return addDays(start, (7 - d.getDay()) % 7);
  return dayKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function formatDay(key: string, lang: string): string {
  return parseDay(key).toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Ordre chronologique ; les séances sans heure passent à la fin de leur journée. */
export function sortWorkouts<T extends { day: string; at_time: string | null }>(list: T[]): T[] {
  return [...list].sort((a, b) => (a.day + (a.at_time ?? '99')).localeCompare(b.day + (b.at_time ?? '99')));
}
