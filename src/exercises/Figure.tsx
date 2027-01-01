import { useEffect, useRef, useState } from 'react';
import type { Anchor, Exercise, Prop } from './data';
import { poseAt, solve, tube, type Limb, type Muscle, type Pt, type Skeleton } from './rig';

type P3 = [x: number, y: number, r: number];
const f1 = (n: number) => n.toFixed(1);
const lerp = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const unit = (a: Pt, b: Pt): Pt => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};
/** Volume le long d'un os : couples [position de 0 à 1, rayon, décalage vers l'avant du corps] */
const along = (a: Pt, b: Pt, list: [number, number, number?][]): string => {
  const u = unit(a, b);
  return tube(list.map(([k, r, off = 0]): P3 => {
    const p = lerp(a, b, k);
    return [p[0] + u[1] * off, p[1] - u[0] * off, r];
  }));
};

const SIDES = [0, 1] as const;

/** Calcule tous les contours du personnage pour une position donnée. */
function outline(s: Skeleton, front: boolean, breath: number): Record<string, string> {
  const d: Record<string, string> = {};
  const up = unit(s.hip, s.shoulder);
  const fwd: Pt = [-up[1], up[0]];
  const at = (k: number, off = 0): Pt => {
    const p = lerp(s.hip, s.shoulder, k);
    const o = off - s.curve * 4 * k * (1 - k);
    return [p[0] + fwd[0] * o, p[1] + fwd[1] * o];
  };
  const body = (list: [number, number, number?][]) => tube(list.map(([k, r, off]): P3 => [...at(k, off), r]));

  if (front) {
    d.pelvis = body([[-0.1, 8], [0.08, 10.5], [0.24, 9.8]]);
    d.torso = body([[0.1, 9.6], [0.38, 9.6], [0.72, 12.8 + breath], [0.94, 12.5], [1.04, 7]]);
    d.chest = [-1, 1].map((x) => tube([[...at(0.84, x * 2.6), 3.4], [...at(0.79, x * 8), 3.2]] as P3[])).join('');
    d.abs = body([[0.26, 3.6], [0.44, 4.4], [0.6, 4]]);
    d.back = [-1, 1].map((x) => tube([[...at(0.45, x * 6.5), 2], [...at(0.75, x * 9.5), 3]] as P3[])).join('');
    d.glute = '';
  } else {
    d.pelvis = body([[-0.06, 7.6, -0.6], [0.1, 8.4, -0.6], [0.24, 7.6]]);
    d.torso = body([[0.1, 7.6], [0.36, 7.2 + breath * 0.5, 0.2], [0.7, 8.8 + breath, 0.8], [0.92, 7.6], [1.03, 4.6]]);
    d.chest = body([[0.6, 2.6, 5.2], [0.74, 4, 5], [0.88, 2.8, 4]]);
    d.abs = body([[0.2, 2.6, 4.2], [0.38, 3.2, 3.8], [0.54, 2.6, 4.6]]);
    d.back = body([[0.34, 2.2, -4], [0.62, 3.8, -4.4], [0.88, 2.8, -3.6]]);
    d.glute = body([[-0.1, 3.4, -4], [0.03, 5, -3.6], [0.15, 3, -4]]);
  }

  const neckUp = unit(s.shoulder, s.head);
  d.neck = tube([[...s.shoulder, 3.6], [...lerp(s.shoulder, s.head, 0.7), 3.4]]);
  const face: Pt = front ? [0, 0] : [-neckUp[1], neckUp[0]];
  const h = s.head;
  const skull = (r: number, fw: number, upw: number): P3 => [h[0] + face[0] * fw + neckUp[0] * upw, h[1] + face[1] * fw + neckUp[1] * upw, r];
  d.head = tube([skull(5.2, 1.2, -4.6), skull(7.6, 0.4, 0.5), skull(6.6, 0, 3.6)]);
  d.hair = front ? tube([[h[0] - 6.4, h[1] - 2.6, 2.2], [h[0] - 3.6, h[1] - 7, 3.2], [h[0] + 3.6, h[1] - 7, 3.2], [h[0] + 6.4, h[1] - 2.6, 2.2]]) : tube([skull(2.6, -6, -2.4), skull(4.2, -4.6, 3), skull(4, -0.6, 6.8), skull(1.8, 5, 6.4)]);
  d.nose = front ? '' : tube([skull(1.3, 7, 0), skull(1.5, 8.2, -1.6)]);

  for (const i of SIDES) {
    const leg: Limb = s.legs[i];
    const arm: Limb = s.arms[i];
    // De face, l'« avant » du membre pointe vers l'extérieur : on centre les muscles.
    const q = front ? 0 : 1;
    d[`upleg${i}`] = along(leg.a, leg.b, [[0, 7.4], [0.35, 7.2, 0.5 * q], [0.75, 5.4], [1, 4.8]]);
    d[`loleg${i}`] = along(leg.b, leg.c, [[0, 4.8], [0.3, 5, -1 * q], [0.7, 3.5], [1, 3]]);
    d[`short${i}`] = along(leg.a, leg.b, [[-0.04, 8.2], [0.3, 8.1, 0.3 * q], [0.62, 7.2]]);
    d[`quad${i}`] = along(leg.a, leg.b, [[0.16, 2.4, 3 * q], [0.48, 3.9, 2.6 * q], [0.86, 2.2, 1.8 * q]]);
    d[`ham${i}`] = along(leg.a, leg.b, [[0.18, 2.4, -3.2 * q], [0.48, 3.4, -2.8 * q], [0.86, 1.8, -2 * q]]);
    d[`calf${i}`] = along(leg.b, leg.c, [[0.1, 1.8, -1.6 * q], [0.32, 3.2, -2.2 * q], [0.64, 1.5, -1.4 * q]]);
    const toe = unit(leg.c, s.toes[i]);
    const down: Pt = front && i === 1 ? [toe[1], -toe[0]] : [-toe[1], toe[0]];
    const shoe = (x: number, y: number, r: number): P3 => [leg.c[0] + toe[0] * x + down[0] * y, leg.c[1] + toe[1] * x + down[1] * y, r];
    d[`shoe${i}`] = tube([shoe(-2.6, 0.2, 3.7), shoe(2.4, 0, 3.8), shoe(9.4, 1.4, 2.5)]);
    d[`sole${i}`] = tube([shoe(-4, 3.6, 0.9), shoe(10, 3.6, 0.9)]);
    d[`uparm${i}`] = along(arm.a, arm.b, [[0, 4.9], [0.4, 4.7], [1, 3.6]]);
    d[`loarm${i}`] = along(arm.b, arm.c, [[0, 3.6], [0.3, 3.8], [0.82, 2.5], [1, 3.1], [1.1, 2.7]]);
    d[`sleeve${i}`] = along(arm.a, arm.b, [[-0.06, 5.6], [0.25, 5.8], [0.52, 5.3]]);
    d[`biceps${i}`] = along(arm.a, arm.b, [[0.24, 1.8, 1.7 * q], [0.55, 2.8, 1.5 * q], [0.9, 1.5, 1 * q]]);
    d[`triceps${i}`] = along(arm.a, arm.b, [[0.2, 1.8, -1.9 * q], [0.5, 2.7, -1.7 * q], [0.9, 1.4, -1.2 * q]]);
    d[`shoulder${i}`] = along(arm.a, arm.b, [[-0.08, 3.6], [0.18, 4.5], [0.44, 2.2]]);
  }
  return d;
}

function anchor(a: Anchor, s: Skeleton): Pt {
  if (a.length === 2) return a;
  const p = { hand: s.arms[0].c, hand2: s.arms[1].c, foot: s.legs[0].c, foot2: s.legs[1].c, knee: s.legs[0].b, hip: s.hip, shoulder: s.shoulder }[a[0]];
  return [p[0] + a[1], p[1] + a[2]];
}

/**
 * Dessine l'exercice. Les attributs sont mis à jour directement, sans repasser par React à chaque image,
 * et seulement tant que le dessin est visible à l'écran.
 */
export function Figure({ ex, play = true, label }: { ex: Exercise; play?: boolean; label?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const [visible, setVisible] = useState(false);
  const front = !!ex.rig?.front;

  useEffect(() => {
    if (!play) return;
    const o = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    o.observe(svg.current!);
    return () => o.disconnect();
  }, [play]);

  useEffect(() => {
    const el = svg.current!;
    const parts = new Map([...el.querySelectorAll<SVGElement>('[data-p]')].map((n) => [n.dataset.p!, n]));
    const muscles = el.querySelectorAll<SVGElement>('.hot');
    const step = ex.speed ?? 1.3;
    const rest = solve(ex.poses[0], ex.rig);

    const draw = (sec: number) => {
      const s = solve(poseAt(ex.poses, step, sec, ex.continuous), ex.rig);
      for (const [k, v] of Object.entries(outline(s, front, Math.sin(sec * 2) * 0.35))) parts.get(k)?.setAttribute('d', v);
      for (const i of SIDES) {
        const c = s.arms[i].c;
        parts.get(`load${i}`)?.setAttribute('transform', `translate(${f1(c[0])} ${f1(c[1])})`);
      }
      const eye = parts.get('eye');
      if (eye) {
        const u = unit(s.shoulder, s.head);
        eye.setAttribute('cx', f1(s.head[0] - u[1] * 4.6 + u[0] * 0.8));
        eye.setAttribute('cy', f1(s.head[1] + u[0] * 4.6 + u[1] * 0.8));
      }
      // Ombre au sol : suit le corps et pâlit quand il s'élève.
      const low = Math.max(s.legs[0].c[1], s.legs[1].c[1], s.hip[1]);
      const xs = [s.legs[0].c[0], s.legs[1].c[0], s.hip[0], s.hip[1] > 100 ? s.shoulder[0] : s.hip[0]];
      const shade = parts.get('shade')!;
      shade.setAttribute('cx', f1((Math.min(...xs) + Math.max(...xs)) / 2));
      shade.setAttribute('rx', f1((Math.max(...xs) - Math.min(...xs)) / 2 + 17));
      shade.style.opacity = f1(Math.max(0.25, 1 - Math.max(0, 138 - low) / 24));

      ex.props?.forEach((p, i) => {
        const n = parts.get(`prop${i}`);
        if (!n) return;
        if (p.kind === 'line') {
          const a = anchor(p.from, s);
          const b = anchor(p.to, s);
          n.setAttribute('d', `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`);
        } else if (p.kind === 'disc') {
          const a = anchor(p.at, s);
          n.setAttribute('transform', `translate(${f1(a[0])} ${f1(a[1])})`);
        } else if (p.kind === 'stack') {
          const len = (k: Skeleton) => {
            const q = anchor([p.joint, 0, 0], k);
            return Math.hypot(q[0] - p.pulley[0], q[1] - p.pulley[1]);
          };
          n.setAttribute('transform', `translate(0 ${f1(-Math.max(0, len(s) - len(rest)))})`);
        }
      });
      // Le muscle s'allume pendant l'effort.
      const glow = ex.continuous || ex.poses.length === 1 ? 0.92 + 0.08 * Math.sin(sec * 3) : 0.88 - 0.12 * Math.cos((sec / step) * Math.PI);
      muscles.forEach((m) => (m.style.opacity = glow.toFixed(2)));
    };

    draw(ex.poses.length > 1 && !ex.continuous ? step * 0.9 : 0);
    if (!play || !visible || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      draw(Math.max(0, t - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ex, play, visible, front]);

  const hot = (m: Muscle, key: string = m) => ex.hot.includes(m) && <path data-p={key} className="hot" />;
  const leg = (i: 0 | 1) => (
    <g className={i === 1 && !front ? 'far' : undefined}>
      <path data-p={`loleg${i}`} className="skin" />
      <path data-p={`upleg${i}`} className="skin" />
      {hot('calf', `calf${i}`)}
      <path data-p={`short${i}`} className="short" />
      {hot('quad', `quad${i}`)}
      {hot('ham', `ham${i}`)}
      <path data-p={`shoe${i}`} className="shoe" />
      <path data-p={`sole${i}`} className="sole" />
    </g>
  );
  const arm = (i: 0 | 1) => (
    <g className={i === 1 && !front ? 'far' : undefined}>
      <path data-p={`uparm${i}`} className="skin" />
      <path data-p={`sleeve${i}`} className="top" />
      {hot('triceps', `triceps${i}`)}
      {hot('biceps', `biceps${i}`)}
      {hot('shoulder', `shoulder${i}`)}
      <path data-p={`loarm${i}`} className="skin" />
    </g>
  );
  const load = (i: 0 | 1) =>
    ex.hold && (
      <g data-p={`load${i}`} className={'load' + (i === 1 && !front ? ' far' : '')}>
        {ex.hold === 'barbell' ? (
          <><circle r="15" /><circle r="11" className="rim" /><circle r="3" className="hole" /></>
        ) : front ? (
          <><path d="M-7 0H7" className="grip" /><rect x="-11" y="-5" width="5" height="10" rx="1.5" /><rect x="6" y="-5" width="5" height="10" rx="1.5" /></>
        ) : (
          <><path d="M-3.2-7H3.2L7-3.2V3.2L3.2 7H-3.2L-7 3.2V-3.2Z" /><circle r="2.6" className="hole" /></>
        )}
      </g>
    );
  const prop = (p: Prop, i: number) => {
    const key = `prop${i}`;
    switch (p.kind) {
      case 'box':
        return <rect key={i} x={p.at[0]} y={p.at[1]} width={p.at[2]} height={p.at[3]} rx="4" className={p.pad ? 'padbox' : 'prop'} />;
      case 'wall':
        return <rect key={i} x={p.x - 10} y="6" width="8" height="142" rx="2" className="prop" />;
      case 'bar':
        return <circle key={i} cx={p.at[0]} cy={p.at[1]} r="4.5" className="barfix" />;
      case 'line':
        return <path key={i} data-p={key} className={`m-${p.look}`} />;
      case 'disc':
        return <g key={i} data-p={key} className={`d-${p.look}`}><circle r={p.r} />{p.look === 'plate' && <circle r={p.r * 0.72} className="rim" />}</g>;
      case 'stack':
        return (
          <g key={i}>
            {[0, 1, 2].map((k) => <rect key={k} x={p.x - 8} y={127 + k * 7} width="16" height="6" rx="1" className="weights" />)}
            <g data-p={key}>{[0, 1, 2].map((k) => <rect key={k} x={p.x - 8} y={106 + k * 7} width="16" height="6" rx="1" className="weights lift" />)}</g>
          </g>
        );
    }
  };
  const props = (inFront: boolean) => ex.props?.map((p, i) => !!p.front === inFront && prop(p, i));

  return (
    <svg ref={svg} className="figure" viewBox="0 -12 200 166" role="img" aria-label={label ?? ex.name[0]}>
      <path d="M8 149.5H192" className="floor" />
      <ellipse data-p="shade" cy="149.5" ry="3" className="shade" />
      {props(false)}
      {ex.hold !== 'barbell' && load(1)}
      {arm(1)}
      {leg(1)}
      <path data-p="neck" className="skin" />
      <path data-p="head" className="skin" />
      <path data-p="nose" className="skin" />
      <path data-p="hair" className="hair" />
      {!front && <circle data-p="eye" r="0.9" className="eye" />}
      {!front && leg(0)}
      <path data-p="pelvis" className="short" />
      {hot('glute')}
      <path data-p="torso" className="top" />
      {hot('back')}
      {hot('chest')}
      {hot('abs')}
      {front && leg(0)}
      {ex.hold === 'barbell' && load(0)}
      {arm(0)}
      {ex.hold !== 'barbell' && load(0)}
      {props(true)}
    </svg>
  );
}
