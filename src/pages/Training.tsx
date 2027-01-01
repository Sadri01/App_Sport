import { useEffect, useState } from 'react';
import type { Workout, WorkoutItem } from '../api/types';
import { useApp } from '../app';
import { alternatives, CATEGORIES, EXERCISES, GEAR, getExercise, TARGETS, type Category, type Exercise } from '../exercises/data';
import { Figure } from '../exercises/Figure';
import { addDays, dayKey, formatDay, parseDay } from '../lib/dates';
import { ConfirmButton, Field, Icon, num, NumInput, Segments, Sheet } from '../ui';

const toItem = (e: Exercise): WorkoutItem => ({ ex: e.id, sets: 3, amount: e.amount, rest: 60, done: false });
type Draft = { id: string | null; title: string; day: string; at_time: string; items: WorkoutItem[] };
const newDraft = (day = dayKey(), items: WorkoutItem[] = []): Draft => ({ id: null, title: '', day, at_time: '', items });

export function Training() {
  const { snap, t, lang } = useApp();
  const [view, setView] = useState<'sessions' | 'library'>('sessions');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Exercise | null>(null);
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
      <Segments label={t('training')} value={view} onChange={setView} options={[['sessions', t('mySessions')], ['library', t('exercises')]]} />

      {view === 'sessions' ? (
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
                        const ex = getExercise(it.ex);
                        return ex && <Figure key={i} ex={ex} play={false} label={ex.name[lang === 'fr' ? 0 : 1]} />;
                      })}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      ) : (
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
        <Detail ex={detail} onClose={() => setDetail(null)} onOpen={setDetail}
          onPlan={() => (setDraft(newDraft(today, [toItem(detail)])), setDetail(null), setOpenId(null))} />
      )}
    </>
  );
}

function Library({ onPick, selected }: { onPick(e: Exercise): void; selected?: string[] }) {
  const { t, tx } = useApp();
  const [cat, setCat] = useState<Category | 'all'>('all');
  const groups = CATEGORIES.filter((c) => cat === 'all' || c.id === cat);
  return (
    <>
      <div className="chips" role="group" aria-label={t('exercises')}>
        <button type="button" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>{t('all')}</button>
        {CATEGORIES.map((c) => (
          <button type="button" key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{tx(c.name)}</button>
        ))}
      </div>
      {groups.map((c) => (
        <section key={c.id}>
          <h3>{tx(c.name)}</h3>
          <div className="grid">
            {EXERCISES.filter((e) => e.category === c.id).map((e) => (
              <button type="button" key={e.id} className="card tile" aria-pressed={selected?.includes(e.id)} onClick={() => onPick(e)}>
                {/* Toutes animées dans une catégorie ; images fixes dans la liste complète pour ménager la batterie. */}
                <Figure ex={e} play={cat !== 'all'} label="" />
                <strong>{tx(e.name)}</strong>
                <small>{tx(GEAR[e.gear])}</small>
                {selected?.includes(e.id) && <span className="tick"><Icon name="check" /></span>}
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function Detail({ ex, onClose, onOpen, onPlan }: { ex: Exercise; onClose(): void; onOpen(e: Exercise): void; onPlan(): void }) {
  const { t, tx, openTimer } = useApp();
  return (
    <Sheet title={tx(ex.name)} onClose={onClose}>
      <div className="stage"><Figure key={ex.id} ex={ex} label={tx(ex.name)} /></div>
      <p className="tags"><span className="tag hot">{tx(TARGETS[ex.target])}</span><span className="tag">{tx(GEAR[ex.gear])}</span></p>
      <h3>{t('howTo')}</h3>
      <ol className="steps">{ex.steps.map((s) => <li key={s[0]}>{tx(s)}</li>)}</ol>
      <button className="btn primary" onClick={onPlan}>{t('planThis')}</button>
      {ex.timed && (
        <button className="btn" onClick={() => (onClose(), openTimer({ sets: 3, work: ex.amount, rest: 45, label: tx(ex.name) }))}>{t('useTimer')}</button>
      )}
      <h3>{t('alternatives')}</h3>
      <p className="hint">{t('alternativesHint')}</p>
      <Tiles list={alternatives(ex)} onPick={onOpen} />
    </Sheet>
  );
}

function Tiles({ list, onPick }: { list: Exercise[]; onPick(e: Exercise): void }) {
  const { tx } = useApp();
  return (
    <div className="grid">
      {list.map((e) => (
        <button type="button" key={e.id} className="card tile" onClick={() => onPick(e)}>
          <Figure ex={e} label="" />
          <strong>{tx(e.name)}</strong>
          <small>{tx(GEAR[e.gear])}</small>
        </button>
      ))}
    </div>
  );
}

/** Séance ouverte : cocher les exercices, les remplacer, lancer le minuteur, terminer. */
function Session({ w, onClose, onEdit, onDetail }: { w: Workout; onClose(): void; onEdit(): void; onDetail(e: Exercise): void }) {
  const { api, t, tx, lang, run, openTimer } = useApp();
  const [items, setItems] = useState(w.items);
  const [swap, setSwap] = useState<number | null>(null);
  const change = async (next: WorkoutItem[]) => {
    setItems(next);
    if (!(await run(() => api.updateWorkout(w.id, { items: next })))) setItems(w.items);
  };
  const current = swap === null ? undefined : getExercise(items[swap].ex);
  return (
    <Sheet title={w.title} onClose={onClose}>
      <p className="hint">{formatDay(w.day, lang)}{w.at_time && ` · ${w.at_time}`}</p>
      <ul className="run">
        {items.map((it, i) => {
          const ex = getExercise(it.ex);
          if (!ex) return null;
          return (
            <li key={i} className={'card' + (it.done ? ' done' : '')}>
              <button className="fig" onClick={() => onDetail(ex)} aria-label={`${t('howTo')} : ${tx(ex.name)}`}><Figure ex={ex} play={!it.done} label="" /></button>
              <div>
                <strong>{tx(ex.name)}</strong>
                <small>{it.sets} × {it.amount}{ex.timed ? ' s' : ''} · {t('restTime').toLowerCase()} {it.rest} s</small>
                <span className="acts">
                  {!w.done_at && <button className="btn small" onClick={() => setSwap(i)}><Icon name="swap" />{t('swap')}</button>}
                  {ex.timed && !w.done_at && (
                    <button className="btn small" aria-label={t('useTimer')}
                      onClick={() => (onClose(), openTimer({ sets: it.sets, work: it.amount, rest: it.rest, label: tx(ex.name) }))}><Icon name="timer" /></button>
                  )}
                </span>
              </div>
              <input type="checkbox" className="tickbox" aria-label={tx(ex.name)} checked={it.done} disabled={!!w.done_at}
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
          <Tiles list={alternatives(current)} onPick={(e) => {
            // D'un exercice tenu à un exercice compté, la quantité n'a plus le même sens : on reprend la valeur proposée.
            const amount = !!e.timed === !!current.timed ? items[swap!].amount : e.amount;
            void change(items.map((x, j) => (j === swap ? { ...x, ex: e.id, amount, done: false } : x)));
            setSwap(null);
          }} />
        </Sheet>
      )}
    </Sheet>
  );
}

function Editor({ draft, onClose }: { draft: Draft; onClose(): void }) {
  const { api, t, tx, run, toast } = useApp();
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
          const ex = getExercise(it.ex);
          if (!ex) return null;
          return (
            <li key={it.ex + i} className="card edit">
              <span className="fig"><Figure ex={ex} play={false} label="" /></span>
              <strong>{tx(ex.name)}</strong>
              <button className="round" aria-label={`${t('remove')} : ${tx(ex.name)}`} onClick={() => set({ items: d.items.filter((_, j) => j !== i) })}><Icon name="close" /></button>
              <div className="three">
                <Count label={t('sets')} value={it.sets} max={20} onChange={(sets) => setItem(i, { sets })} />
                <Count label={t(ex.timed ? 'seconds' : 'reps')} value={it.amount} max={3600} onChange={(amount) => setItem(i, { amount })} />
                <Count label={t('rest')} value={it.rest} min={0} max={900} onChange={(rest) => setItem(i, { rest })} />
              </div>
            </li>
          );
        })}
      </ul>
      <button className="btn" onClick={() => setPicking(true)}><Icon name="plus" />{t('addExercises')}</button>
      <button className="btn primary" onClick={save}>{t('save')}</button>
      {picking && (
        <Sheet title={t('chooseExercises')} onClose={() => setPicking(false)}>
          <Library selected={d.items.map((i) => i.ex)} onPick={(e) =>
            set({ items: d.items.some((i) => i.ex === e.id) ? d.items.filter((i) => i.ex !== e.id) : [...d.items, toItem(e)] })} />
          <button className="btn primary stick" onClick={() => setPicking(false)}>{t('add')} ({d.items.length})</button>
        </Sheet>
      )}
    </Sheet>
  );
}

/** Nombre entier : le champ peut être vidé pendant la saisie, la dernière valeur correcte est gardée. */
function Count({ label, value, onChange, min = 1, max }: { label: string; value: number; onChange(n: number): void; min?: number; max: number }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <Field label={label}>
      <span onBlur={() => setText(String(value))}>
        <NumInput value={text} onChange={(v) => {
          setText(v);
          const n = num(v);
          if (Number.isInteger(n) && n >= min && n <= max) onChange(n);
        }} />
      </span>
    </Field>
  );
}
