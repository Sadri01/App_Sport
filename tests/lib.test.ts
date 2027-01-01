import { describe, expect, it } from 'vitest';
import { historyOf, lastLoad } from '../src/activities';
import { alternatives, EXERCISES, type Exercise } from '../src/exercises/data';
import { HEAD, LEN, poseAt, solve } from '../src/exercises/rig';
import { barOf, compareScores, scoreOf } from '../src/lib/challenge';
import { PALETTES } from '../src/palettes';
import { ticks } from '../src/pages/Progress';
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

describe('défis', () => {
  const c = { mode: 'total' as const, target: 10, lowest: false, starts_on: '2027-01-01', ends_on: '2027-01-03' };
  const e = (amount: number, day = '2027-01-01') => ({ amount, created_at: new Date(`${day}T12:00:00`).toISOString() });
  it('total, maximum et meilleure performance', () => {
    expect(scoreOf(c, [e(4), e(6)])).toEqual({ value: 10, done: true });
    expect(scoreOf({ ...c, mode: 'most', target: null }, [e(0.1), e(0.2)])).toEqual({ value: 0.3, done: false });
    const best = { ...c, mode: 'best' as const, target: null, lowest: true };
    expect(scoreOf(best, [e(27), e(25)]).value).toBe(25);
    const [a, b, none] = [{ value: 25, done: false }, { value: 30, done: false }, { value: null, done: false }];
    expect([none, b, a].sort((x, y) => compareScores(best, x, y))).toEqual([a, b, none]);
    expect(barOf(best, a, a)).toBe(1);
    expect(barOf(best, b, a)).toBeCloseTo(25 / 30);
  });
  it('tous les jours : compte les jours réussis, pas la quantité', () => {
    const d = { ...c, mode: 'daily' as const };
    expect(scoreOf(d, [e(5), e(5), e(50, '2027-01-02'), e(9, '2027-01-03'), e(99, '2027-01-04')])).toEqual({ value: 2, done: false });
  });
});

describe('palettes : textes lisibles (contraste 4,5 minimum)', () => {
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  it.each(PALETTES.flatMap((p) => [[`${p.id} clair`, p.light], [`${p.id} sombre`, p.dark]] as const))('%s', (_, s) => {
    const pairs = [[s.ink, s.bg], [s.ink, s.card], [s.ink, s.tint], [s.soft, s.bg], [s.soft, s.card], [s.on, s.main], [s.text, s.card], [s.text, s.bg], [s.hotInk, s.hotBg], [s.hotInk, s.card]];
    expect(pairs.filter(([a, b]) => ratio(a, b) < 4.5)).toEqual([]);
  });
});

describe('progression', () => {
  const w = (day: string, items: object[], done = true) => ({ id: day, title: '', day, at_time: null, done_at: done ? day : null, items: items as never });
  const it1 = (weight: number | null, done = true) => ({ ex: 'squat', sets: 3, amount: 10, rest: 60, weight, done });
  it('suit la charge, garde la meilleure du jour, ignore le non fait', () => {
    const list = [w('2027-02-01', [it1(50)]), w('2027-01-01', [it1(40), it1(45)]), w('2027-02-05', [it1(90, false)]), w('2027-02-09', [it1(80)], false)];
    const h = historyOf('squat', list);
    expect(h.by).toBe('weight');
    expect(h.points.map((p) => p.value)).toEqual([45, 50]);
    expect(lastLoad('squat', list)).toBe(50);
  });
  it('suit la quantité sans charge notée', () => {
    const list = [w('2027-01-01', [it1(null)])];
    expect(historyOf('squat', list)).toMatchObject({ by: 'amount', points: [{ value: 10 }] });
    expect(lastLoad('squat', list)).toBeNull();
    expect(lastLoad('pushup', list)).toBeNull();
  });
  it('graduations rondes', () => {
    expect(ticks(40, 62.5)).toEqual([40, 50, 60, 70]);
    expect(ticks(10, 10).length).toBeGreaterThan(1);
  });
});

describe('exercices', () => {
  it('ont tous un identifiant unique et au moins une alternative', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    expect(EXERCISES.filter((e) => alternatives(e).length === 0).map((e) => e.id)).toEqual([]);
  });
  it.each(EXERCISES.map((e) => [e.id, e] as [string, Exercise]))('%s : membres de longueur constante, rien sous le sol ni hors cadre', (_, e) => {
    for (let s = 0; s < e.poses.length * (e.speed ?? 1.3); s += e.speed && e.speed < 0.2 ? 0.02 : 0.1) {
      const k = solve(poseAt(e.poses, e.speed ?? 1.3, s, e.continuous), e.rig);
      for (const l of k.legs) expect(Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1])).toBeCloseTo(LEN.thigh, 1);
      for (const l of k.arms) expect(Math.hypot(l.c[0] - l.b[0], l.c[1] - l.b[1])).toBeCloseTo(LEN.forearm, 1);
      for (const q of [...k.legs, ...k.arms].flatMap((l) => [l.b, l.c])) {
        expect(q[1]).toBeLessThan(150);
        expect(q[0]).toBeGreaterThan(4);
        expect(q[0]).toBeLessThan(196);
      }
      expect(k.head[1] - HEAD).toBeGreaterThan(-12);
    }
  });
});
