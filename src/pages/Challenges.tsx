import { useState } from 'react';
import type { Challenge, Period } from '../api/types';
import { useApp } from '../app';
import { dayKey, daysBetween, formatDay, periodEnd } from '../lib/dates';
import { Bar, ConfirmButton, Field, Icon, num, NumInput, Segments, Sheet } from '../ui';

const IDEAS: Record<Period, [number, [string, string]][]> = {
  day: [[100, ['squats', 'squats']], [30, ['pompes', 'push-ups']], [5, ['min de gainage', 'min of plank']]],
  week: [[4, ['séances', 'sessions']], [200, ['abdos', 'crunches']], [15, ['km', 'km']]],
  month: [[150, ['pompes', 'push-ups']], [1000, ['squats', 'squats']], [50, ['km', 'km']]],
};

export function Challenges() {
  const { snap, t, api, run } = useApp();
  const [creating, setCreating] = useState(false);
  const today = dayKey();
  const status = (c: Challenge) => snap.members.find((m) => m.challenge_id === c.id && m.user_id === snap.me.id)?.status;
  const live = snap.challenges.filter((c) => c.ends_on >= today);
  const invites = live.filter((c) => !status(c));
  const active = live.filter((c) => status(c) === 'accepted');
  const ignored = live.filter((c) => status(c) === 'declined');
  const ended = snap.challenges.filter((c) => c.ends_on < today && status(c) === 'accepted').reverse().slice(0, 5);
  return (
    <>
      <h1>{t('challenges')}</h1>
      <button className="btn primary huge" onClick={() => setCreating(true)}>{t('newChallenge')}</button>
      {invites.length > 0 && (
        <section>
          <h2>{t('invites')}</h2>
          <div className="list">
            {invites.map((c) => (
              <Card key={c.id} c={c}>
                <div className="two">
                  <button className="btn" onClick={() => run(() => api.answerChallenge(c.id, 'declined'))}>{t('ignore')}</button>
                  <button className="btn primary" onClick={() => run(() => api.answerChallenge(c.id, 'accepted'))}>{t('accept')}</button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
      <section>
        <h2>{t('active')}</h2>
        {active.length === 0 && <p className="empty">{t('noChallenges')}</p>}
        <div className="list">{active.map((c) => <Card key={c.id} c={c}><Progress c={c} /></Card>)}</div>
      </section>
      {ignored.length > 0 && (
        <section>
          <h2>{t('ignored')}</h2>
          <div className="list">
            {ignored.map((c) => (
              <div key={c.id} className="card row">
                <strong>{c.target} {c.unit}</strong>
                <button className="btn small" onClick={() => run(() => api.answerChallenge(c.id, 'accepted'))}>{t('join')}</button>
              </div>
            ))}
          </div>
        </section>
      )}
      {ended.length > 0 && (
        <section>
          <h2>{t('ended')}</h2>
          <div className="list">{ended.map((c) => <Card key={c.id} c={c} />)}</div>
        </section>
      )}
      {creating && <Create onClose={() => setCreating(false)} />}
    </>
  );
}

function Card({ c, children }: { c: Challenge; children?: React.ReactNode }) {
  const { snap, t, lang } = useApp();
  const left = daysBetween(dayKey(), c.ends_on);
  const author = snap.profiles.find((p) => p.id === c.creator);
  const board = snap.members
    .filter((m) => m.challenge_id === c.id && m.status === 'accepted')
    .map((m) => ({
      p: snap.profiles.find((p) => p.id === m.user_id)!,
      sum: snap.entries.filter((e) => e.challenge_id === c.id && e.user_id === m.user_id).reduce((a, e) => a + e.amount, 0),
    }))
    .filter((x) => x.p?.active)
    .sort((a, b) => b.sum - a.sum);
  return (
    <article className="card challenge">
      <span className="tag">{t(`c${c.period}`)}</span>
      <h3>{c.target.toLocaleString(lang)} {c.unit}</h3>
      <small>
        {t('by')} {c.creator === snap.me.id ? t('you').toLowerCase() : author?.name} ·{' '}
        {left < 0 ? formatDay(c.ends_on, lang) : left === 0 ? t('lastDay') : `${left} ${t(left === 1 ? 'dayLeft' : 'daysLeft')}`}
      </small>
      {board.length > 0 && (
        <ol className="rank">
          {board.map(({ p, sum }) => (
            <li key={p.id} className={p.id === snap.me.id ? 'me' : ''}>
              <span>{p.emoji} {p.id === snap.me.id ? t('you') : p.name}</span>
              <Bar value={sum / c.target} tone={sum >= c.target ? 'full' : ''} />
              <b>{sum >= c.target && '🎉 '}{sum.toLocaleString(lang, { maximumFractionDigits: 1 })}</b>
            </li>
          ))}
        </ol>
      )}
      {children}
    </article>
  );
}

function Progress({ c }: { c: Challenge }) {
  const { snap, t, api, run, toast } = useApp();
  const [value, setValue] = useState('');
  const mine = snap.entries.filter((e) => e.challenge_id === c.id && e.user_id === snap.me.id);
  const last = mine[mine.length - 1];
  const add = async () => {
    const n = num(value);
    if (!(n > 0 && n <= 100000)) return toast(t('badNumbers'));
    if (await run(() => api.addEntry(c.id, n))) setValue('');
  };
  return (
    <>
      <form className="addrow" onSubmit={(e) => (e.preventDefault(), void add())}>
        <label htmlFor={c.id}>{t('addProgress')}</label>
        <input id={c.id} type="text" inputMode="decimal" maxLength={7} autoComplete="off" value={value} placeholder="10" onChange={(e) => setValue(e.target.value)} />
        <button className="btn primary" aria-label={t('add')}><Icon name="plus" /></button>
      </form>
      <details>
        <summary>{t('more')}…</summary>
        <div className="stack">
          {last && <button className="btn" onClick={() => run(() => api.deleteEntry(last.id))}>{t('undo')} ({last.amount})</button>}
          <button className="btn" onClick={() => run(() => api.answerChallenge(c.id, 'declined'))}>{t('leave')}</button>
          {(c.creator === snap.me.id || snap.me.role === 'admin') && <ConfirmButton onConfirm={() => run(() => api.deleteChallenge(c.id))}>{t('delete')}</ConfirmButton>}
        </div>
      </details>
    </>
  );
}

function Create({ onClose }: { onClose(): void }) {
  const { t, tx, lang, api, run, toast } = useApp();
  const [period, setPeriod] = useState<Period>('month');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const today = dayKey();
  const end = periodEnd(period, today);
  const save = async () => {
    const n = num(target);
    const u = unit.trim();
    if (!(n > 0) || !u) return toast(t('badNumbers'));
    if (await run(() => api.addChallenge({ title: `${n} ${u}`, unit: u, target: n, period, starts_on: today, ends_on: end }), 'saved')) onClose();
  };
  return (
    <Sheet title={t('newChallenge')} onClose={onClose}>
      <Segments label={t('period')} value={period} onChange={setPeriod} options={[['day', t('perDay')], ['week', t('perWeek')], ['month', t('perMonth')]]} />
      <div className="chips wrap">
        {IDEAS[period].map(([n, u]) => (
          <button key={u[0]} type="button" onClick={() => (setTarget(String(n)), setUnit(tx(u)))}>{n} {tx(u)}</button>
        ))}
      </div>
      <div className="two">
        <Field label={t('howMany')}><NumInput value={target} onChange={setTarget} placeholder="150" /></Field>
        <Field label={t('ofWhat')}><input value={unit} maxLength={15} autoCapitalize="none" placeholder={t('ofWhatEx')} onChange={(e) => setUnit(e.target.value)} /></Field>
      </div>
      <p className="hint">{t('endsOn')} {formatDay(end, lang)}</p>
      <button className="btn primary" onClick={save}>{t('launch')}</button>
    </Sheet>
  );
}
