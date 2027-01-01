import { useEffect, useRef } from 'react';
import type { Exercise } from './data';
import { HEAD, poseAt, solve, type Limb, type Pt, type Seg } from './rig';

const line = (a: Pt, b: Pt) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;

/** Dessine l'exercice. Les attributs sont mis à jour directement, sans repasser par React à chaque image. */
export function Figure({ ex, play = true, label }: { ex: Exercise; play?: boolean; label?: string }) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current!;
    const q = (n: string) => el.querySelector<SVGElement>(`[data-p="${n}"]`)!;
    const paths = Object.fromEntries(
      ['arm0', 'forearm0', 'thigh0', 'shin0', 'foot0', 'arm1', 'forearm1', 'thigh1', 'shin1', 'foot1', 'torso', 'neck'].map(
        (n) => [n, q(n)],
      ),
    );
    const head = q('head');
    const joints = ['shoulder', 'glute'].map(q);
    const bells = [el.querySelector('[data-p="bell0"]'), el.querySelector('[data-p="bell1"]')];

    const draw = (sec: number) => {
      const s = solve(poseAt(ex.poses, ex.speed ?? 1.2, sec), ex.rig);
      const limb = (names: [string, string], l: Limb) => {
        paths[names[0]].setAttribute('d', line(l.a, l.b));
        paths[names[1]].setAttribute('d', line(l.b, l.c));
      };
      for (const i of [0, 1] as const) {
        limb([`arm${i}`, `forearm${i}`], s.arms[i]);
        limb([`thigh${i}`, `shin${i}`], s.legs[i]);
        paths[`foot${i}`].setAttribute('d', line(s.legs[i].c, s.toes[i]));
        bells[i]?.setAttribute('transform', `translate(${s.arms[i].c[0].toFixed(1)} ${s.arms[i].c[1].toFixed(1)})`);
      }
      paths.torso.setAttribute('d', line(s.shoulder, s.hip));
      paths.neck.setAttribute('d', line(s.shoulder, s.head));
      head.setAttribute('cx', s.head[0].toFixed(1));
      head.setAttribute('cy', s.head[1].toFixed(1));
      [s.shoulder, s.hip].forEach((p, i) => {
        joints[i].setAttribute('cx', p[0].toFixed(1));
        joints[i].setAttribute('cy', p[1].toFixed(1));
      });
    };

    // À l'arrêt, on montre la position travaillée (la deuxième étape).
    const still = (ex.speed ?? 1.2) * 0.85;
    draw(ex.poses.length > 1 ? still : 0);
    if (!play || ex.poses.length === 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      draw(Math.max(0, t - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ex, play]);

  const hot = (s: Seg) => (ex.hot.includes(s) ? ' hot' : '');
  const side = (i: 0 | 1) => (
    <g className={i === 1 && !ex.rig?.front ? 'far' : undefined}>
      <path data-p={`thigh${i}`} className={'limb thigh' + hot('thigh')} />
      <path data-p={`shin${i}`} className={'limb' + hot('shin')} />
      <path data-p={`foot${i}`} className="limb foot" />
    </g>
  );
  const arm = (i: 0 | 1) => (
    <g className={i === 1 && !ex.rig?.front ? 'far' : undefined}>
      <path data-p={`arm${i}`} className={'limb arm' + hot('arm')} />
      <path data-p={`forearm${i}`} className={'limb arm' + hot('forearm')} />
      {ex.hold && (
        <g data-p={`bell${i}`} className="bell">
          <circle r="7" />
          <circle r="2.5" className="hole" />
        </g>
      )}
    </g>
  );
  return (
    <svg ref={svg} className="figure" viewBox="0 -8 200 162" role="img" aria-label={label ?? ex.name[0]}>
      <path d="M8 149.5H192" className="floor" />
      {ex.props?.map((p, i) =>
        p.kind === 'box' ? (
          <rect key={i} x={p.at[0]} y={p.at[1]} width={p.at[2]} height={p.at[3]} rx="4" className="prop" />
        ) : p.kind === 'wall' ? (
          <rect key={i} x={p.x - 10} y="6" width="8" height="142" rx="2" className="prop" />
        ) : null,
      )}
      {arm(1)}
      {side(1)}
      <path data-p="neck" className="limb arm" />
      <path data-p="torso" className={'limb torso' + (ex.rig?.front ? ' wide' : '') + hot('torso')} />
      <circle data-p="glute" r="7.5" className={'joint' + hot('glute')} />
      {side(0)}
      <circle data-p="head" r={HEAD} className="head" />
      <circle data-p="shoulder" r="7" className={'joint' + (ex.rig?.front ? ' none' : '') + hot('shoulder')} />
      {ex.props?.map((p, i) => p.kind === 'bar' && <circle key={i} cx={p.at[0]} cy={p.at[1]} r="6" className="barfix" />)}
      {arm(0)}
    </svg>
  );
}
