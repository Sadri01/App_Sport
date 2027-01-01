import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ApiError, type Api, type Snapshot } from './api/types';
import { AppContext, type App, type Tab, type Theme, type TimerPreset } from './app';
import { translate, type Key, type Lang } from './i18n';
import { bodyScore } from './lib/body';
import { applyPalette } from './palettes';
import { storage } from './lib/storage';
import { Auth } from './pages/Auth';
import { Challenges } from './pages/Challenges';
import { Home } from './pages/Home';
import { Settings } from './pages/Settings';
import { Timer } from './pages/Timer';
import { Training } from './pages/Training';
import { Icon } from './ui';

const TABS: Tab[] = ['home', 'training', 'timer', 'challenges', 'settings'];

export const errorKey = (e: unknown): Key => `e_${e instanceof ApiError ? e.code : 'unknown'}`;

export function sessionsLast28(snap: Snapshot): number {
  const since = Date.now() - 28 * 86_400_000;
  return snap.workouts.filter((w) => w.done_at && Date.parse(w.done_at) > since).length;
}

export function Root({ api }: { api: Api }) {
  const [lang, setLangState] = useState<Lang>(
    () => (storage.get('lang') as Lang | null) ?? (navigator.language.startsWith('en') ? 'en' : 'fr'),
  );
  const [theme, setThemeState] = useState<Theme>(() => (storage.get('theme') as Theme | null) ?? 'auto');
  const [palette, setPaletteState] = useState(() => storage.get('palette') ?? 'foret');
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'error'>('loading');
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [error, setError] = useState<Key>('e_unknown');
  const [tab, setTab] = useState<Tab>('home');
  const [preset, setPreset] = useState<TimerPreset | null>(null);
  const [message, setMessage] = useState<{ text: string; n: number } | null>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const loadId = useRef(0);

  const t = useCallback((k: Key) => translate(lang, k), [lang]);
  const toast = useCallback((text: string) => setMessage((m) => ({ text, n: (m?.n ?? 0) + 1 })), []);

  useEffect(() => {
    document.documentElement.lang = lang;
    if (theme === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [lang, theme]);

  useLayoutEffect(() => applyPalette(palette), [palette]);

  // Le message passe par un « popover » pour rester visible au-dessus des fenêtres ouvertes.
  useEffect(() => {
    const el = toastRef.current;
    if (!message || !el) return;
    el.hidePopover?.();
    el.showPopover?.();
    const id = setTimeout(() => (el.hidePopover?.(), setMessage(null)), 3500);
    return () => clearTimeout(id);
  }, [message]);

  const reload = useCallback(async () => {
    const id = ++loadId.current;
    const next = await api.load();
    if (id === loadId.current) setSnap(next); // une réponse plus récente a pu arriver entre-temps
  }, [api]);

  const enter = useCallback(async () => {
    try {
      if (!(await api.signedIn())) return setState('out');
      await reload();
      setState('in');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'bad_login') return setState('out');
      setError(errorKey(e));
      setState('error');
    }
  }, [api, reload]);
  useEffect(() => void enter(), [enter]);

  // Voir l'avancée des amis en revenant sur l'application, puis chaque minute.
  useEffect(() => {
    if (state !== 'in' || api.mode === 'demo') return;
    const refresh = () => void (document.visibilityState === 'visible' && reload().catch(() => {}));
    document.addEventListener('visibilitychange', refresh);
    const id = setInterval(refresh, 60_000);
    return () => (document.removeEventListener('visibilitychange', refresh), clearInterval(id));
  }, [state, api, reload]);

  const run = useCallback<App['run']>(
    async (action, done) => {
      try {
        await action();
        await reload();
        if (done) toast(translate(lang, done));
        return true;
      } catch (e) {
        toast(translate(lang, errorKey(e)));
        return false;
      }
    },
    [reload, toast, lang],
  );

  // Garde la note partagée à jour quand la personne a choisi de la montrer.
  useEffect(() => {
    if (!snap?.me.active || !snap.me.share_score || !snap.measurement) return;
    const score = bodyScore(snap.measurement, sessionsLast28(snap)).score;
    if (score !== snap.me.body_score) api.updateProfile({ body_score: score }).then(reload).catch(() => {});
  }, [snap, api, reload]);

  const signOut = useCallback(async () => {
    await api.signOut().catch(() => {});
    loadId.current++;
    setSnap(null);
    setTab('home');
    setState('out');
  }, [api]);

  const app = useMemo<App>(
    () => ({
      api,
      snap: snap!,
      lang,
      theme,
      palette,
      t,
      tx: (p) => p[lang === 'fr' ? 0 : 1],
      run,
      toast,
      signOut,
      setLang: (l) => (storage.set('lang', l), setLangState(l)),
      setTheme: (v) => (storage.set('theme', v), setThemeState(v)),
      setPalette: (v) => (storage.set('palette', v), setPaletteState(v)),
      go: (x) => (setTab(x), window.scrollTo(0, 0)),
      openTimer: (p) => (setPreset(p), setTab('timer'), window.scrollTo(0, 0)),
    }),
    [api, snap, lang, theme, palette, t, run, toast, signOut],
  );

  return (
    <AppContext.Provider value={app}>
      {state === 'loading' && <main className="center">{t('loading')}</main>}
      {state === 'error' && (
        <main className="center">
          <p>{t(error)}</p>
          <button className="btn" onClick={() => (setState('loading'), void enter())}>{t('retry')}</button>
        </main>
      )}
      {state === 'out' && <Auth onDone={enter} />}
      {state === 'in' && snap && !snap.me.active && (
        <main className="center">
          <h1>{t('suspended')}</h1>
          <p>{t('suspendedHint')}</p>
          <button className="btn" onClick={signOut}>{t('signOut')}</button>
        </main>
      )}
      {state === 'in' && snap?.me.active && (
        <>
          {api.mode === 'demo' && <p className="demo">{t('demoBanner')}</p>}
          <main className="page">
            {tab === 'home' && <Home />}
            {tab === 'training' && <Training />}
            {/* Le minuteur reste en place pour continuer à tourner quand on change d'onglet. */}
            <div hidden={tab !== 'timer'}><Timer preset={preset} /></div>
            {tab === 'challenges' && <Challenges />}
            {tab === 'settings' && <Settings />}
          </main>
          <nav className="tabs" aria-label="Navigation">
            {TABS.map((x) => (
              <button key={x} aria-current={tab === x ? 'page' : undefined} onClick={() => app.go(x)}>
                <Icon name={x} />
                <span>{t(x)}</span>
              </button>
            ))}
          </nav>
        </>
      )}
      <div ref={toastRef} className="toast" popover="manual" role="status">{message?.text}</div>
    </AppContext.Provider>
  );
}
