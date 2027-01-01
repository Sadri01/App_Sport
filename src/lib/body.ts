import type { Measurement } from '../api/types';

/** Séances par semaine qui donnent la note d'activité maximale. */
export const ACTIVE_SESSIONS = 3;

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** 100 dans la zone [lo, hi], puis baisse régulière jusqu'à 0 à `fall` unités de la zone. */
function zone(value: number, lo: number, hi: number, fall: number): number {
  const gap = value < lo ? lo - value : value > hi ? value - hi : 0;
  return clamp(100 - (gap / fall) * 100);
}

export interface BodyResult {
  age: number;
  /** IMC en kg/m² */
  bmi: number;
  /** IMG en %, mesuré si renseigné, sinon estimé */
  fat: number | null;
  fatMeasured: boolean;
  parts: { bmi: number | null; fat: number | null; activity: number };
  score: number;
}

/**
 * Body score sur 100 : 35 % IMC, 35 % IMG, 30 % activité (moyenne de séances par semaine sur 4 semaines).
 * L'IMG est estimé avec la formule de Deurenberg (1991) si la personne ne l'a pas mesuré.
 * Avant 18 ans, les repères adultes d'IMC et d'IMG ne s'appliquent pas : seule l'activité compte.
 */
export function bodyScore(m: Measurement, sessionsLast28Days: number, year = new Date().getFullYear()): BodyResult {
  const age = year - m.birth_year;
  const bmi = m.weight_kg / (m.height_cm / 100) ** 2;
  const male = m.sex === 'm';
  const adult = age >= 18;
  const estimated = 1.2 * bmi + 0.23 * age - 10.8 * (male ? 1 : 0) - 5.4;
  const fat = m.body_fat ?? (adult ? Math.max(3, Math.min(70, estimated)) : null);

  const activity = clamp((sessionsLast28Days / (4 * ACTIVE_SESSIONS)) * 100);
  const bmiPart = adult ? zone(bmi, 18.5, 25, 15) : null;
  const fatPart = adult && fat !== null ? (male ? zone(fat, 8, 20, 20) : zone(fat, 20, 32, 20)) : null;
  const score =
    bmiPart === null || fatPart === null ? activity : 0.35 * bmiPart + 0.35 * fatPart + 0.3 * activity;

  return {
    age,
    bmi,
    fat,
    fatMeasured: m.body_fat != null,
    parts: { bmi: bmiPart, fat: fatPart, activity },
    score: Math.round(score),
  };
}

/** Avancement d'un objectif de 0 à 1, que la valeur doive monter (pompes) ou descendre (temps, poids). */
export function goalProgress(g: { start_value: number; current_value: number; target_value: number }): number {
  const total = g.target_value - g.start_value;
  if (total === 0) return 0;
  return Math.max(0, Math.min(1, (g.current_value - g.start_value) / total));
}
