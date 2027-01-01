// Petit squelette 2D : on donne la position du bassin, des mains et des pieds,
// et les coudes et genoux sont calculés. Un pied posé au sol reste donc vraiment immobile.
export type Pt = [number, number];

export interface Pose {
  /** Bassin */
  h: Pt;
  /** Inclinaison du buste en degrés : 0 = debout, 90 = penché vers la droite, -90 = allongé tête à gauche */
  a: number;
  /** Mains (proche, puis éloignée si différente) et chevilles */
  H: Pt;
  H2?: Pt;
  F: Pt;
  F2?: Pt;
  /** Direction des pieds en degrés : 0 = pointe à droite, 90 = pointe en bas */
  t?: number;
  t2?: number;
  /** Inclinaison de la tête par rapport au buste */
  n?: number;
  /** Arrondi du dos : positif = dos rond (crunch), négatif = dos creusé */
  c?: number;
}

/** Muscles mis en couleur */
export type Muscle = 'quad' | 'ham' | 'calf' | 'glute' | 'chest' | 'back' | 'abs' | 'shoulder' | 'biceps' | 'triceps';

export const LEN = { torso: 42, arm: 21, forearm: 21, thigh: 31, shin: 31, neck: 16, foot: 9 };
export const HEAD = 9;
const rad = (d: number) => (d * Math.PI) / 180;

/** Articulation du milieu (coude, genou) et extrémité ramenée à portée si elle est trop loin. */
export function ik(p: Pt, q: Pt, l1: number, l2: number, sign: number): [Pt, Pt] {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const raw = Math.hypot(dx, dy) || 0.001;
  const d = Math.max(Math.abs(l1 - l2) + 0.1, Math.min(l1 + l2 - 0.05, raw));
  const ux = dx / raw;
  const uy = dy / raw;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * sign;
  return [
    [p[0] + ux * along - uy * off, p[1] + uy * along + ux * off],
    [p[0] + ux * d, p[1] + uy * d],
  ];
}

export interface Limb {
  a: Pt;
  b: Pt;
  c: Pt;
}
export interface Skeleton {
  head: Pt;
  neck: Pt;
  shoulder: Pt;
  hip: Pt;
  arms: [Limb, Limb];
  legs: [Limb, Limb];
  toes: [Pt, Pt];
  curve: number;
}

export interface RigOptions {
  front?: boolean;
  /** Sens de pliage des genoux et des coudes (à inverser pour certains mouvements) */
  knee?: number;
  elbow?: number;
}

export function solve(p: Pose, o: RigOptions = {}): Skeleton {
  const s: Pt = [p.h[0] + LEN.torso * Math.sin(rad(p.a)), p.h[1] - LEN.torso * Math.cos(rad(p.a))];
  const na = rad(p.a + (p.n ?? 0));
  const head: Pt = [s[0] + LEN.neck * Math.sin(na), s[1] - LEN.neck * Math.cos(na)];
  const knee = o.knee ?? -1;
  const elbow = o.elbow ?? 1;
  const limb = (from: Pt, to: Pt, l1: number, l2: number, sign: number): Limb => {
    const [b, c] = ik(from, to, l1, l2, sign);
    return { a: from, b, c };
  };
  // De face : les points donnés sont ceux du côté droit de l'image, l'autre côté est le miroir sauf indication.
  const mirror = (q: Pt): Pt => [2 * p.h[0] - q[0], q[1]];
  const sh: [Pt, Pt] = o.front ? [[s[0] + 11, s[1] + 2], [s[0] - 11, s[1] + 2]] : [s, s];
  const hp: [Pt, Pt] = o.front ? [[p.h[0] + 6, p.h[1]], [p.h[0] - 6, p.h[1]]] : [p.h, p.h];
  const H2 = p.H2 ?? (o.front ? mirror(p.H) : p.H);
  const F2 = p.F2 ?? (o.front ? mirror(p.F) : p.F);
  const arms: [Limb, Limb] = [
    limb(sh[0], p.H, LEN.arm, LEN.forearm, elbow),
    limb(sh[1], H2, LEN.arm, LEN.forearm, o.front ? -elbow : elbow),
  ];
  const legs: [Limb, Limb] = [
    limb(hp[0], p.F, LEN.thigh, LEN.shin, knee),
    limb(hp[1], F2, LEN.thigh, LEN.shin, o.front ? -knee : knee),
  ];
  const toe = (q: Pt, deg: number): Pt => [q[0] + LEN.foot * Math.cos(rad(deg)), q[1] + LEN.foot * Math.sin(rad(deg))];
  const t1 = p.t ?? (o.front ? 25 : 0);
  const t2 = p.t2 ?? (o.front ? 180 - t1 : t1);
  return { head, neck: s, shoulder: s, hip: p.h, arms, legs, toes: [toe(legs[0].c, t1), toe(legs[1].c, t2)], curve: p.c ?? 0 };
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixPt = (a: Pt, b: Pt, k: number): Pt => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

export function blend(a: Pose, b: Pose, k: number): Pose {
  return {
    h: mixPt(a.h, b.h, k),
    a: mix(a.a, b.a, k),
    H: mixPt(a.H, b.H, k),
    H2: a.H2 || b.H2 ? mixPt(a.H2 ?? a.H, b.H2 ?? b.H, k) : undefined,
    F: mixPt(a.F, b.F, k),
    F2: a.F2 || b.F2 ? mixPt(a.F2 ?? a.F, b.F2 ?? b.F, k) : undefined,
    t: a.t === undefined && b.t === undefined ? undefined : mix(a.t ?? 0, b.t ?? 0, k),
    t2: a.t2 === undefined && b.t2 === undefined ? undefined : mix(a.t2 ?? a.t ?? 0, b.t2 ?? b.t ?? 0, k),
    n: mix(a.n ?? 0, b.n ?? 0, k),
    c: mix(a.c ?? 0, b.c ?? 0, k),
  };
}

/**
 * Pose à l'instant `sec`. Les étapes s'enchaînent en accélérant puis en ralentissant, avec un court arrêt
 * à chaque bout. Un mouvement continu (course, vélo) garde au contraire une vitesse régulière.
 */
export function poseAt(poses: Pose[], stepSeconds: number, sec: number, continuous = false): Pose {
  if (poses.length === 1) return poses[0];
  const x = (sec / stepSeconds) % poses.length;
  const i = Math.floor(x);
  const a = poses[i];
  const b = poses[(i + 1) % poses.length];
  if (continuous) return blend(a, b, x - i);
  const k = Math.min(1, (x - i) / 0.86);
  return blend(a, b, k * k * k * (10 - 15 * k + 6 * k * k));
}

/** Découpe un mouvement circulaire en `n` poses. */
export const cycle = (n: number, at: (turn: number) => Pose): Pose[] => Array.from({ length: n }, (_, i) => at(i / n));

/** Contour lisse d'un volume : suite de points du centre, chacun avec son rayon. */
export function tube(pts: [x: number, y: number, r: number][]): string {
  const n = pts.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  pts.forEach(([x, y, r], i) => {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(n - 1, i + 1)];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = (-(q[1] - p[1]) / d) * r;
    const ny = ((q[0] - p[0]) / d) * r;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  });
  const f = (v: number) => v.toFixed(1);
  const smooth = (l: Pt[]) =>
    l.slice(1).map((b, i) => {
      const a = l[i];
      const a0 = l[i - 1] ?? a;
      const b1 = l[i + 2] ?? b;
      return `C${f(a[0] + (b[0] - a0[0]) / 6)} ${f(a[1] + (b[1] - a0[1]) / 6)} ${f(b[0] - (b1[0] - a[0]) / 6)} ${f(b[1] - (b1[1] - a[1]) / 6)} ${f(b[0])} ${f(b[1])}`;
    }).join('');
  const back = right.reverse();
  const r0 = pts[0][2];
  const r1 = pts[n - 1][2];
  return `M${f(left[0][0])} ${f(left[0][1])}${smooth(left)}A${f(r1)} ${f(r1)} 0 0 0 ${f(back[0][0])} ${f(back[0][1])}${smooth(back)}A${f(r0)} ${f(r0)} 0 0 0 ${f(left[0][0])} ${f(left[0][1])}Z`;
}
