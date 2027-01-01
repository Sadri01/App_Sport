import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, type TimerPreset } from '../app';
import { buildPhases, formatSecs, phaseAt } from '../lib/timer';
import { storage } from '../lib/storage';
import { Stepper, Switch } from '../ui';

type Config = { sets: number; work: number; rest: number };
const readConfig = (): Config => {
  try {
    const c = JSON.parse(storage.get('timer') ?? '');
    if ([c.sets, c.work, c.rest].every(Number.isFinite)) return c;
  } catch {
    /* valeur par défaut */
  }
  return { sets: 3, work: 45, rest: 30 };
};

// Un seul contexte audio, débloqué par l'appui sur « Démarrer » (exigé par iPhone).
let audio: AudioContext | null = null;
function unlockAudio() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    /* pas de son sur cet appareil */
  }
}
function beep(freq: number, secs: number) {
  if (!audio || audio.state !== 'running') return;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.25, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + secs);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + secs);
}

export function Timer({ preset }: { preset: TimerPreset | null }) {
  const { t } = useApp();
  const [cfg, setCfg] = useState(readConfig);
  const [label, setLabel] = useState('');
  const [sound, setSound] = useState(() => storage.get('sound') !== 'off');
  // « base » : secondes déjà écoulées ; « since » : heure du dernier départ, null si en pause.
  const [clock, setClock] = useState<{ base: number; since: number | null } | null>(null);
  const [now, setNow] = useState(0);
  const last = useRef({ index: -1, sec: -1 });
  const phases = useMemo(() => buildPhases(cfg), [cfg]);

  useEffect(() => {
    if (!preset) return;
    setCfg({ sets: preset.sets, work: preset.work, rest: preset.rest });
    setLabel(preset.label);
    setClock(null);
  }, [preset]);

  const update = (c: Partial<Config>) => {
    const next = { ...cfg, ...c };
    setCfg(next);
    setLabel('');
    storage.set('timer', JSON.stringify(next));
  };

  const running = clock?.since != null;
  const elapsed = clock ? clock.base + (clock.since === null ? 0 : Math.max(0, now - clock.since) / 1000) : 0;
  const at = clock ? phaseAt(phases, elapsed) : null;
  const finished = !!clock && !at;
  const active = running && !finished;

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [active]);

  // Garde l'écran allumé pendant l'effort ; à redemander quand on revient sur l'application.
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const ask = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => (stopped ? void l.release() : void (lock = l))).catch(() => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release();
    };
  }, [active]);

  const index = at?.index ?? -1;
  const secLeft = at ? Math.ceil(at.remaining) : 0;
  useEffect(() => {
    if (!running) return;
    const prev = last.current;
    last.current = { index, sec: secLeft };
    if (prev.index === index && prev.sec === secLeft) return;
    if (prev.index !== index) {
      if (finished) {
        if (sound) [0, 180, 360].forEach((d) => setTimeout(() => beep(1046, 0.4), d));
        navigator.vibrate?.([200, 100, 200, 100, 400]);
      } else if (prev.index !== -1) {
        if (sound) beep(phases[index].kind === 'work' ? 988 : 523, 0.5);
        navigator.vibrate?.(300);
      }
    } else if (secLeft <= 3 && sound) beep(660, 0.12);
  }, [index, secLeft, running, finished, sound, phases]);

  const begin = () => {
    unlockAudio();
    last.current = { index: -1, sec: -1 };
    const n = Date.now();
    setNow(n);
    setClock({ base: 0, since: n });
  };
  const toggle = () => {
    unlockAudio();
    const n = Date.now();
    setNow(n);
    setClock(running ? { base: elapsed, since: null } : { base: elapsed, since: n });
  };
  const skip = () => {
    if (!at) return;
    const n = Date.now();
    const p = phases[at.index];
    setNow(n);
    setClock({ base: p.start + p.secs, since: running ? n : null });
  };

  if (!clock) {
    const fmt = formatSecs;
    const end = phases[phases.length - 1];
    return (
      <>
        <h1>{label || t('timer')}</h1>
        <div className="card steppers">
          <Stepper label={t('sets')} value={cfg.sets} min={1} max={30} set={(sets) => update({ sets })} />
          <Stepper label={t('workTime')} value={cfg.work} min={5} max={3600} step={cfg.work >= 120 ? 15 : 5} format={fmt} set={(work) => update({ work })} />
          <Stepper label={t('restTime')} value={cfg.rest} min={0} max={900} step={5} format={fmt} set={(rest) => update({ rest })} />
        </div>
        <p className="total">{t('total')} <b>{formatSecs(end.start + end.secs)}</b></p>
        <button className="btn primary huge" onClick={begin}>{t('go')}</button>
        <Switch label={t('sound')} checked={sound} onChange={(v) => (setSound(v), storage.set('sound', v ? 'on' : 'off'))} />
        <p className="hint">{t('keepOpen')}</p>
      </>
    );
  }

  const phase = at ? phases[at.index] : null;
  const R = 130;
  const C = 2 * Math.PI * R;
  const part = at && phase ? at.remaining / phase.secs : 0;
  return (
    <div className={'clock ' + (phase?.kind ?? 'end')}>
      <h1>{label || t('timer')}</h1>
      <div className="ring">
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <circle cx="150" cy="150" r={R} />
          <circle cx="150" cy="150" r={R} className="on" strokeDasharray={C} strokeDashoffset={C * (1 - part)} />
        </svg>
        <div>
          <p aria-live="assertive">{phase ? t(phase.kind === 'work' ? 'workTime' : phase.kind === 'rest' ? 'restTime' : 'prep') : t('finished')}</p>
          {phase && <b role="timer">{formatSecs(at!.remaining)}</b>}
          {phase && <span>{t('set')} {phase.set} / {cfg.sets}</span>}
        </div>
      </div>
      <div className="dots" aria-hidden="true">
        {Array.from({ length: cfg.sets }, (_, i) => (
          <i key={i} className={!phase || i + 1 < phase.set || (i + 1 === phase.set && phase.kind === 'rest') ? 'on' : i + 1 === phase.set && phase.kind === 'work' ? 'now' : ''} />
        ))}
      </div>
      {finished ? (
        <button className="btn primary huge" onClick={begin}>{t('again')}</button>
      ) : (
        <button className="btn primary huge" onClick={toggle}>{t(running ? 'pause' : 'resume')}</button>
      )}
      <div className="two">
        <button className="btn" onClick={() => setClock(null)}>{t(finished ? 'close' : 'stop')}</button>
        {!finished && <button className="btn" onClick={skip}>{t('skip')}</button>}
      </div>
    </div>
  );
}
