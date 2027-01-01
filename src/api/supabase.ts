import { createClient, type AuthError, type PostgrestError } from '@supabase/supabase-js';
import { dayKey, sortWorkouts } from '../lib/dates';
import { ApiError, type AdminUser, type Api, type ErrorCode, type Profile } from './types';

function fail(e: AuthError | PostgrestError): never {
  const code = (e as { code?: string }).code ?? '';
  const msg = e.message ?? '';
  const has = (s: string) => code === s || msg.includes(s);
  let out: ErrorCode = 'unknown';
  if (has('invalid_credentials') || has('Invalid login credentials')) out = 'bad_login';
  else if (has('invalid_invite_code')) out = 'bad_invite';
  else if (has('user_already_exists') || has('email_exists')) out = 'email_taken';
  else if (has('weak_password')) out = 'weak_password';
  else if (has('last_admin')) out = 'last_admin';
  else if (code.startsWith('over_') || (e as { status?: number }).status === 429) out = 'too_many';
  else if (/fetch|network|load failed/i.test(msg)) out = 'network';
  throw new ApiError(out, msg);
}

export function createSupabaseApi(url: string, key: string): Api {
  const db = createClient(url, key);

  async function run<T>(q: PromiseLike<{ data: T; error: PostgrestError | null }>): Promise<NonNullable<T>> {
    const { data, error } = await q;
    if (error) fail(error);
    return data as NonNullable<T>;
  }
  /** Lit toutes les lignes, par pages de 1000 (limite de Supabase par demande). */
  async function pages<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>): Promise<T[]> {
    const list: T[] = [];
    for (;;) {
      const part = (await run(q(list.length, list.length + 999))) as T[];
      list.push(...part);
      if (part.length < 1000) return list;
    }
  }
  async function session() {
    const { data, error } = await db.auth.getSession();
    if (error) fail(error);
    return data.session;
  }
  async function user() {
    const s = await session();
    if (!s) throw new ApiError('bad_login');
    return s.user;
  }

  return {
    mode: 'live',
    async signedIn() {
      return !!(await session());
    },
    async signIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) fail(error);
    },
    async signUp({ name, email, password, code }) {
      if (!(await run(db.rpc('check_invite', { code })))) throw new ApiError('bad_invite');
      const { data, error } = await db.auth.signUp({ email, password, options: { data: { name, invite_code: code } } });
      if (error) fail(error);
      if (!data.session) throw new ApiError('confirm_email');
    },
    async signOut() {
      // « local » : déconnecte ce téléphone même si le réseau est coupé.
      await db.auth.signOut({ scope: 'local' });
    },
    async changePassword(current, next) {
      const email = (await user()).email!;
      const check = await db.auth.signInWithPassword({ email, password: current });
      if (check.error) {
        try {
          fail(check.error);
        } catch (e) {
          throw e instanceof ApiError && e.code === 'bad_login' ? new ApiError('wrong_password') : e;
        }
      }
      const { error } = await db.auth.updateUser({ password: next, current_password: current } as { password: string });
      if (error) fail(error);
    },
    async deleteAccount() {
      await run(db.rpc('delete_my_account'));
      await db.auth.signOut({ scope: 'local' });
    },
    async load() {
      const u = await user();
      // Un défi peut durer un an : on remonte assez loin pour ceux qui viennent de finir.
      const entriesSince = new Date(Date.now() - 490 * 86_400_000).toISOString();
      const since = new Date(Date.now() - 120 * 86_400_000);
      const [profiles, measurement, goals, goalLogs, workouts, customs, challenges, members, entries, cheers, stats, config] =
        await Promise.all([
          run(db.from('profiles').select('id,name,emoji,role,active,share_score,body_score').order('created_at')),
          db.from('measurements').select('height_cm,weight_kg,birth_year,sex,body_fat').maybeSingle()
            .then((r) => (r.error ? fail(r.error) : r.data)),
          run(db.from('goals').select('*').order('created_at')),
          run(db.from('goal_logs').select('goal_id,day,value').order('day', { ascending: false }).limit(1000)),
          run(db.from('workouts').select('*').order('day', { ascending: false }).limit(1000)),
          run(db.from('custom_exercises').select('id,name,emoji,unit,archived').order('created_at')),
          run(db.from('challenges').select('*').gte('ends_on', dayKey(since)).order('ends_on')),
          run(db.from('challenge_members').select('*')),
          pages((a, b) => db.from('challenge_entries').select('*').gte('created_at', entriesSince).order('created_at').order('id').range(a, b)),
          run(db.from('cheers').select('*').gte('day', dayKey(new Date(Date.now() - 7 * 86_400_000)))),
          run(db.rpc('week_stats')),
          db.from('app_config').select('invite_code').maybeSingle().then((r) => (r.error ? fail(r.error) : r.data)),
        ]);
      const me = (profiles as Profile[]).find((p) => p.id === u.id);
      if (!me) throw new ApiError('bad_login');
      return {
        me,
        email: u.email ?? '',
        measurement,
        profiles,
        goals,
        goalLogs: [...goalLogs].reverse(),
        workouts: sortWorkouts(workouts),
        customs,
        challenges,
        members,
        entries,
        cheers,
        week: Object.fromEntries((stats as { user_id: string; sessions: number }[]).map((s) => [s.user_id, s.sessions])),
        inviteCode: config?.invite_code ?? '',
      };
    },
    async updateProfile(patch) {
      await run(db.from('profiles').update(patch).eq('id', (await user()).id));
    },
    async saveMeasurement(m) {
      await run(db.from('measurements').upsert({ ...m, user_id: (await user()).id, updated_at: new Date().toISOString() }));
    },
    async addGoal(g) {
      const row = await run(db.from('goals').insert(g).select('id').single());
      await run(db.from('goal_logs').insert({ goal_id: row.id, day: dayKey(), value: g.current_value }));
    },
    async updateGoal(id, g) {
      await run(db.from('goals').update(g).eq('id', id));
    },
    async logGoal(id, value) {
      await run(db.from('goal_logs').upsert({ goal_id: id, day: dayKey(), value }));
      await run(db.from('goals').update({ current_value: value }).eq('id', id));
    },
    async deleteGoal(id) {
      await run(db.from('goals').delete().eq('id', id));
    },
    async addWorkout(w) {
      await run(db.from('workouts').insert(w));
    },
    async updateWorkout(id, w) {
      await run(db.from('workouts').update(w).eq('id', id));
    },
    async deleteWorkout(id) {
      await run(db.from('workouts').delete().eq('id', id));
    },
    async addCustom(c) {
      await run(db.from('custom_exercises').insert(c));
    },
    async archiveCustom(id) {
      await run(db.from('custom_exercises').update({ archived: true }).eq('id', id));
    },
    async addChallenge(c) {
      const row = await run(db.from('challenges').insert(c).select('id').single());
      await this.answerChallenge(row.id, 'accepted');
    },
    async updateChallenge(id, c) {
      await run(db.from('challenges').update(c).eq('id', id));
    },
    async deleteChallenge(id) {
      await run(db.from('challenges').delete().eq('id', id));
    },
    async answerChallenge(id, status) {
      await run(db.from('challenge_members').upsert({ challenge_id: id, user_id: (await user()).id, status }));
    },
    async addEntry(challenge_id, amount) {
      await run(db.from('challenge_entries').insert({ challenge_id, amount }));
    },
    async deleteEntry(id) {
      await run(db.from('challenge_entries').delete().eq('id', id));
    },
    async cheer(to_user) {
      const { error } = await db.from('cheers').insert({ to_user, day: dayKey() });
      if (error && error.code !== '23505') fail(error); // déjà encouragé aujourd'hui
    },
    async adminUsers() {
      const [emails, profiles] = await Promise.all([
        run(db.rpc('admin_list_users')),
        run(db.from('profiles').select('*').order('created_at')),
      ]);
      const list = emails as { id: string; email: string; last_sign_in_at: string | null }[];
      return (profiles as Profile[]).map((p): AdminUser => {
        const e = list.find((x) => x.id === p.id);
        return { ...p, email: e?.email ?? '', last_sign_in_at: e?.last_sign_in_at ?? null };
      });
    },
    async adminUpdate(id, p) {
      await run(db.rpc('admin_update_user', { target: id, new_name: p.name, new_role: p.role, new_active: p.active }));
    },
    async adminResetPassword(id, password) {
      await run(db.rpc('admin_reset_password', { target: id, new_password: password }));
    },
    async adminDelete(id) {
      await run(db.rpc('admin_delete_user', { target: id }));
    },
    async adminNewCode() {
      await run(db.rpc('admin_new_invite_code'));
    },
  };
}
