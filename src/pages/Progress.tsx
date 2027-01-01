import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { findActivity, formatAmount, historyOf, type Activity, type History } from '../activities';
import { useApp } from '../app';
import { Figure } from '../exercises/Figure';
import { addDays, dayKey, daysBetween, formatDay, parseDay } from '../lib/dates';
import { Segments } from '../ui';

export function Thumb({ a, play = false }: { a: Activity; play?: boolean }) {
  return a.ex ? <Figure ex={a.ex} play={play} label="" /> : <span className="symbol" aria-hidden="true">{a.emoji}</span>;
}

function useFormat(a: Activity, by: History['by']) {
  const { lang } = useApp();
  return (n: number, sign = false) =>
    n.toLocaleString(lang, { maximumFractionDigits: 1, signDisplay: sign ? 'exceptZero' : 'auto' }) +
    (by === 'weight' ? ' kg' : { reps: ' rép.', sec: ' s', min: ' min', km: ' km' }[a.unit].replace('rép.', lang === 'fr' ? 'rép.' : 'reps'));
}

/** Liste des exercices déjà faits, du plus récent au plus ancien, avec leur évolution. */
export function ProgressList({ onOpen }: { onOpen(a: Activity): void }) {
  const { snap, t } = useApp();
  const rows = useMemo(() => {
    const ids = new Set(snap.workouts.filter((w) => w.done_at).flatMap((w) => w.items.filter((i) => i.done).map((i) => i.ex)));
    return [...ids]
      .map((id) => ({ a: findActivity(id, snap.customs), h: historyOf(id, snap.workouts) }))
      .filter((r): r is { a: Activity; h: History } => !!r.a && r.h.points.length > 0)
      .sort((x, y) => y.h.points.at(-1)!.day.localeCompare(x.h.points.at(-1)!.day) || y.h.points.length - x.h.points.length);
  }, [snap]);
  if (rows.length === 0) return <p className="empty">{t('progressEmpty')}</p>;
  return <div className="list">{rows.map((r) => <Row key={r.a.id} {...r} onOpen={onOpen} />)}</div>;
}

function Row({ a, h, onOpen }: { a: Activity; h: History; onOpen(a: Activity): void }) {
  const { tx } = useApp();
  const fmt = useFormat(a, h.by);
  const first = h.points[0].value;
  const last = h.points[h.points.length - 1].value;
  return (
    <button className="card prog" onClick={() => onOpen(a)}>
      <span className="fig"><Thumb a={a} /></span>
      <strong>{tx(a.name)}</strong>
      <span className="val"><b>{fmt(last)}</b>{h.points.length > 1 && <small>{fmt(last - first, true)}</small>}</span>
    </button>
  );
}

const RANGES = { m3: 91, y1: 365, all: Infinity };

export function ProgressDetail({ a }: { a: Activity }) {
  const { snap, t, lang } = useApp();
  const [range, setRange] = useState<keyof typeof RANGES>('all');
  const h = useMemo(() => historyOf(a.id, snap.workouts), [a.id, snap.workouts]);
  const fmt = useFormat(a, h.by);
  if (h.points.length === 0) return null;
  const from = range === 'all' ? '' : addDays(dayKey(), -RANGES[range]);
  const pts = h.points.filter((p) => p.day >= from);
  const last = pts[pts.length - 1];
  return (
    <section className="progress">
      <h3>{t('progress')}</h3>
      <Segments label={t('progress')} value={range} onChange={setRange} options={[['m3', t('m3')], ['y1', t('y1')], ['all', t('everywhere')]]} />
      {last && (
        <dl className="facts">
          <div><dt>{t('latest')}</dt><dd>{fmt(last.value)}</dd></div>
          <div><dt>{t('best')}</dt><dd>{fmt(Math.max(...pts.map((p) => p.value)))}</dd></div>
          {pts.length > 1 && <div><dt>{t('evolution')}</dt><dd>{fmt(last.value - pts[0].value, true)}</dd></div>}
        </dl>
      )}
      {pts.length > 1 ? <Chart pts={pts} fmt={fmt} note={(p) => formatAmount(p.sets, p.amount, a.unit, lang)} /> : <p className="hint">{t('onePoint')}</p>}
      {pts.length > 0 && (
        <details>
          <summary>{t('allValues')}</summary>
          <table>
            <tbody>
              {[...pts].reverse().map((p) => (
                <tr key={p.day}><th scope="row">{formatDay(p.day, lang)} {p.day.slice(0, 4)}</th><td>{fmt(p.value)}</td>{h.by === 'weight' && <td>{formatAmount(p.sets, p.amount, a.unit, lang)}</td>}</tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}

/** Graduations rondes qui encadrent les valeurs. */
export function ticks(lo: number, hi: number): number[] {
  const span = Math.max(hi - lo, Math.abs(hi) * 0.1, 1);
  const raw = span / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const start = Math.floor(lo / step);
  const end = Math.max(Math.ceil(hi / step), start + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => Number(((start + i) * step).toFixed(6)));
}

/** Courbe dans le temps. `note` complète la valeur affichée au toucher. */
export function Chart<P extends { day: string; value: number }>({ pts, fmt, note }: { pts: P[]; fmt(n: number): string; note?(p: P): string }) {
  const { lang, t } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setAt(null), [pts.length]);

  const H = 190;
  const pad = { l: 34, r: 14, t: 14, b: 24 };
  const values = pts.map((p) => p.value);
  const ys = ticks(Math.min(...values), Math.max(...values));
  const first = pts[0].day;
  const span = Math.max(1, daysBetween(first, pts[pts.length - 1].day));
  const x = (p: P) => pad.l + (daysBetween(first, p.day) / span) * (w - pad.l - pad.r);
  const y = (v: number) => H - pad.b - ((v - ys[0]) / (ys[ys.length - 1] - ys[0])) * (H - pad.t - pad.b);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
  const last = pts.length - 1;
  const cur = at === null ? null : pts[Math.min(at, last)];
  const shown = cur ?? pts[last];
  const pick = (e: PointerEvent) => {
    const px = e.clientX - box.current!.getBoundingClientRect().left;
    setAt(pts.reduce((best, p, i) => (Math.abs(x(p) - px) < Math.abs(x(pts[best]) - px) ? i : best), 0));
  };
  const date = (k: string) => parseDay(k).toLocaleDateString(lang, span > 330 ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' });
  return (
    <div className="chart" ref={box} onPointerDown={pick} onPointerMove={pick} onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
      tabIndex={0} role="group" aria-label={`${t('progress')} : ${fmt(pts[0].value)} → ${fmt(pts[last].value)}`}
      onKeyDown={(e) => {
        const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (d) (e.preventDefault(), setAt((i) => Math.max(0, Math.min(last, (i ?? last) + d))));
      }}>
      <svg width={w} height={H} aria-hidden="true">
        {ys.map((v) => (
          <g key={v}><path d={`M${pad.l} ${y(v)}H${w - pad.r}`} className="gridline" /><text x={pad.l - 7} y={y(v) + 4} textAnchor="end">{v.toLocaleString(lang)}</text></g>
        ))}
        <text x={pad.l} y={H - 5}>{date(first)}</text>
        <text x={w - pad.r} y={H - 5} textAnchor="end">{date(pts[last].day)}</text>
        {cur && <path d={`M${x(cur)} ${pad.t}V${H - pad.b}`} className="cross" />}
        <path d={path} className="series" />
        <circle cx={x(shown)} cy={y(shown.value)} r="5.5" className="dot" />
      </svg>
      <p className="tip" aria-live="polite" style={cur ? { left: Math.max(70, Math.min(w - 70, x(cur))) } : { left: w - 70, top: Math.max(0, y(shown.value) - 34) }}>
        <b>{fmt(shown.value)}</b>{cur && <span>{date(cur.day)}{note && ` · ${note(cur)}`}</span>}
      </p>
    </div>
  );
}
