import { useState, type FormEvent } from 'react';
import { useApp } from '../app';
import { EXERCISES } from '../exercises/data';
import { Figure } from '../exercises/Figure';
import type { Key } from '../i18n';
import { errorKey } from '../Root';
import { Field, Segments } from '../ui';

const HERO = EXERCISES.find((e) => e.id === 'jacks')!;

export function Auth({ onDone }: { onDone(): Promise<void> }) {
  const { api, t, lang, setLang } = useApp();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [error, setError] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);

  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onDone();
    } catch (e) {
      setError(errorKey(e));
      setBusy(false);
    }
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? '');
    void act(() =>
      mode === 'in'
        ? api.signIn(v('email').trim(), v('password'))
        : api.signUp({ name: v('name').trim(), email: v('email').trim(), password: v('password'), code: v('code').trim() }),
    );
  };

  return (
    <main className="auth">
      <div className="hero">
        <Figure ex={HERO} label="" />
        <h1>SportPotes</h1>
        <p>{t('tagline')}</p>
      </div>
      {api.mode === 'demo' ? (
        <div className="stack">
          <p>{t('demoIntro')}</p>
          <button className="btn primary" disabled={busy} onClick={() => act(() => api.signIn('', ''))}>{t('tryDemo')}</button>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          {mode === 'up' && (
            <Field label={t('firstName')}><input name="name" required maxLength={30} autoComplete="nickname" /></Field>
          )}
          <Field label={t('email')}><input name="email" type="email" required autoComplete="email" /></Field>
          <Field label={t('password')} hint={mode === 'up' ? t('passwordHint') : undefined}>
            <input name="password" type="password" required minLength={mode === 'up' ? 8 : undefined} maxLength={72}
              autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
          </Field>
          {mode === 'up' && (
            <Field label={t('inviteCode')} hint={t('inviteHint')}>
              <input name="code" required autoCapitalize="characters" autoComplete="off" maxLength={20} />
            </Field>
          )}
          {error && <p className="error" role="alert">{t(error)}</p>}
          <button className="btn primary" disabled={busy}>{t(mode === 'in' ? 'signIn' : 'signUp')}</button>
          <button type="button" className="btn quiet" onClick={() => (setMode(mode === 'in' ? 'up' : 'in'), setError(null))}>
            {t(mode === 'in' ? 'noAccount' : 'haveAccount')}
          </button>
          {mode === 'in' && <small>{t('forgot')}</small>}
        </form>
      )}
      <Segments label={t('language')} value={lang} onChange={setLang} options={[['fr', 'Français'], ['en', 'English']]} />
    </main>
  );
}
