import { useState, type ReactNode } from 'react';
import type { Challenge, ChallengeMode, Period } from '../api/types';
import { useApp } from '../app';
import type { Key } from '../i18n';
import { barOf, byDay, compareScores, dayCount, scoreOf } from '../lib/challenge';
import { dayKey, daysBetween, formatDay, periodEnd } from '../lib/dates';
import { Bar, ConfirmButton, Field, Icon, num, NumInput, Segments, Sheet } from '../ui';

const MODES: { id: ChallengeMode; name: Key; hint: Key; emoji: string }[] = [
  { id: 'total', name: 'mTotal', hint: 'mTotalHint', emoji: '🎯' },
  { id: 'most', name: 'mMost', hint: 'mMostHint', emoji: '🚀' },
  { id: 'best', name: 'mBest', hint: 'mBestHint', emoji: '🏆' },
  { id: 'daily', name: 'mDaily', hint: 'mDailyHint', emoji: '📅' },
];

/** Une habitude à cocher : « tous les jours », sans quantité. */
const isHabit = (c: Pick<Challenge, 'mode' | 'unit' | 'target'>) => c.mode === 'daily' && !c.unit && (c.target ?? 1) === 1;

export function Challenges() {
  const { snap, t, api, run } = useApp();
  const [form, setForm] = useState<'new' | string | null>(null);
  const today = dayKey();
  const status = (c: Challenge) => snap.members.find((m) => m.challenge_id === c.id && m.user_id === snap.me.id)?.status;
  const live = snap.challenges.filter((c) => c.ends_on >= today);
  const invites = live.filter((c) => !status(c));
  const active = live.filter((c) => status(c) === 'accepted');
  const ignored = live.filter((c) => status(c) === 'declined');
  const ended = snap.challenges.filter((c) => c.ends_on < today && status(c) === 'accepted').reverse().slice(0, 5);
  const editing = snap.challenges.find((c) => c.id === form);
  return (
    <>
      <h1>{t('challenges')}</h1>
      <button className="btn primary huge" onClick={() => setForm('new')}>{t('newChallenge')}</button>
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
        <div className="list">{active.map((c) => <Card key={c.id} c={c}><Progress c={c} onEdit={() => setForm(c.id)} /></Card>)}</div>
      </section>
      {ignored.length > 0 && (
        <section>
          <h2>{t('ignored')}</h2>
          <div className="list">
            {ignored.map((c) => (
              <div key={c.id} className="card row">
                <strong>{c.title}</strong>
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
      {form === 'new' && <Form challenge={null} onClose={() => setForm(null)} />}
      {editing && <Form challenge={editing} onClose={() => setForm(null)} />}
    </>
  );
}

function Card({ c, children }: { c: Challenge; children?: ReactNode }) {
  const { snap, t, lang } = useApp();
  const today = dayKey();
  const left = daysBetween(today, c.ends_on);
  const author = snap.profiles.find((p) => p.id === c.creator);
  const n = (x: number) => x.toLocaleString(lang, { maximumFractionDigits: 2 });
  const board = snap.members
    .filter((m) => m.challenge_id === c.id && m.status === 'accepted')
    .map((m) => ({
      p: snap.profiles.find((p) => p.id === m.user_id)!,
      s: scoreOf(c, snap.entries.filter((e) => e.challenge_id === c.id && e.user_id === m.user_id)),
    }))
    .filter((x) => x.p?.active)
    .sort((a, b) => compareScores(c, a.s, b.s));
  const goal = `${n(c.target ?? 0)} ${c.unit}`.trim();
  const line =
    c.mode === 'total' ? (goal === c.title ? '' : `${t('goalIs')} ${goal}`)
    : c.mode === 'daily' ? (isHabit(c) ? t('mDaily') : `${goal} ${t('everyDay')}`)
    : c.mode === 'most' ? t('lineMost')
    : t(c.lowest ? 'lineLow' : 'lineHigh');
  const shown = (value: number | null) => {
    if (value === null) return '–';
    if (c.mode === 'daily') return `${value}/${dayCount(c)} ${t('daysDone')}`;
    return c.mode === 'total' ? n(value) : `${n(value)} ${c.unit}`.trim();
  };
  return (
    <article className="card challenge">
      <span className="tags"><span className="tag">{t(`c${c.period}`)}</span>{c.invited && <span className="tag"><Icon name="lock" />{t('reserved')}</span>}</span>
      <h3>{c.title}</h3>
      {line && <p className="line">{line}</p>}
      <small>
        {t('by')} {c.creator === snap.me.id ? t('you').toLowerCase() : author?.name} ·{' '}
        {left < 0 ? formatDay(c.ends_on, lang)
          : c.starts_on > today ? `${t('startsOn')} ${formatDay(c.starts_on, lang)}`
          : left === 0 ? t('lastDay') : `${left} ${t(left === 1 ? 'dayLeft' : 'daysLeft')}`}
      </small>
      {c.rules && <p className="rules"><b>{t('rules')} :</b> {c.rules}</p>}
      {c.stake && <p className="rules"><b>{t('stake')} :</b> {c.stake}</p>}
      {board.length > 0 && (
        <ol className="rank">
          {board.map(({ p, s }, i) => (
            <li key={p.id} className={p.id === snap.me.id ? 'me' : ''}>
              <span>{p.emoji} {p.id === snap.me.id ? t('you') : p.name}</span>
              <Bar value={barOf(c, s, board[0].s)} tone={s.done ? 'full' : ''} />
              <b>{s.done ? '🎉 ' : left < 0 && i === 0 && s.value !== null && c.mode !== 'total' ? '🏆 ' : ''}{shown(s.value)}</b>
            </li>
          ))}
        </ol>
      )}
      {children}
    </article>
  );
}

function Progress({ c, onEdit }: { c: Challenge; onEdit(): void }) {
  const { snap, t, api, run, toast } = useApp();
  const [value, setValue] = useState('');
  const mine = snap.entries.filter((e) => e.challenge_id === c.id && e.user_id === snap.me.id);
  const last = mine[mine.length - 1];
  const author = c.creator === snap.me.id;
  const habit = isHabit(c);
  const checked = habit && (byDay(mine).get(dayKey()) ?? 0) >= 1;
  const add = async () => {
    const n = num(value);
    if (!(n > 0 && n <= 100000)) return toast(t('badNumbers'));
    if (await run(() => api.addEntry(c.id, n))) setValue('');
  };
  return (
    <>
      {c.starts_on <= dayKey() && (habit ? (
        <button className="btn primary" disabled={checked} onClick={() => run(() => api.addEntry(c.id, 1))}>
          <Icon name="check" />{t(checked ? 'isDoneToday' : 'doneToday')}
        </button>
      ) : (
        <form className="addrow" onSubmit={(e) => (e.preventDefault(), void add())}>
          <label htmlFor={c.id}>{t(c.mode === 'best' ? 'myResult' : 'addProgress')}</label>
          <input id={c.id} type="text" inputMode="decimal" maxLength={7} autoComplete="off" value={value} placeholder={c.unit || '10'} onChange={(e) => setValue(e.target.value)} />
          <button className="btn primary" aria-label={t('add')}><Icon name="plus" /></button>
        </form>
      ))}
      <details>
        <summary>{t('options')}</summary>
        <div className="stack">
          {last && <button className="btn" onClick={() => run(() => api.deleteEntry(last.id))}>{t('undo')}{!habit && ` (${last.amount})`}</button>}
          {author && <button className="btn" onClick={onEdit}>{t('editChallenge')}</button>}
          <button className="btn" onClick={() => run(() => api.answerChallenge(c.id, 'declined'))}>{t('leave')}</button>
          {(author || snap.me.role === 'admin') && <ConfirmButton onConfirm={() => run(() => api.deleteChallenge(c.id))}>{t('delete')}</ConfirmButton>}
        </div>
      </details>
    </>
  );
}

type Idea = { mode: ChallengeMode; period: Period; target?: number; unit?: [string, string]; title?: [string, string]; lowest?: boolean };
const IDEAS: Idea[] = [
  { mode: 'total', period: 'month', target: 150, unit: ['pompes', 'push-ups'] },
  { mode: 'total', period: 'week', target: 15, unit: ['km', 'km'] },
  { mode: 'daily', period: 'month', title: ['Pas de soda', 'No soda'] },
  { mode: 'daily', period: 'week', target: 50, unit: ['squats', 'squats'] },
  { mode: 'best', period: 'month', title: ['Le 5 km le plus rapide', 'Fastest 5 km'], unit: ['min', 'min'], lowest: true },
  { mode: 'best', period: 'week', title: ['La plus longue planche', 'Longest plank'], unit: ['s', 's'] },
  { mode: 'most', period: 'day', title: ['Un max de burpees', 'Most burpees'], unit: ['burpees', 'burpees'] },
];

/** Créer un défi, ou modifier ce qui peut changer en cours de route (le but reste le même pour tous). */
function Form({ challenge: old, onClose }: { challenge: Challenge | null; onClose(): void }) {
  const { snap, t, tx, lang, api, run, toast } = useApp();
  const today = dayKey();
  const [mode, setMode] = useState<ChallengeMode>(old?.mode ?? 'total');
  const [title, setTitle] = useState(old?.title ?? '');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState(old?.unit ?? '');
  const [lowest, setLowest] = useState<'high' | 'low'>('high');
  const [period, setPeriod] = useState<Period>(old ? 'custom' : 'week');
  const [from, setFrom] = useState(old?.starts_on ?? today);
  const [to, setTo] = useState(old?.ends_on ?? periodEnd('month', today));
  const [who, setWho] = useState<'all' | 'some'>(old?.invited ? 'some' : 'all');
  const [invited, setInvited] = useState<string[]>(old?.invited ?? []);
  const [rules, setRules] = useState(old?.rules ?? '');
  const [stake, setStake] = useState(old?.stake ?? '');

  const friends = snap.profiles.filter((p) => p.active && p.id !== snap.me.id);
  const custom = period === 'custom';
  const start = custom ? from : today;
  const end = custom ? to : periodEnd(period, today);
  const needsTitle = mode === 'best' || (mode === 'daily' && !target.trim());

  const use = (i: Idea) => {
    setMode(i.mode);
    setPeriod(i.period);
    setTarget(i.target ? String(i.target) : '');
    setUnit(i.unit ? tx(i.unit) : '');
    setTitle(i.title ? tx(i.title) : '');
    setLowest(i.lowest ? 'low' : 'high');
  };

  const save = async () => {
    const days = start && end ? daysBetween(start, end) : NaN;
    if (!(days >= 0 && days <= 366) || end < today) return toast(t('badDates'));
    const people = who === 'some' ? invited.filter((id) => friends.some((p) => p.id === id)) : null;
    if (people?.length === 0) return toast(t('pickSomeone'));
    const shared = { rules: rules.trim(), stake: stake.trim(), ends_on: end, invited: people };
    if (old) {
      if (!title.trim()) return toast(t('needTitle'));
      if (await run(() => api.updateChallenge(old.id, { ...shared, title: title.trim() }), 'saved')) onClose();
      return;
    }
    const u = mode === 'daily' && !target.trim() ? '' : unit.trim();
    const n = num(target);
    const goal = mode === 'total' ? n : mode === 'daily' ? (target.trim() ? n : 1) : null;
    if (goal !== null && !(goal > 0 && goal <= 1_000_000)) return toast(t('badNumbers'));
    if ((mode === 'total' || mode === 'most') && !u) return toast(`${t('ofWhat')} ${t('ofWhatEx')}`);
    if (needsTitle && !title.trim()) return toast(t('needTitle'));
    const auto = mode === 'most' ? `${t('mMost')} : ${u}` : `${goal?.toLocaleString(lang)} ${u}`.trim();
    const ok = await run(
      () => api.addChallenge({ ...shared, title: title.trim() || auto, mode, unit: u, target: goal, lowest: mode === 'best' && lowest === 'low', period, starts_on: start }),
      'saved',
    );
    if (ok) onClose();
  };

  return (
    <Sheet title={t(old ? 'editChallenge' : 'newChallenge')} onClose={onClose}>
      {!old && (
        <>
          <div className="field"><span>{t('ideas')}</span>
            <div className="chips">
              {IDEAS.map((i, k) => <button key={k} type="button" onClick={() => use(i)}>{i.title ? tx(i.title) : `${i.target} ${tx(i.unit!)}${i.mode === 'daily' ? ` ${t('everyDay')}` : ''}`}</button>)}
            </div>
          </div>
          <fieldset className="modes">
            <legend>{t('cType')}</legend>
            {MODES.map((m) => (
              <label key={m.id} className="card">
                <input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
                <span aria-hidden="true">{m.emoji}</span>
                <span><strong>{t(m.name)}</strong><small>{t(m.hint)}</small></span>
              </label>
            ))}
          </fieldset>
        </>
      )}

      <Field label={`${t('challengeName')}${!old && !needsTitle ? ` (${t('optional')})` : ''}`}>
        <input value={title} maxLength={80} placeholder={needsTitle ? t(mode === 'best' ? 'bestEx' : 'habitEx') : undefined} onChange={(e) => setTitle(e.target.value)} />
      </Field>

      {!old && (
        <>
          <div className={mode === 'total' || mode === 'daily' ? 'two' : 'stack'}>
            {(mode === 'total' || mode === 'daily') && (
              <Field label={t(mode === 'daily' ? 'perDayMin' : 'howMany')}><NumInput value={target} onChange={setTarget} placeholder={mode === 'daily' ? '–' : '150'} /></Field>
            )}
            <Field label={t(mode === 'best' ? 'measuredIn' : 'ofWhat')}>
              <input value={unit} maxLength={15} autoCapitalize="none" placeholder={t(mode === 'best' ? 'measuredInEx' : 'ofWhatEx')} onChange={(e) => setUnit(e.target.value)} />
            </Field>
          </div>
          {mode === 'daily' && <p className="hint">{t('habitHint')}</p>}
          {mode === 'best' && (
            <div className="field"><span>{t('whoWins')}</span>
              <Segments label={t('whoWins')} value={lowest} onChange={setLowest} options={[['high', t('highest')], ['low', t('lowest')]]} />
            </div>
          )}
          <div className="field"><span>{t('period')}</span>
            <Segments label={t('period')} value={period} onChange={setPeriod} options={[['day', t('perDay')], ['week', t('perWeek')], ['month', t('perMonth')], ['custom', t('perCustom')]]} />
          </div>
        </>
      )}
      {custom ? (
        <div className={old ? 'stack' : 'two'}>
          {!old && <Field label={t('from')}><input type="date" value={from} min={today} onChange={(e) => setFrom(e.target.value)} /></Field>}
          <Field label={t(old ? 'endsOn' : 'to')}><input type="date" value={to} min={today} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
      ) : (
        <p className="hint">{t('endsOn')} {formatDay(end, lang)}</p>
      )}

      {friends.length > 0 && (
        <div className="field"><span>{t('who')}</span>
          <Segments label={t('who')} value={who} onChange={setWho} options={[['all', t('everyone')], ['some', t('some')]]} />
          {who === 'some' && (
            <div className="people">
              {friends.map((p) => (
                <label key={p.id} className="card">
                  <input type="checkbox" className="tickbox" checked={invited.includes(p.id)}
                    onChange={(e) => setInvited(e.target.checked ? [...invited, p.id] : invited.filter((x) => x !== p.id))} />
                  <span>{p.emoji} {p.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}
      <Field label={`${t('rules')} (${t('optional')})`}><textarea value={rules} maxLength={300} rows={2} placeholder={t('rulesEx')} onChange={(e) => setRules(e.target.value)} /></Field>
      <Field label={`${t('stake')} (${t('optional')})`}><input value={stake} maxLength={100} placeholder={t('stakeEx')} onChange={(e) => setStake(e.target.value)} /></Field>
      <button className="btn primary" onClick={save}>{t(old ? 'save' : 'launch')}</button>
    </Sheet>
  );
}
