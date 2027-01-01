import { describe, expect, it } from 'vitest';
import { alternatives, EXERCISES, type Exercise } from '../src/exercises/data';
import { HEAD, LEN, poseAt, solve } from '../src/exercises/rig';
import { bodyScore, goalProgress } from '../src/lib/body';
import { addDays, daysBetween, periodEnd } from '../src/lib/dates';
import { buildPhases, formatSecs, phaseAt } from '../src/lib/timer';

describe('body score', () => {
  const m = { height_cm: 180, weight_kg: 75, birth_year: 1997, sex: 'm' as const, body_fat: null };
  it('calcule IMC et IMG estimé (Deurenberg)', () => {
    const r = bodyScore(m, 12, 2027);
    expect(r.bmi).toBeCloseTo(23.15, 2);
    expect(r.fat).toBeCloseTo(1.2 * 23.148 + 0.23 * 30 - 10.8 - 5.4, 1);
    expect(r.score).toBe(100);
  });
  it('utilise l’IMG mesuré et baisse hors des zones, aussi en cas de maigreur', () => {
    expect(bodyScore({ ...m, body_fat: 30 }, 12, 2027).parts.fat).toBe(50);
    expect(bodyScore({ ...m, weight_kg: 50 }, 12, 2027).score).toBeLessThan(100);
  });
  it('ne juge pas le corps avant 18 ans', () => {
    const r = bodyScore({ ...m, birth_year: 2012, weight_kg: 120 }, 6, 2027);
    expect(r.parts).toEqual({ bmi: null, fat: null, activity: 50 });
    expect(r.score).toBe(50);
  });
});

it('avancement d’un objectif qui monte ou qui descend', () => {
  expect(goalProgress({ start_value: 10, current_value: 25, target_value: 40 })).toBe(0.5);
  expect(goalProgress({ start_value: 80, current_value: 77.5, target_value: 75 })).toBe(0.5);
  expect(goalProgress({ start_value: 80, current_value: 85, target_value: 75 })).toBe(0);
});

describe('dates', () => {
  it('fin de période', () => {
    expect(periodEnd('day', '2027-01-01')).toBe('2027-01-01');
    expect(periodEnd('week', '2027-01-01')).toBe('2027-01-03'); // vendredi → dimanche
    expect(periodEnd('week', '2027-01-03')).toBe('2027-01-03');
    expect(periodEnd('month', '2028-02-10')).toBe('2028-02-29');
  });
  it('traverse un changement d’heure', () => {
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  });
});

describe('minuteur', () => {
  const p = buildPhases({ sets: 3, work: 45, rest: 30 });
  it('enchaîne préparation, effort et repos, sans repos final', () => {
    expect(p.map((x) => x.kind)).toEqual(['prep', 'work', 'rest', 'work', 'rest', 'work']);
    expect(p.at(-1)!.start + p.at(-1)!.secs).toBe(5 + 3 * 45 + 2 * 30);
    expect(buildPhases({ sets: 2, work: 10, rest: 0 }).map((x) => x.kind)).toEqual(['prep', 'work', 'work']);
  });
  it('retrouve la bonne étape après une longue pause du téléphone', () => {
    expect(phaseAt(p, 0)).toEqual({ index: 0, remaining: 5 });
    expect(phaseAt(p, 85)).toEqual({ index: 3, remaining: 40 });
    expect(phaseAt(p, 200)).toBeNull();
    expect(formatSecs(75)).toBe('1:15');
  });
});

describe('exercices', () => {
  it('ont tous un identifiant unique et au moins une alternative', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    expect(EXERCISES.filter((e) => alternatives(e).length === 0).map((e) => e.id)).toEqual([]);
  });
  it.each(EXERCISES.map((e) => [e.id, e] as [string, Exercise]))('%s : membres de longueur constante, rien sous le sol ni hors cadre', (_, e) => {
    for (let s = 0; s < e.poses.length * (e.speed ?? 1.2); s += 0.1) {
      const k = solve(poseAt(e.poses, e.speed ?? 1.2, s), e.rig);
      for (const l of k.legs) expect(Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1])).toBeCloseTo(LEN.thigh, 1);
      for (const l of k.arms) expect(Math.hypot(l.c[0] - l.b[0], l.c[1] - l.b[1])).toBeCloseTo(LEN.forearm, 1);
      for (const q of [...k.legs, ...k.arms].flatMap((l) => [l.b, l.c])) {
        expect(q[1]).toBeLessThan(150);
        expect(q[0]).toBeGreaterThan(4);
        expect(q[0]).toBeLessThan(196);
      }
      expect(k.head[1] - HEAD).toBeGreaterThan(-8);
    }
  });
});
