import type { Custom, Workout } from './api/types';
import { getExercise, unitOf, type Exercise, type Unit } from './exercises/data';
import type { Key } from './i18n';

/** Exercice de la bibliothèque ou activité ajoutée par la personne, vus de la même façon par les écrans. */
export interface Activity {
  id: string;
  name: [string, string];
  unit: Unit;
  amount: number;
  emoji?: string;
  ex?: Exercise;
}

const AMOUNT: Record<Unit, number> = { reps: 10, sec: 30, min: 30, km: 5 };
export const UNIT_KEY: Record<Unit, Key> = { reps: 'reps', sec: 'seconds', min: 'minutes', km: 'km' };
const SUFFIX: Record<Unit, string> = { reps: '', sec: ' s', min: ' min', km: ' km' };

export const fromExercise = (ex: Exercise): Activity => ({ id: ex.id, name: ex.name, unit: unitOf(ex), amount: ex.amount, ex });
export const fromCustom = (c: Custom): Activity => ({ id: c.id, name: [c.name, c.name], unit: c.unit, amount: AMOUNT[c.unit], emoji: c.emoji });

export function findActivity(id: string, customs: Custom[]): Activity | undefined {
  const ex = getExercise(id);
  if (ex) return fromExercise(ex);
  const c = customs.find((x) => x.id === id);
  return c && fromCustom(c);
}

/** Une charge n'a de sens que pour ce qui se compte en répétitions ou en secondes. */
export const canLoad = (a: Activity) => a.unit === 'reps' || a.unit === 'sec';

export const formatAmount = (sets: number, amount: number, unit: Unit, lang: string) =>
  `${sets > 1 || unit === 'reps' ? `${sets} × ` : ''}${amount.toLocaleString(lang)}${SUFFIX[unit]}`;

export interface Point {
  day: string;
  value: number;
  sets: number;
  amount: number;
}
export interface History {
  /** Ce que montre la courbe : la charge si elle a été notée au moins une fois, sinon la quantité */
  by: 'weight' | 'amount';
  points: Point[];
}

/** Meilleure valeur par jour, dans l'ordre du temps, à partir des séances terminées. */
export function historyOf(id: string, workouts: Workout[]): History {
  const all = workouts
    .filter((w) => w.done_at)
    .flatMap((w) => w.items.filter((i) => i.ex === id && i.done).map((i) => ({ day: w.day, ...i })));
  const by = all.some((i) => (i.weight ?? 0) > 0) ? 'weight' : 'amount';
  const days = new Map<string, Point>();
  for (const i of all) {
    const value = by === 'weight' ? i.weight ?? 0 : i.amount;
    if (value <= 0) continue;
    const old = days.get(i.day);
    if (!old || value > old.value) days.set(i.day, { day: i.day, value, sets: i.sets, amount: i.amount });
  }
  return { by, points: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)) };
}

/** Dernière charge notée, proposée d'office la fois suivante. */
export function lastLoad(id: string, workouts: Workout[]): number | null {
  const h = historyOf(id, workouts);
  return h.by === 'weight' ? h.points[h.points.length - 1].value : null;
}
