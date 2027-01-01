import { useState } from 'react';
import type { Goal, Measurement, Profile } from '../api/types';
import { useApp } from '../app';
import { bodyScore, goalProgress } from '../lib/body';
import { dayKey, daysBetween, formatDay } from '../lib/dates';
import { sessionsLast28 } from '../Root';
import { Bar, ConfirmButton, Field, Icon, num, NumInput, Segments, Sheet, Switch } from '../ui';

const str = (n: number | null | undefined) => (n == null ? '' : String(n));

export function Home() {
  const { snap, t, lang, go } = useApp();
  const [sheet, setSheet] = useState<'body' | 'goal' | Goal | null>(null);
  const today = dayKey();
  const mine = snap.goals.filter((g) => g.user_id === snap.me.id);
  const next = snap.workouts.filter((w) => !w.done_at && w.day >= today).slice(0, 3);
  const fans = snap.cheers.filter((c) => c.to_user === snap.me.id && c.day === today)
    .map((c) => snap.profiles.find((p) => p.id === c.from_user)?.name).filter(Boolean);

  return (
    <>
      <h1 className="hello"><span aria-hidden="true">{snap.me.emoji}</span> {t('hello')} {snap.me.name}</h1>
      {fans.length > 0 && <p className="fans">👏 {t('cheersGot')} {fans.join(', ')}</p>}
      <Body onEdit={() => setSheet('body')} />

      <section>
        <header className="row">
          <h2>{t('myGoals')}</h2>
          <button className="btn small" onClick={() => setSheet('goal')}><Icon name="plus" />{t('add')}</button>
        </header>
        {mine.length === 0 && <p className="empty">{t('noGoals')}</p>}
        <div className="list">
          {mine.map((g) => (
            <button key={g.id} className="card goal" onClick={() => setSheet(g)}>
              <GoalLine goal={g} />
            </button>
          ))}
        </div>
      </section>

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

      <Friends />

      {sheet === 'body' && <BodySheet onClose={() => setSheet(null)} />}
      {sheet && sheet !== 'body' && <GoalSheet goal={sheet === 'goal' ? null : sheet} onClose={() => setSheet(null)} />}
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
  const [w, setW] = useState(str(m?.weight_kg));
  const [h, setH] = useState(str(m?.height_cm));
  const [y, setY] = useState(str(m?.birth_year));
  const [sex, setSex] = useState<Measurement['sex']>(m?.sex ?? 'f');
  const [fat, setFat] = useState(str(m?.body_fat));

  const save = async () => {
    const v: Measurement = { weight_kg: num(w), height_cm: num(h), birth_year: num(y), sex, body_fat: fat.trim() ? num(fat) : null };
    const age = new Date().getFullYear() - v.birth_year;
    const ok = v.weight_kg >= 25 && v.weight_kg <= 350 && v.height_cm >= 100 && v.height_cm <= 250 &&
      Number.isInteger(v.birth_year) && age >= 5 && age <= 120 && (v.body_fat === null || (v.body_fat >= 2 && v.body_fat <= 70));
    if (!ok) return toast(t('badNumbers'));
    if (await run(() => api.saveMeasurement(v), 'saved')) onClose();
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

function GoalLine({ goal: g }: { goal: Goal }) {
  const { t, lang, snap } = useApp();
  const p = goalProgress(g);
  const n = (x: number) => x.toLocaleString(lang);
  const left = g.deadline ? daysBetween(dayKey(), g.deadline) : null;
  return (
    <>
      <span className="row">
        <strong>{g.title}</strong>
        {!g.shared && g.user_id === snap.me.id && <span className="tag"><Icon name="lock" />{t('private')}</span>}
        <b className="pct">{Math.round(p * 100)} %</b>
      </span>
      <Bar value={p} tone={p >= 1 ? 'full' : ''} />
      <small className="row">
        <span>{p >= 1 ? `🎉 ${t('reached')} ` : ''}{n(g.current_value)} / {n(g.target_value)} {g.unit}</span>
        {left !== null && left >= 0 && p < 1 && <span>{left === 0 ? t('lastDay') : `${left} ${t(left === 1 ? 'dayLeft' : 'daysLeft')}`}</span>}
      </small>
    </>
  );
}

function GoalSheet({ goal, onClose }: { goal: Goal | null; onClose(): void }) {
  const { api, t, run, toast } = useApp();
  const [title, setTitle] = useState(goal?.title ?? '');
  const [unit, setUnit] = useState(goal?.unit ?? '');
  const [start, setStart] = useState(str(goal?.start_value));
  const [now, setNow] = useState(str(goal?.current_value));
  const [target, setTarget] = useState(str(goal?.target_value));
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [shared, setShared] = useState(goal?.shared ?? true);
  const [touched, setTouched] = useState(!!goal);

  // Un objectif en kilos révèle le poids : privé par défaut tant que la personne n'a pas choisi.
  const onUnit = (v: string) => {
    setUnit(v);
    if (!touched) setShared(!/^\s*(kg|kilos?|lbs?)\b/i.test(v));
  };
  const save = async () => {
    const s = num(start);
    const g = {
      title: title.trim(), unit: unit.trim(), start_value: s, current_value: goal ? num(now) : s,
      target_value: num(target), deadline: deadline || null, shared,
    };
    if (!g.title || ![g.start_value, g.current_value, g.target_value].every(Number.isFinite) || g.start_value === g.target_value)
      return toast(t('badNumbers'));
    if (await run(() => (goal ? api.updateGoal(goal.id, g) : api.addGoal(g)), 'saved')) onClose();
  };
  return (
    <Sheet title={t(goal ? 'editGoal' : 'newGoal')} onClose={onClose}>
      {goal && <Field label={`${t('current')}${unit ? ` (${unit})` : ''}`}><NumInput value={now} onChange={setNow} /></Field>}
      <Field label={t('goalTitle')}><input value={title} maxLength={80} placeholder={t('goalTitleEx')} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label={t('unit')}><input value={unit} maxLength={15} placeholder={t('unitEx')} autoCapitalize="none" onChange={(e) => onUnit(e.target.value)} /></Field>
      <div className="two">
        <Field label={t('start')}><NumInput value={start} onChange={setStart} placeholder="10" /></Field>
        <Field label={t('target')}><NumInput value={target} onChange={setTarget} placeholder="40" /></Field>
      </div>
      <Field label={`${t('deadline')} (${t('optional')})`}><input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
      <Switch label={t('shareGoal')} hint={t('shareGoalHint')} checked={shared} onChange={(v) => (setShared(v), setTouched(true))} />
      <button className="btn primary" onClick={save}>{t('save')}</button>
      {goal && <ConfirmButton onConfirm={async () => (await run(() => api.deleteGoal(goal.id))) && onClose()}>{t('delete')}</ConfirmButton>}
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
