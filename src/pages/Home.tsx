import { useState } from 'react';
import type { Goal, GoalKind, Measurement, Profile } from '../api/types';
import { useApp } from '../app';
import type { Key } from '../i18n';
import { bodyScore, goalProgress } from '../lib/body';
import { dayKey, daysBetween, formatDay } from '../lib/dates';
import { sessionsLast28 } from '../Root';
import { Bar, ConfirmButton, Field, Icon, num, NumInput, numText, Segments, Sheet, Switch } from '../ui';
import { Chart } from './Progress';

type Open = { kind: 'body' | 'new' } | { kind: 'edit' | 'log'; id: string };

export function Home() {
  const { snap, t, lang, go } = useApp();
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const today = dayKey();
  const mine = snap.goals.filter((g) => g.user_id === snap.me.id);
  const current = open && 'id' in open ? mine.find((g) => g.id === open.id) : undefined;
  const next = snap.workouts.filter((w) => !w.done_at && w.day >= today).slice(0, 3);
  const fans = snap.cheers.filter((c) => c.to_user === snap.me.id && c.day === today)
    .map((c) => snap.profiles.find((p) => p.id === c.from_user)?.name).filter(Boolean);

  return (
    <>
      <h1 className="hello"><span aria-hidden="true">{snap.me.emoji}</span> {t('hello')} {snap.me.name}</h1>
      {fans.length > 0 && <p className="fans">👏 {t('cheersGot')} {fans.join(', ')}</p>}

      <section>
        <header className="row">
          <h2>{t('myGoals')}</h2>
          {mine.length > 0 && <button className="btn small" onClick={() => setOpen({ kind: 'new' })}><Icon name="plus" />{t('add')}</button>}
        </header>
        {mine.length === 0 && (
          <div className="card">
            <p>{t('noGoals')}</p>
            <button className="btn primary" onClick={() => setOpen({ kind: 'new' })}><Icon name="plus" />{t('newGoal')}</button>
          </div>
        )}
        <div className="list">
          {mine.map((g) => (
            <article key={g.id} className="card goal">
              <GoalLine goal={g} />
              <div className="acts">
                <button className="btn primary" onClick={() => setOpen({ kind: 'log', id: g.id })}>{t('logProgress')}</button>
                <button className="btn" onClick={() => setOpen({ kind: 'edit', id: g.id })} aria-label={`${t('edit')} : ${g.title}`}>{t('edit')}</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Body onEdit={() => setOpen({ kind: 'body' })} />
      <Friends />

      <section>
        <h2>{t('upcoming')}</h2>
        {next.length === 0 && <p className="empty">{t('noUpcoming')}</p>}
        <div className="list">
          {next.map((w) => (
            <button key={w.id} className="card session" onClick={() => go('training')}>
              <time dateTime={w.day}>{w.day === today ? t('today') : formatDay(w.day, lang)}{w.at_time && ` · ${w.at_time}`}</time>
              <strong>{w.title}</strong>
              <small>{w.items.length} {t('exercises').toLowerCase()}</small>
            </button>
          ))}
        </div>
        {next.length === 0 && <button className="btn" onClick={() => go('training')}>{t('plan')}</button>}
      </section>

      {open?.kind === 'body' && <BodySheet onClose={close} />}
      {open?.kind === 'new' && <GoalSheet goal={null} onClose={close} />}
      {open?.kind === 'edit' && current && <GoalSheet goal={current} onClose={close} />}
      {open?.kind === 'log' && current && <LogSheet goal={current} onClose={close} />}
    </>
  );
}

function Body({ onEdit }: { onEdit(): void }) {
  const { snap, t, lang } = useApp();
  const m = snap.measurement;
  if (!m)
    return (
      <section className="card body">
        <h2>{t('bodyScore')}</h2>
        <p>{t('bodyEmpty')}</p>
        <button className="btn primary" onClick={onEdit}>{t('bodyAdd')}</button>
        <small><Icon name="lock" /> {t('bodyPrivate')}</small>
      </section>
    );
  const r = bodyScore(m, sessionsLast28(snap));
  const f = (n: number, d = 1) => n.toLocaleString(lang, { maximumFractionDigits: d });
  const parts: [string, string, number | null][] = [
    [t('bmi'), f(r.bmi), r.parts.bmi],
    [`${t('fat')} (${t(r.fatMeasured ? 'measured' : 'estimated')})`, r.fat === null ? '–' : `${f(r.fat)} %`, r.parts.fat],
    [t('activity'), `${f(sessionsLast28(snap) / 4)} ${t('perWeekShort')}`, r.parts.activity],
  ];
  return (
    <section className="card body">
      <header className="row">
        <h2>{t('bodyScore')}</h2>
        <button className="btn small" onClick={onEdit}>{t('edit')}</button>
      </header>
      <div className="score">
        <p className="big"><b>{r.score}</b><span>/100</span></p>
        <ul>
          {parts.filter((p) => p[2] !== null).map(([name, value, part]) => (
            <li key={name}>
              <div><span>{name}</span><b>{value}</b></div>
              <Bar value={part! / 100} />
            </li>
          ))}
        </ul>
      </div>
      <dl className="facts">
        <div><dt>{t('weight')}</dt><dd>{f(m.weight_kg)} kg</dd></div>
        <div><dt>{t('height')}</dt><dd>{f(m.height_cm, 0)} cm</dd></div>
      </dl>
      {r.age < 18 && <p>{t('minorNote')}</p>}
      <details>
        <summary>{t('bodyHow')}</summary>
        <p>{t('bodyHowText')}</p>
      </details>
    </section>
  );
}

function BodySheet({ onClose }: { onClose(): void }) {
  const { snap, api, t, run, toast } = useApp();
  const m = snap.measurement;
  const [w, setW] = useState(numText(m?.weight_kg));
  const [h, setH] = useState(numText(m?.height_cm));
  const [y, setY] = useState(numText(m?.birth_year));
  const [sex, setSex] = useState<Measurement['sex']>(m?.sex ?? 'f');
  const [fat, setFat] = useState(numText(m?.body_fat));

  const save = async () => {
    const v: Measurement = { weight_kg: num(w), height_cm: num(h), birth_year: num(y), sex, body_fat: fat.trim() ? num(fat) : null };
    const age = new Date().getFullYear() - v.birth_year;
    const ok = v.weight_kg >= 25 && v.weight_kg <= 350 && v.height_cm >= 100 && v.height_cm <= 250 &&
      Number.isInteger(v.birth_year) && age >= 5 && age <= 120 && (v.body_fat === null || (v.body_fat >= 2 && v.body_fat <= 70));
    if (!ok) return toast(t('badNumbers'));
    const done = await run(async () => {
      await api.saveMeasurement(v);
      // Un nouveau poids fait aussi avancer l'objectif de poids.
      if (v.weight_kg !== m?.weight_kg)
        for (const g of snap.goals) if (g.kind === 'weight' && g.user_id === snap.me.id) await api.logGoal(g.id, v.weight_kg);
    }, 'saved');
    if (done) onClose();
  };
  return (
    <Sheet title={t('myBody')} onClose={onClose}>
      <div className="two">
        <Field label={`${t('weight')} (kg)`}><NumInput value={w} onChange={setW} placeholder="70" /></Field>
        <Field label={`${t('height')} (cm)`}><NumInput value={h} onChange={setH} placeholder="175" /></Field>
      </div>
      <Field label={t('birthYear')}><NumInput value={y} onChange={setY} placeholder="1998" /></Field>
      <div className="field"><span>{t('sex')}</span>
        <Segments label={t('sex')} value={sex} onChange={setSex} options={[['f', t('female')], ['m', t('male')]]} />
      </div>
      <Field label={`${t('bodyFat')} (${t('optional')})`} hint={t('bodyFatHint')}><NumInput value={fat} onChange={setFat} /></Field>
      <p className="hint"><Icon name="lock" /> {t('bodyPrivate')}</p>
      <button className="btn primary" onClick={save}>{t('save')}</button>
    </Sheet>
  );
}

const spaced = (unit: string) => (unit ? ` ${unit}` : '');

function GoalLine({ goal: g }: { goal: Goal }) {
  const { t, lang, snap } = useApp();
  const p = goalProgress(g);
  const n = (x: number) => x.toLocaleString(lang, { maximumFractionDigits: 1 }) + spaced(g.unit);
  const left = g.deadline ? daysBetween(dayKey(), g.deadline) : null;
  return (
    <>
      <span className="row">
        <strong>{g.title}</strong>
        {!g.shared && g.user_id === snap.me.id && <span className="tag"><Icon name="lock" />{t('private')}</span>}
      </span>
      <span className="row now">
        <b>{n(g.current_value)}</b>
        <span>{p >= 1 ? `🎉 ${t('reached')}` : `${t('remaining')} ${n(Math.abs(g.target_value - g.current_value))}`}</span>
      </span>
      <Bar value={p} tone={p >= 1 ? 'full' : ''} />
      <small className="row">
        <span>{t('start')} {n(g.start_value)}</span>
        <span>{t('target')} {n(g.target_value)}</span>
      </small>
      {left !== null && left >= 0 && p < 1 && <small>{left === 0 ? t('lastDay') : `${left} ${t(left === 1 ? 'dayLeft' : 'daysLeft')}`}</small>}
    </>
  );
}

/** Noter où j'en suis : une valeur à saisir, et la courbe depuis le départ. */
function LogSheet({ goal: g, onClose }: { goal: Goal; onClose(): void }) {
  const { api, snap, t, lang, run, toast } = useApp();
  const [value, setValue] = useState(numText(g.current_value));
  const step = /^(kg|km|m|h)$/i.test(g.unit.trim()) ? 0.5 : 1;
  const logs = snap.goalLogs.filter((l) => l.goal_id === g.id);
  const fmt = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 1 }) + spaced(g.unit);
  const weight = g.kind === 'weight';
  const m = snap.measurement;
  const bump = (d: number) => {
    const n = num(value);
    setValue(numText(Math.max(0, Math.round(((Number.isFinite(n) ? n : g.current_value) + d) * 10) / 10)));
  };
  const save = async () => {
    const n = num(value);
    if (!Number.isFinite(n) || n < 0 || (weight && (n < 25 || n > 350))) return toast(t('badNumbers'));
    const ok = await run(async () => {
      await api.logGoal(g.id, n);
      if (weight && m && m.weight_kg !== n) await api.saveMeasurement({ ...m, weight_kg: n });
    });
    if (!ok) return;
    const reached = goalProgress({ ...g, current_value: n }) >= 1;
    toast(reached ? `🎉 ${t('reached')}` : `${t('saved')}. ${t('remaining')} ${fmt(Math.abs(g.target_value - n))}`);
    onClose();
  };
  return (
    <Sheet title={g.title} onClose={onClose}>
      <form className="stack" onSubmit={(e) => (e.preventDefault(), void save())}>
        <label className="lognow" htmlFor="log-value">{t(weight ? 'weightNow' : 'valueNow')}{g.unit && ` (${g.unit})`}</label>
        <div className="logrow">
          <button type="button" className="round" aria-label={t('less')} onClick={() => bump(-step)}><Icon name="minus" /></button>
          <input id="log-value" type="text" inputMode="decimal" maxLength={7} autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} onFocus={(e) => e.target.select()} />
          <button type="button" className="round" aria-label={t('more')} onClick={() => bump(step)}><Icon name="plus" /></button>
        </div>
        <p className="hint center-text">{t('start')} {fmt(g.start_value)} · {t('target')} {fmt(g.target_value)}</p>
        {weight && m && <p className="hint center-text">{t('weightSync')}</p>}
        <button className="btn primary">{t('save')}</button>
      </form>
      <section className="progress">
        <h3>{t('goalChart')}</h3>
        {logs.length > 1 ? <Chart pts={logs} fmt={fmt} /> : <p className="hint">{t('goalChartSoon')}</p>}
      </section>
    </Sheet>
  );
}

interface Preset {
  name: Key;
  emoji: string;
  kind: GoalKind;
  unit: [string, string];
  /** Sens attendu : -1 pour descendre, 1 pour monter, 0 si libre */
  dir: -1 | 0 | 1;
  example?: Key;
}
const PRESETS: Preset[] = [
  { name: 'gLose', emoji: '⚖️', kind: 'weight', unit: ['kg', 'kg'], dir: -1 },
  { name: 'gGain', emoji: '💪', kind: 'weight', unit: ['kg', 'kg'], dir: 1 },
  { name: 'gReps', emoji: '🔁', kind: 'other', unit: ['rép.', 'reps'], dir: 1, example: 'gRepsEx' },
  { name: 'gHold', emoji: '⏱️', kind: 'other', unit: ['s', 's'], dir: 1, example: 'gHoldEx' },
  { name: 'gRun', emoji: '🏃', kind: 'other', unit: ['km', 'km'], dir: 1, example: 'gRunEx' },
  { name: 'gOther', emoji: '🎯', kind: 'other', unit: ['', ''], dir: 0, example: 'gRepsEx' },
];

function GoalSheet({ goal, onClose }: { goal: Goal | null; onClose(): void }) {
  const [preset, setPreset] = useState<Preset | null>(null);
  const { t } = useApp();
  if (goal || preset) return <GoalForm key={preset?.name} goal={goal} preset={preset} onBack={() => setPreset(null)} onClose={onClose} />;
  return (
    <Sheet title={t('goalWhat')} onClose={onClose}>
      <div className="list">
        {PRESETS.map((p) => (
          <button key={p.name} className="card link" onClick={() => setPreset(p)}>
            <strong><span aria-hidden="true">{p.emoji}</span> {t(p.name)}</strong><Icon name="next" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function GoalForm({ goal, preset, onBack, onClose }: { goal: Goal | null; preset: Preset | null; onBack(): void; onClose(): void }) {
  const { api, snap, t, tx, run, toast } = useApp();
  const kind = goal?.kind ?? preset!.kind;
  const weight = kind === 'weight';
  const m = snap.measurement;
  const [title, setTitle] = useState(goal?.title ?? (weight ? t(preset!.name) : ''));
  const [unit, setUnit] = useState(goal?.unit ?? tx(preset!.unit));
  const [start, setStart] = useState(numText(goal ? goal.start_value : weight ? m?.weight_kg : null));
  const [target, setTarget] = useState(numText(goal?.target_value));
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  // Un objectif de poids révèle le poids : privé tant que la personne n'a pas choisi de le montrer.
  const [shared, setShared] = useState(goal?.shared ?? !weight);

  const suffix = unit.trim() ? ` (${unit.trim()})` : '';
  const goalNumber = num(target);
  const tooLow = weight && m && new Date().getFullYear() - m.birth_year >= 18 && goalNumber >= 25 && goalNumber / (m.height_cm / 100) ** 2 < 18.5;

  const save = async () => {
    const s = num(start);
    const dir = preset?.dir ?? 0;
    const name = title.trim();
    if (!name || !Number.isFinite(s) || !Number.isFinite(goalNumber) || s === goalNumber) return toast(t('badNumbers'));
    if (weight && [s, goalNumber].some((n) => n < 25 || n > 350)) return toast(t('badNumbers'));
    if (dir && Math.sign(goalNumber - s) !== dir) return toast(t(dir < 0 ? 'wrongWay' : 'wrongWayUp'));
    const g = { kind, title: name, unit: unit.trim(), start_value: s, target_value: goalNumber, deadline: deadline || null, shared };
    const ok = await run(async () => {
      if (goal) return api.updateGoal(goal.id, g);
      await api.addGoal({ ...g, current_value: s });
      if (weight && m && m.weight_kg !== s) await api.saveMeasurement({ ...m, weight_kg: s });
    }, 'saved');
    if (ok) onClose();
  };
  return (
    <Sheet title={goal ? t('editGoal') : t(preset!.name)} onClose={onClose}>
      {!weight && (
        <Field label={t('goalTitle')}><input value={title} maxLength={80} placeholder={preset?.example && t(preset.example)} onChange={(e) => setTitle(e.target.value)} /></Field>
      )}
      {(goal ? !weight : preset!.dir === 0) && (
        <Field label={t('unit')}><input value={unit} maxLength={15} placeholder={t('unitEx')} autoCapitalize="none" onChange={(e) => setUnit(e.target.value)} /></Field>
      )}
      <Field label={t(weight ? (goal ? 'weightStart' : 'weightNow') : goal ? 'valueStart' : 'valueNow') + suffix}><NumInput value={start} onChange={setStart} placeholder={weight ? '85' : '10'} /></Field>
      <Field label={t(weight ? 'weightGoal' : 'valueGoal') + suffix}><NumInput value={target} onChange={setTarget} placeholder={weight ? '75' : '40'} /></Field>
      {tooLow && <p className="fans">{t('lowWeight')}</p>}
      <Field label={`${t('deadline')} (${t('optional')})`}><input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
      <Switch label={t('shareGoal')} hint={weight ? t('shareGoalHint') : undefined} checked={shared} onChange={setShared} />
      <button className="btn primary" onClick={save}>{t('save')}</button>
      {goal ? (
        <ConfirmButton onConfirm={async () => (await run(() => api.deleteGoal(goal.id))) && onClose()}>{t('delete')}</ConfirmButton>
      ) : (
        <button className="btn" onClick={onBack}>{t('back')}</button>
      )}
    </Sheet>
  );
}

function Friends() {
  const { snap, t } = useApp();
  const people = snap.profiles.filter((p) => p.active);
  const friends = people.filter((p) => p.id !== snap.me.id);
  const week = (p: Profile) => snap.week[p.id] ?? 0;
  const ranking = [...people].sort((a, b) => week(b) - week(a) || a.name.localeCompare(b.name));
  const top = Math.max(1, ...people.map(week));
  return (
    <section>
      <h2>{t('friends')}</h2>
      {friends.length === 0 ? (
        <p className="empty">{t('noFriends')} <b>{snap.inviteCode}</b></p>
      ) : (
        <>
          <div className="card">
            <h3>{t('week7')}</h3>
            <ol className="rank">
              {ranking.map((p) => (
                <li key={p.id} className={p.id === snap.me.id ? 'me' : ''}>
                  <span>{p.emoji} {p.id === snap.me.id ? t('you') : p.name}</span>
                  <Bar value={week(p) / top} />
                  <b>{week(p)}</b>
                </li>
              ))}
            </ol>
          </div>
          <div className="list">{friends.map((p) => <Friend key={p.id} p={p} />)}</div>
        </>
      )}
    </section>
  );
}

function Friend({ p }: { p: Profile }) {
  const { snap, api, run, t } = useApp();
  const goals = snap.goals.filter((g) => g.user_id === p.id);
  const done = snap.cheers.some((c) => c.from_user === snap.me.id && c.to_user === p.id && c.day === dayKey());
  return (
    <article className="card friend">
      <header className="row">
        <span className="avatar" aria-hidden="true">{p.emoji}</span>
        <strong>{p.name}</strong>
        {p.body_score !== null && <span className="tag">{t('bodyScore')} {p.body_score}</span>}
        <button className="btn small" disabled={done} onClick={() => run(() => api.cheer(p.id))}>👏 {t(done ? 'cheered' : 'cheer')}</button>
      </header>
      {goals.length === 0 && <small>{t('noShared')}</small>}
      {goals.map((g) => <div key={g.id} className="goal"><GoalLine goal={g} /></div>)}
    </article>
  );
}
