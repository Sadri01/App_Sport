import { useEffect, useState } from 'react';
import { canLoad, findActivity, formatAmount, fromCustom, fromExercise, lastLoad, UNIT_KEY, type Activity } from '../activities';
import type { CustomInput, Snapshot, Workout, WorkoutItem } from '../api/types';
import { useApp } from '../app';
import { alternatives, atGym, CATEGORIES, EXERCISES, GEAR, TARGETS, type Category, type Exercise } from '../exercises/data';
import { addDays, dayKey, formatDay, parseDay } from '../lib/dates';
import { ConfirmButton, Field, Icon, num, NumInput, numText, Segments, Sheet } from '../ui';
import { ProgressDetail, ProgressList, Thumb } from './Progress';

const toItem = (a: Activity, snap: Snapshot): WorkoutItem =>
  canLoad(a)
    ? { ex: a.id, sets: 3, amount: a.amount, rest: 60, weight: lastLoad(a.id, snap.workouts), done: false }
    : { ex: a.id, sets: 1, amount: a.amount, rest: 0, done: false };
type Draft = { id: string | null; title: string; day: string; at_time: string; items: WorkoutItem[] };
const newDraft = (day = dayKey(), items: WorkoutItem[] = []): Draft => ({ id: null, title: '', day, at_time: '', items });

export function Training() {
  const { snap, t, lang } = useApp();
  const [view, setView] = useState<'sessions' | 'library' | 'progress'>('sessions');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Activity | null>(null);
  const today = dayKey();
  const todo = snap.workouts.filter((w) => !w.done_at);
  const groups = [
    { title: t('planned'), list: todo.filter((w) => w.day >= today) },
    { title: t('missed'), list: todo.filter((w) => w.day < today).reverse().slice(0, 5) },
    { title: t('past'), list: snap.workouts.filter((w) => w.done_at).reverse().slice(0, 10) },
  ];
  const open = snap.workouts.find((w) => w.id === openId);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  return (
    <>
      <h1>{t('training')}</h1>
      <Segments label={t('training')} value={view} onChange={setView} options={[['sessions', t('mySessions')], ['library', t('exercises')], ['progress', t('progress')]]} />

      {view === 'progress' && <ProgressList onOpen={setDetail} />}
      {view === 'sessions' && (
        <>
          <div className="week">
            {week.map((d) => {
              const on = snap.workouts.filter((w) => w.day === d);
              return (
                <button key={d} className={on.length ? 'has' : ''} aria-label={`${formatDay(d, lang)}, ${on[0]?.title ?? t('plan')}`}
                  onClick={() => (on.length ? setOpenId(on[0].id) : setDraft(newDraft(d)))}>
                  <small>{parseDay(d).toLocaleDateString(lang, { weekday: 'short' })}</small>
                  <b>{parseDay(d).getDate()}</b>
                  <i />
                </button>
              );
            })}
          </div>
          <button className="btn primary" onClick={() => setDraft(newDraft())}><Icon name="plus" />{t('plan')}</button>
          {groups[0].list.length === 0 && <p className="empty">{t('noUpcoming')}</p>}
          {groups.filter((g) => g.list.length > 0).map((g) => (
            <section key={g.title}>
              <h2>{g.title}</h2>
              <div className="list">
                {g.list.map((w) => (
                  <button key={w.id} className="card session" onClick={() => setOpenId(w.id)}>
                    <time dateTime={w.day}>{w.day === today ? t('today') : formatDay(w.day, lang)}{w.at_time && ` · ${w.at_time}`}</time>
                    <strong>{w.done_at && '✓ '}{w.title}</strong>
                    <span className="thumbs">
                      {w.items.slice(0, 5).map((it, i) => {
                        const a = findActivity(it.ex, snap.customs);
                        return a && <Thumb key={i} a={a} />;
                      })}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
      {view === 'library' && (
        <>
          <Library onPick={setDetail} />
          <p className="hint">{t('safety')}</p>
        </>
      )}

      {open && (
        <Session key={open.id} w={open} onClose={() => setOpenId(null)} onDetail={setDetail}
          onEdit={() => {
            setDraft({ id: open.id, title: open.title, day: open.day, at_time: open.at_time ?? '', items: open.items });
            setOpenId(null);
          }} />
      )}
      {draft && <Editor draft={draft} onClose={() => setDraft(null)} />}
      {detail && (
        <Detail key={detail.id} a={detail} onClose={() => setDetail(null)} onOpen={setDetail}
          onPlan={() => (setDraft(newDraft(today, [toItem(detail, snap)])), setDetail(null), setOpenId(null))} />
      )}
    </>
  );
}

function Library({ onPick, selected }: { onPick(a: Activity): void; selected?: string[] }) {
  const { snap, t, tx } = useApp();
  const [place, setPlace] = useState<'all' | 'home' | 'gym'>('all');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [creating, setCreating] = useState(false);
  const list = EXERCISES.filter((e) => place === 'all' || atGym(e) === (place === 'gym'));
  const groups = CATEGORIES.filter((c) => (cat === 'all' || c.id === cat) && list.some((e) => e.category === c.id));
  const customs = snap.customs.filter((c) => !c.archived).map(fromCustom);
  return (
    <>
      <Segments label={t('exercises')} value={place} onChange={setPlace} options={[['all', t('everywhere')], ['home', t('atHome')], ['gym', t('atGym')]]} />
      <div className="chips" role="group" aria-label={t('exercises')}>
        <button type="button" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>{t('all')}</button>
        {CATEGORIES.map((c) => (
          <button type="button" key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{tx(c.name)}</button>
        ))}
      </div>
      {cat === 'all' && (
        <section>
          <h3>{t('myActivities')}</h3>
          {customs.length === 0 && <p className="hint">{t('newActivityHint')}</p>}
          {customs.length > 0 && <Tiles list={customs} selected={selected} onPick={onPick} />}
          <button type="button" className="btn" onClick={() => setCreating(true)}><Icon name="plus" />{t('newActivity')}</button>
        </section>
      )}
      {groups.map((c) => (
        <section key={c.id}>
          <h3>{tx(c.name)}</h3>
          {/* Seuls les dessins visibles à l'écran sont animés, pour ménager la batterie. */}
          <Tiles list={list.filter((e) => e.category === c.id).map(fromExercise)} selected={selected} onPick={onPick} />
        </section>
      ))}
      {creating && <NewActivity onClose={() => setCreating(false)} />}
    </>
  );
}

const SYMBOLS = ['🏃', '🚴', '🏊', '🎾', '⚽', '🏀', '🏸', '🥊', '🧗', '🧘', '💃', '🚶', '⛷️', '🏄', '🛹', '🏋️'];

function NewActivity({ onClose }: { onClose(): void }) {
  const { api, t, run, toast } = useApp();
  const [c, setC] = useState<CustomInput>({ name: '', emoji: SYMBOLS[0], unit: 'min' });
  const save = async () => {
    const name = c.name.trim();
    if (!name) return toast(t('needName'));
    if (await run(() => api.addCustom({ ...c, name }), 'saved')) onClose();
  };
  return (
    <Sheet title={t('newActivity')} onClose={onClose}>
      <p className="hint">{t('newActivityHint')}</p>
      <Field label={t('activityName')}><input value={c.name} maxLength={40} placeholder={t('activityEx')} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
      <div className="field"><span>{t('symbol')}</span>
        <div className="emojis" role="group" aria-label={t('symbol')}>
          {SYMBOLS.map((e) => <button key={e} type="button" aria-pressed={e === c.emoji} onClick={() => setC({ ...c, emoji: e })}>{e}</button>)}
        </div>
      </div>
      <div className="field"><span>{t('countIn')}</span>
        <Segments label={t('countIn')} value={c.unit} onChange={(unit) => setC({ ...c, unit })} options={[['min', 'min'], ['km', 'km'], ['reps', t('reps')], ['sec', 's']]} />
      </div>
      <button className="btn primary" onClick={save}>{t('create')}</button>
    </Sheet>
  );
}

/** Lance le minuteur pour ce qui se compte en temps. */
function timerPreset(a: Activity, label: string, it?: WorkoutItem) {
  if (a.unit !== 'sec' && a.unit !== 'min') return null;
  const work = Math.min(3600, (it?.amount ?? a.amount) * (a.unit === 'min' ? 60 : 1));
  return { sets: it?.sets ?? (a.unit === 'min' ? 1 : 3), work, rest: it?.rest ?? 45, label };
}

function Detail({ a, onClose, onOpen, onPlan }: { a: Activity; onClose(): void; onOpen(a: Activity): void; onPlan(): void }) {
  const { api, t, tx, run, openTimer } = useApp();
  const { ex } = a;
  const preset = timerPreset(a, tx(a.name));
  return (
    <Sheet title={tx(a.name)} onClose={onClose}>
      <div className="stage"><Thumb a={a} play /></div>
      {ex && (
        <>
          <p className="tags"><span className="tag hot">{tx(TARGETS[ex.target])}</span><span className="tag">{tx(GEAR[ex.gear])}</span></p>
          <h3>{t('howTo')}</h3>
          <ol className="steps">{ex.steps.map((s) => <li key={s[0]}>{tx(s)}</li>)}</ol>
        </>
      )}
      <button className="btn primary" onClick={onPlan}>{t('planThis')}</button>
      {preset && <button className="btn" onClick={() => (onClose(), openTimer(preset))}>{t('useTimer')}</button>}
      <ProgressDetail a={a} />
      {ex ? (
        <>
          <h3>{t('alternatives')}</h3>
          <p className="hint">{t('alternativesHint')}</p>
          <Tiles list={alternatives(ex).map(fromExercise)} onPick={onOpen} />
        </>
      ) : (
        <ConfirmButton onConfirm={async () => (await run(() => api.archiveCustom(a.id))) && onClose()}>{t('archiveActivity')}</ConfirmButton>
      )}
    </Sheet>
  );
}

function Tiles({ list, onPick, selected }: { list: Activity[]; onPick(a: Activity): void; selected?: string[] }) {
  const { t, tx } = useApp();
  return (
    <div className="grid">
      {list.map((a) => (
        <button type="button" key={a.id} className="card tile" aria-pressed={selected?.includes(a.id)} onClick={() => onPick(a)}>
          <Thumb a={a} play />
          <strong>{tx(a.name)}</strong>
          <small>{a.ex ? tx(GEAR[a.ex.gear]) : t(UNIT_KEY[a.unit])}</small>
          {selected?.includes(a.id) && <span className="tick"><Icon name="check" /></span>}
        </button>
      ))}
    </div>
  );
}

/** Séance ouverte : cocher les exercices, les remplacer, lancer le minuteur, terminer. */
function Session({ w, onClose, onEdit, onDetail }: { w: Workout; onClose(): void; onEdit(): void; onDetail(a: Activity): void }) {
  const { api, snap, t, tx, lang, run, openTimer } = useApp();
  const [items, setItems] = useState(w.items);
  const [swap, setSwap] = useState<number | null>(null);
  const change = async (next: WorkoutItem[]) => {
    setItems(next);
    if (!(await run(() => api.updateWorkout(w.id, { items: next })))) setItems(w.items);
  };
  const current: Exercise | undefined = swap === null ? undefined : findActivity(items[swap].ex, snap.customs)?.ex;
  return (
    <Sheet title={w.title} onClose={onClose}>
      <p className="hint">{formatDay(w.day, lang)}{w.at_time && ` · ${w.at_time}`}</p>
      <ul className="run">
        {items.map((it, i) => {
          const a = findActivity(it.ex, snap.customs);
          if (!a) return null;
          const preset = timerPreset(a, tx(a.name), it);
          const last = canLoad(a) ? lastLoad(a.id, snap.workouts) : null;
          return (
            <li key={i} className={'card' + (it.done ? ' done' : '')}>
              <button className="fig" onClick={() => onDetail(a)} aria-label={`${t('howTo')} : ${tx(a.name)}`}><Thumb a={a} play={!it.done} /></button>
              <div>
                <strong>{tx(a.name)}</strong>
                <small>
                  {formatAmount(it.sets, it.amount, a.unit, lang)}
                  {w.done_at && it.weight ? ` · ${it.weight.toLocaleString(lang)} kg` : ''}
                  {it.rest > 0 && ` · ${t('restTime').toLowerCase()} ${it.rest} s`}
                </small>
                {!w.done_at && canLoad(a) && (
                  <Load value={it.weight ?? null} label={`${t('load')} : ${tx(a.name)}`} hint={last !== null ? `${t('loadLast')} : ${last.toLocaleString(lang)} kg` : ''}
                    onCommit={(weight) => change(items.map((x, j) => (j === i ? { ...x, weight } : x)))} />
                )}
                {!w.done_at && (a.ex || preset) && (
                  <span className="acts">
                    {a.ex && <button className="btn small" onClick={() => setSwap(i)}><Icon name="swap" />{t('swap')}</button>}
                    {preset && <button className="btn small" aria-label={t('useTimer')} onClick={() => (onClose(), openTimer(preset))}><Icon name="timer" /></button>}
                  </span>
                )}
              </div>
              <input type="checkbox" className="tickbox" aria-label={tx(a.name)} checked={it.done} disabled={!!w.done_at}
                onChange={(e) => change(items.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))} />
            </li>
          );
        })}
      </ul>
      {w.done_at ? (
        <button className="btn" onClick={() => run(() => api.updateWorkout(w.id, { done_at: null }))}>{t('reopen')}</button>
      ) : (
        <button className="btn primary" onClick={async () => (await run(() => api.updateWorkout(w.id, { items, done_at: new Date().toISOString() }), 'wellDone')) && onClose()}>{t('finish')}</button>
      )}
      {!w.done_at && <button className="btn" onClick={onEdit}>{t('edit')}</button>}
      <ConfirmButton onConfirm={async () => (await run(() => api.deleteWorkout(w.id))) && onClose()}>{t('delete')}</ConfirmButton>
      {current && (
        <Sheet title={`${t('swapTitle')}…`} onClose={() => setSwap(null)}>
          <p className="hint">{t('alternativesHint')}</p>
          <Tiles list={alternatives(current).map(fromExercise)} onPick={(a) => {
            // La quantité n'est gardée que si elle se compte de la même façon ; la charge, jamais : elle dépend de l'exercice.
            const fresh = toItem(a, snap);
            const same = a.unit === fromExercise(current).unit;
            void change(items.map((x, j) => (j === swap ? (same ? { ...fresh, sets: x.sets, amount: x.amount, rest: x.rest } : fresh) : x)));
            setSwap(null);
          }} />
        </Sheet>
      )}
    </Sheet>
  );
}

function Editor({ draft, onClose }: { draft: Draft; onClose(): void }) {
  const { api, snap, t, tx, run, toast } = useApp();
  const [d, setD] = useState(draft);
  const [picking, setPicking] = useState(false);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const setItem = (i: number, p: Partial<WorkoutItem>) => setD((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...p } : it)) }));

  const save = async () => {
    const title = d.title.trim();
    if (!title || !d.day || d.items.length === 0) return toast(t('needExercise'));
    const w = { title, day: d.day, at_time: d.at_time || null, items: d.items };
    if (await run(() => (d.id ? api.updateWorkout(d.id, w) : api.addWorkout({ ...w, done_at: null })), 'saved')) onClose();
  };
  return (
    <Sheet title={t(d.id ? 'editSession' : 'plan')} onClose={onClose}>
      <Field label={t('sessionName')}><input value={d.title} maxLength={80} placeholder={t('sessionNameEx')} onChange={(e) => set({ title: e.target.value })} /></Field>
      <div className="two">
        <Field label={t('day')}><input type="date" value={d.day} onChange={(e) => set({ day: e.target.value })} /></Field>
        <Field label={`${t('time')} (${t('optional')})`}><input type="time" value={d.at_time} onChange={(e) => set({ at_time: e.target.value })} /></Field>
      </div>
      <ul className="run">
        {d.items.map((it, i) => {
          const a = findActivity(it.ex, snap.customs);
          if (!a) return null;
          return (
            <li key={it.ex + i} className="card edit">
              <span className="fig"><Thumb a={a} /></span>
              <strong>{tx(a.name)}</strong>
              <button className="round" aria-label={`${t('remove')} : ${tx(a.name)}`} onClick={() => set({ items: d.items.filter((_, j) => j !== i) })}><Icon name="close" /></button>
              <div className="two">
                <Count label={t(UNIT_KEY[a.unit])} value={it.amount} min={a.unit === 'km' ? 0.1 : 1} decimal={a.unit === 'km'} max={3600} onChange={(amount) => setItem(i, { amount })} />
                <Count label={t('sets')} value={it.sets} max={20} onChange={(sets) => setItem(i, { sets })} />
                <Count label={t('rest')} value={it.rest} min={0} max={900} onChange={(rest) => setItem(i, { rest })} />
                {canLoad(a) && <Count label={`${t('load')}`} value={it.weight ?? null} decimal max={1000} min={0} onChange={(weight) => setItem(i, { weight: weight || null })} onClear={() => setItem(i, { weight: null })} />}
              </div>
            </li>
          );
        })}
      </ul>
      <button className="btn" onClick={() => setPicking(true)}><Icon name="plus" />{t('addExercises')}</button>
      <button className="btn primary" onClick={save}>{t('save')}</button>
      {picking && (
        <Sheet title={t('chooseExercises')} onClose={() => setPicking(false)}>
          <Library selected={d.items.map((i) => i.ex)} onPick={(a) =>
            set({ items: d.items.some((i) => i.ex === a.id) ? d.items.filter((i) => i.ex !== a.id) : [...d.items, toItem(a, snap)] })} />
          <button className="btn primary stick" onClick={() => setPicking(false)}>{t('add')} ({d.items.length})</button>
        </Sheet>
      )}
    </Sheet>
  );
}

/** Nombre : le champ peut être vidé pendant la saisie, la dernière valeur correcte est gardée (sauf `onClear`). */
function Count({ label, value, onChange, onClear, min = 1, max, decimal }: {
  label: string; value: number | null; onChange(n: number): void; onClear?(): void; min?: number; max: number; decimal?: boolean;
}) {
  const shown = numText(value);
  const [text, setText] = useState(shown);
  useEffect(() => setText((old) => (num(old) === value || (value === null && !old.trim()) ? old : shown)), [value, shown]);
  return (
    <Field label={label}>
      <span onBlur={() => setText(shown)}>
        <NumInput value={text} placeholder={onClear && '–'} onChange={(v) => {
          setText(v);
          const n = num(v);
          if (!v.trim()) onClear?.();
          else if ((decimal || Number.isInteger(n)) && n >= min && n <= max) onChange(n);
        }} />
      </span>
    </Field>
  );
}

/** Charge saisie pendant la séance : enregistrée quand on quitte le champ. */
function Load({ value, label, hint, onCommit }: { value: number | null; label: string; hint: string; onCommit(n: number | null): void }) {
  const [text, setText] = useState(numText(value));
  const commit = () => {
    const n = text.trim() ? num(text) : null;
    if (n !== null && !(n >= 0 && n <= 1000)) return setText(numText(value));
    if ((n || null) !== value) onCommit(n || null);
  };
  return (
    <span className="load-in">
      <span onBlur={commit}><NumInput value={text} onChange={setText} aria-label={label} placeholder="–" /></span>
      <span>kg</span>
      {hint && <small>{hint}</small>}
    </span>
  );
}
