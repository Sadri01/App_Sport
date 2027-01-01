import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AdminUser } from '../api/types';
import { useApp } from '../app';
import { PALETTES } from '../palettes';
import { ConfirmButton, Field, Icon, Segments, Sheet, Switch } from '../ui';

const EMOJIS = ['💪', '🦁', '🦊', '🐻', '🐼', '🐯', '🐺', '🦅', '🐬', '🐢', '🦄', '🐲', '🔥', '⚡', '🚀', '🌟'];

export function Settings() {
  const { snap, api, t, run, tx, lang, setLang, theme, setTheme, palette, setPalette, signOut, toast } = useApp();
  const { me } = snap;
  const [sheet, setSheet] = useState<'password' | 'admin' | null>(null);
  const [name, setName] = useState(me.name);
  const invite = async () => {
    const text = `${t('shareMessage')} ${snap.inviteCode}\n${location.href.split(/[?#]/)[0]}`;
    try {
      if (navigator.share) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      toast(t('copied'));
    } catch {
      /* partage annulé : le code reste affiché */
    }
  };
  return (
    <>
      <h1>{t('settings')}</h1>
      <section className="card">
        <h2>{t('profile')}</h2>
        <small>{snap.email}{me.role === 'admin' && ` · ${t('administrator')}`}</small>
        <Field label={t('firstName')}>
          <span className="inline">
            <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
            <button className="btn" disabled={!name.trim() || name.trim() === me.name} onClick={() => run(() => api.updateProfile({ name: name.trim() }), 'saved')}>{t('save')}</button>
          </span>
        </Field>
        <div className="emojis" role="group" aria-label={t('avatar')}>
          {EMOJIS.map((e) => <button key={e} aria-pressed={e === me.emoji} onClick={() => run(() => api.updateProfile({ emoji: e }))}>{e}</button>)}
        </div>
      </section>

      <section className="card">
        <h2>{t('display')}</h2>
        <Segments label={t('display')} value={theme} onChange={setTheme} options={[['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]]} />
        <h2>{t('colors')}</h2>
        <p className="hint">{t('colorsHint')}</p>
        <div className="palettes" role="group" aria-label={t('colors')}>
          {PALETTES.map((p) => (
            <button key={p.id} aria-pressed={palette === p.id} onClick={() => setPalette(p.id)}>
              <span aria-hidden="true">{[p.light.main, p.light.top, p.light.hot, p.light.bg].map((c, i) => <i key={i} style={{ background: c }} />)}</span>
              {tx(p.name)}
            </button>
          ))}
        </div>
        <h2>{t('language')}</h2>
        <Segments label={t('language')} value={lang} onChange={setLang} options={[['fr', 'Français'], ['en', 'English']]} />
      </section>

      <section className="card">
        <h2>{t('privacy')}</h2>
        <Switch label={t('shareScore')} hint={t('shareScoreHint')} checked={me.share_score}
          onChange={(v) => run(() => api.updateProfile(v ? { share_score: true } : { share_score: false, body_score: null }))} />
      </section>

      <section className="card">
        <h2>{t('invite')}</h2>
        <p>{t('inviteText')} <b className="code">{snap.inviteCode}</b></p>
        <button className="btn" onClick={invite}>{t('shareInvite')}</button>
      </section>

      {me.role === 'admin' && (
        <button className="card link" onClick={() => setSheet('admin')}>
          <span><strong>{t('admin')}</strong><small>{t('adminHint')}</small></span><Icon name="next" />
        </button>
      )}
      <button className="card link" onClick={() => setSheet('password')}><strong>{t('changePassword')}</strong><Icon name="next" /></button>
      <details className="card">
        <summary>{t('install')}</summary>
        <p>{t('installText')}</p>
      </details>

      <button className="btn" onClick={signOut}>{t('signOut')}</button>
      <ConfirmButton onConfirm={async () => (await run0(() => api.deleteAccount())) && signOut()}>{t('deleteAccount')}</ConfirmButton>

      {sheet === 'password' && <Password onClose={() => setSheet(null)} />}
      {sheet === 'admin' && <Admin onClose={() => setSheet(null)} />}
    </>
  );

  /** Comme run, mais le compte n'existe plus ensuite : l'échec du rechargement est normal. */
  async function run0(fn: () => Promise<void>) {
    let deleted = false;
    const ok = await run(async () => {
      await fn();
      deleted = true;
    });
    return ok || deleted;
  }
}

function Password({ onClose }: { onClose(): void }) {
  const { api, t, run } = useApp();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (await run(() => api.changePassword(String(f.get('current')), String(f.get('next'))), 'saved')) onClose();
  };
  return (
    <Sheet title={t('changePassword')} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <Field label={t('currentPassword')}><input name="current" type="password" required autoComplete="current-password" /></Field>
        <Field label={t('newPassword')} hint={t('passwordHint')}><input name="next" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></Field>
        <button className="btn primary">{t('save')}</button>
      </form>
    </Sheet>
  );
}

function Admin({ onClose }: { onClose(): void }) {
  const { api, snap, t, run } = useApp();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => setUsers(await api.adminUsers()), [api]);
  useEffect(() => void run(load), [run, load]);
  const act = (fn: () => Promise<void>) => run(async () => (await fn(), await load()), 'saved');
  const user = users?.find((u) => u.id === open);
  return (
    <Sheet title={t('admin')} onClose={onClose}>
      {!users && <p>{t('loading')}</p>}
      <div className="list">
        {users?.map((u) => (
          <button key={u.id} className="card link" onClick={() => setOpen(u.id)}>
            <span><strong>{u.emoji} {u.name}</strong><small>{u.email}</small></span>
            {u.role === 'admin' && <span className="tag">{t('administrator')}</span>}
            {!u.active && <span className="tag hot">{t('suspendedTag')}</span>}
            <Icon name="next" />
          </button>
        ))}
      </div>
      <p>{t('inviteCode')} : <b className="code">{snap.inviteCode}</b></p>
      <ConfirmButton onConfirm={() => act(() => api.adminNewCode())}>{t('newCode')}</ConfirmButton>
      {user && <UserSheet key={user.id} u={user} act={act} onClose={() => setOpen(null)} />}
    </Sheet>
  );
}

function UserSheet({ u, act, onClose }: { u: AdminUser; act(fn: () => Promise<void>): Promise<boolean>; onClose(): void }) {
  const { api, snap, t } = useApp();
  const [name, setName] = useState(u.name);
  const [pw, setPw] = useState('');
  const patch = (p: Partial<AdminUser>) => act(() => api.adminUpdate(u.id, { name: u.name, role: u.role, active: u.active, ...p }));
  return (
    <Sheet title={u.name} onClose={onClose}>
      <p className="hint">{u.email}</p>
      <Field label={t('firstName')}>
        <span className="inline">
          <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
          <button className="btn" disabled={!name.trim() || name.trim() === u.name} onClick={() => patch({ name: name.trim() })}>{t('save')}</button>
        </span>
      </Field>
      <Switch label={t('accountActive')} hint={t('accountActiveHint')} checked={u.active} onChange={(active) => patch({ active })} />
      <Switch label={t('makeAdmin')} checked={u.role === 'admin'} onChange={(v) => patch({ role: v ? 'admin' : 'member' })} />
      {u.id !== snap.me.id && (
        <>
          <Field label={t('tempPassword')} hint={t('tempPasswordHint')}>
            <input value={pw} maxLength={72} autoCapitalize="none" autoComplete="off" spellCheck={false} onChange={(e) => setPw(e.target.value)} />
          </Field>
          <button className="btn" disabled={pw.length < 8} onClick={async () => (await act(() => api.adminResetPassword(u.id, pw))) && setPw('')}>{t('setPassword')}</button>
          <ConfirmButton onConfirm={async () => (await act(() => api.adminDelete(u.id))) && onClose()}>{t('deleteUser')}</ConfirmButton>
        </>
      )}
    </Sheet>
  );
}
