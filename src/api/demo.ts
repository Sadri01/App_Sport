import { addDays, dayKey, periodEnd, sortWorkouts } from '../lib/dates';
import { storage } from '../lib/storage';
import {
  ApiError, type Api, type Challenge, type ChallengeEntry, type ChallengeMember, type Cheer, type Custom, type Goal, type GoalLog,
  type Measurement, type Profile, type Workout,
} from './types';

// Mode démonstration : amis fictifs, tout reste sur ce téléphone, rien n'est envoyé.
const KEY = 'sportpotes-demo-v1';
const ME = 'me';
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

interface Db {
  signedIn: boolean;
  email: string;
  profiles: Profile[];
  measurement: Measurement | null;
  goals: Goal[];
  /** Absent des démos enregistrées avant le suivi des objectifs */
  goalLogs?: GoalLog[];
  workouts: Workout[];
  /** Absent des démos enregistrées avant l'ajout des charges */
  customs?: Custom[];
  challenges: Challenge[];
  freeChallenges?: boolean;
  members: ChallengeMember[];
  entries: ChallengeEntry[];
  cheers: Cheer[];
  friendWeek: Record<string, number>;
  inviteCode: string;
}

/** Six mois de séances fictives pour montrer les courbes de progression. */
function history(): Workout[] {
  const list: Workout[] = [];
  for (let week = 26; week >= 2; week--) {
    const ago = week * 7;
    const k = (26 - week) / 24;
    const wobble = [0, 1, 0, -1][week % 4];
    const round = (n: number) => Math.round(n / 2.5) * 2.5;
    list.push({
      id: uid(), title: 'Salle', day: addDays(dayKey(), -ago), at_time: null, done_at: new Date(Date.now() - ago * 86_400_000).toISOString(),
      items: [
        { ex: 'benchpress', sets: 4, amount: 8, rest: 90, weight: round(40 + 22 * k + 2.5 * wobble), done: true },
        { ex: 'legpress', sets: 4, amount: 10, rest: 90, weight: round(80 + 55 * Math.sqrt(k) + 5 * wobble), done: true },
        { ex: 'latpull', sets: 3, amount: 12, rest: 60, weight: round(35 + 17 * k), done: true },
        { ex: 'plank', sets: 3, amount: 30 + Math.round(k * 9) * 5, rest: 45, done: true },
      ],
    });
  }
  return list;
}
const sampleCustom = (): Custom[] => [{ id: 'demo-tennis', name: 'Tennis', emoji: '🎾', unit: 'min', archived: false }];

const PLAIN = { mode: 'total' as const, lowest: false, rules: '', stake: '', invited: null };
/** Exemples de défis libres. */
const freeChallenges = (today: string): Challenge[] => [
  {
    ...PLAIN, id: 'c3', creator: 'tom', title: 'Le 5 km le plus rapide', mode: 'best', lowest: true, unit: 'min', target: null, period: 'custom',
    starts_on: today, ends_on: addDays(today, 14), rules: 'Course ou tapis, une seule traite.', stake: 'Le dernier paie les smoothies',
  },
];
const freeMembers = (): ChallengeMember[] => ['tom', 'lea'].map((user_id) => ({ challenge_id: 'c3', user_id, status: 'accepted' }));
const freeEntries = (): ChallengeEntry[] =>
  ([['tom', 27.5], ['lea', 26]] as const).map(([user_id, amount]) => ({ id: uid(), challenge_id: 'c3', user_id, amount, created_at: new Date().toISOString() }));

function seed(): Db {
  const today = dayKey();
  const ago = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
  const person = (id: string, name: string, emoji: string, score: number | null): Profile => ({
    id, name, emoji, role: 'member', active: true, share_score: score !== null, body_score: score,
  });
  const goal = (user_id: string, title: string, unit: string, s: number, c: number, t: number, shared = true): Goal => ({
    id: uid(), user_id, kind: unit === 'kg' ? 'weight' : 'other', title, unit, start_value: s, current_value: c, target_value: t, deadline: addDays(today, 45), shared,
  });
  const challenge = (id: string, creator: string, period: Challenge['period'], c: Partial<Challenge>): Challenge => ({
    ...PLAIN, id, creator, title: '', unit: '', target: null, period, starts_on: today, ends_on: periodEnd(period, today), ...c,
  });
  const entry = (challenge_id: string, user_id: string, amount: number): ChallengeEntry => ({
    id: uid(), challenge_id, user_id, amount, created_at: ago(0),
  });
  const done = (d: number, title: string, ex: string, amount = 12): Workout => ({
    id: uid(), title, day: addDays(today, -d), at_time: null, done_at: ago(d),
    items: [{ ex, sets: 3, amount, rest: 60, done: true }],
  });
  const weight = { ...goal(ME, 'Perdre du poids', 'kg', 85, 78, 75, false), id: 'demo-weight' };
  return {
    signedIn: false,
    email: 'demo@exemple.fr',
    inviteCode: 'DEMO2027',
    profiles: [
      { ...person(ME, 'Moi', '🦁', null), role: 'admin' },
      person('lea', 'Léa', '🦊', 82),
      person('karim', 'Karim', '🐻', null),
      person('tom', 'Tom', '🐼', 71),
    ],
    measurement: { height_cm: 178, weight_kg: 78, birth_year: new Date().getFullYear() - 29, sex: 'm', body_fat: null },
    goalLogs: [85, 84.2, 83.6, 83.9, 82.5, 81.4, 80.8, 81, 79.6, 78.7, 78].map((value, i) => ({
      goal_id: weight.id, day: addDays(today, (i - 10) * 7), value,
    })),
    goals: [
      weight,
      goal(ME, 'Tenir la planche', 's', 30, 75, 120),
      goal(ME, 'Pompes d’affilée', 'pompes', 10, 22, 40),
      goal('lea', 'Courir sans pause', 'km', 2, 6.5, 10),
      goal('karim', 'Tractions d’affilée', 'tractions', 0, 3, 8),
      goal('tom', 'Squats d’affilée', 'squats', 20, 48, 60),
    ],
    customs: sampleCustom(),
    workouts: [
      ...history(),
      done(9, 'Haut du corps', 'pushup'), done(5, 'Jambes', 'squat'), done(2, 'Abdos', 'plank', 75),
      {
        id: uid(), title: 'Séance jambes', day: addDays(today, 1), at_time: '18:30', done_at: null,
        items: [
          { ex: 'squat', sets: 4, amount: 12, rest: 60, done: false },
          { ex: 'lunge', sets: 3, amount: 10, rest: 60, done: false },
          { ex: 'wallsit', sets: 3, amount: 40, rest: 45, done: false },
        ],
      },
    ],
    challenges: [
      challenge('c1', 'lea', 'month', { title: '150 pompes', unit: 'pompes', target: 150 }),
      challenge('c2', 'karim', 'day', { title: '100 squats', unit: 'squats', target: 100 }),
      ...freeChallenges(today),
    ],
    members: [
      { challenge_id: 'c1', user_id: 'lea', status: 'accepted' },
      { challenge_id: 'c1', user_id: 'tom', status: 'accepted' },
      { challenge_id: 'c1', user_id: ME, status: 'accepted' },
      { challenge_id: 'c2', user_id: 'karim', status: 'accepted' },
      ...freeMembers(),
    ],
    entries: [entry('c1', 'lea', 60), entry('c1', 'tom', 35), entry('c1', ME, 45), entry('c2', 'karim', 40), ...freeEntries()],
    cheers: [{ from_user: 'lea', to_user: ME, day: today }],
    friendWeek: { lea: 3, karim: 1, tom: 2 },
  };
}

export function createDemoApi(): Api {
  let db: Db;
  try {
    db = JSON.parse(storage.get(KEY) ?? 'null') ?? seed();
  } catch {
    db = seed();
  }
  // Démo ouverte avant cette version : on garde ce qui a été saisi et on ajoute les nouveaux exemples.
  if (!db.customs) db = { ...db, customs: sampleCustom(), workouts: [...history(), ...db.workouts.filter((w) => !(w.title === 'Abdos' && w.items[0]?.amount === 12))] };
  // Même chose pour le suivi des objectifs : on part de la dernière valeur connue.
  if (!db.goalLogs) {
    db.goals = db.goals.map((g) => ({ ...g, kind: g.kind ?? (/poids|weight|maigr|kilo/i.test(`${g.title} ${g.unit}`) ? 'weight' : 'other') }));
    db.goals = db.goals.map((g) => (g.kind === 'weight' && !g.unit ? { ...g, unit: 'kg' } : g));
    db.goalLogs = db.goals.filter((g) => g.user_id === ME).map((g) => ({ goal_id: g.id, day: dayKey(), value: g.current_value }));
  }
  // Et pour les défis d'avant les règles libres.
  if (db.challenges.some((c) => !c.mode) || !db.freeChallenges) {
    db.challenges = db.challenges.map((c) => (c.mode ? c : { ...c, ...PLAIN, title: `${c.target} ${c.unit}` }));
    if (!db.challenges.some((c) => c.id === 'c3')) {
      db.challenges.push(...freeChallenges(dayKey()));
      db.members.push(...freeMembers());
      db.entries.push(...freeEntries());
    }
    db.freeChallenges = true;
  }
  const log = (goal_id: string, value: number) => {
    const day = dayKey();
    db.goalLogs = [...(db.goalLogs ?? []).filter((l) => l.goal_id !== goal_id || l.day !== day), { goal_id, day, value }];
  };
  const save = () => storage.set(KEY, JSON.stringify(db));
  const patch = <T extends { id: string }>(list: T[], id: string, p: Partial<NoInfer<T>>): T[] =>
    list.map((x) => (x.id === id ? { ...x, ...p } : x));
  const change = async (fn: () => void) => {
    fn();
    save();
  };

  return {
    mode: 'demo',
    signedIn: async () => db.signedIn,
    signIn: () => change(() => void (db.signedIn = true)),
    signUp: ({ name, email }) =>
      change(() => {
        db = { ...seed(), signedIn: true, email };
        db.profiles = patch(db.profiles, ME, { name });
      }),
    signOut: () => change(() => void (db.signedIn = false)),
    changePassword: async () => {},
    deleteAccount: () => change(() => void (db = seed())),
    async load() {
      if (!db.signedIn) throw new ApiError('bad_login');
      const weekAgo = Date.now() - 7 * 86_400_000;
      const mine = db.workouts.filter((w) => w.done_at && Date.parse(w.done_at) > weekAgo).length;
      const { friendWeek, signedIn: _signedIn, ...rest } = structuredClone(db);
      return { ...rest, customs: rest.customs ?? [], goalLogs: rest.goalLogs ?? [], workouts: sortWorkouts(rest.workouts), me: rest.profiles.find((p) => p.id === ME)!, week: { ...friendWeek, [ME]: mine } };
    },
    updateProfile: (p) => change(() => void (db.profiles = patch(db.profiles, ME, p))),
    saveMeasurement: (m) => change(() => void (db.measurement = m)),
    addGoal: (g) =>
      change(() => {
        const id = uid();
        db.goals.push({ ...g, id, user_id: ME });
        log(id, g.current_value);
      }),
    logGoal: (id, value) =>
      change(() => {
        db.goals = patch(db.goals, id, { current_value: value });
        log(id, value);
      }),
    updateGoal: (id, g) => change(() => void (db.goals = patch(db.goals, id, g))),
    deleteGoal: (id) => change(() => void (db.goals = db.goals.filter((g) => g.id !== id))),
    addWorkout: (w) => change(() => void db.workouts.push({ ...w, id: uid() })),
    updateWorkout: (id, w) => change(() => void (db.workouts = patch(db.workouts, id, w))),
    deleteWorkout: (id) => change(() => void (db.workouts = db.workouts.filter((w) => w.id !== id))),
    addCustom: (c) => change(() => void (db.customs = [...(db.customs ?? []), { ...c, id: uid(), archived: false }])),
    archiveCustom: (id) => change(() => void (db.customs = patch(db.customs ?? [], id, { archived: true }))),
    addChallenge: (c) =>
      change(() => {
        const id = uid();
        db.challenges.push({ ...c, id, creator: ME });
        db.members.push({ challenge_id: id, user_id: ME, status: 'accepted' });
      }),
    updateChallenge: (id, c) => change(() => void (db.challenges = patch(db.challenges, id, c))),
    deleteChallenge: (id) =>
      change(() => {
        db.challenges = db.challenges.filter((c) => c.id !== id);
        db.members = db.members.filter((m) => m.challenge_id !== id);
        db.entries = db.entries.filter((e) => e.challenge_id !== id);
      }),
    answerChallenge: (challenge_id, status) =>
      change(() => {
        db.members = db.members.filter((m) => !(m.challenge_id === challenge_id && m.user_id === ME));
        db.members.push({ challenge_id, user_id: ME, status });
      }),
    addEntry: (challenge_id, amount) =>
      change(() => void db.entries.push({ id: uid(), challenge_id, user_id: ME, amount, created_at: new Date().toISOString() })),
    deleteEntry: (id) => change(() => void (db.entries = db.entries.filter((e) => e.id !== id))),
    cheer: (to_user) => change(() => void db.cheers.push({ from_user: ME, to_user, day: dayKey() })),
    adminUsers: async () =>
      db.profiles.map((p) => ({
        ...p, email: p.id === ME ? db.email : `${p.id}@exemple.fr`, last_sign_in_at: new Date().toISOString(),
      })),
    adminUpdate: async (id, p) => {
      const next = patch(db.profiles, id, p);
      if (!next.some((x) => x.role === 'admin' && x.active)) throw new ApiError('last_admin');
      await change(() => void (db.profiles = next));
    },
    adminResetPassword: async () => {},
    adminDelete: (id) =>
      change(() => {
        db.profiles = db.profiles.filter((p) => p.id !== id);
        db.goals = db.goals.filter((g) => g.user_id !== id);
        db.challenges = db.challenges.filter((c) => c.creator !== id);
        db.members = db.members.filter((m) => m.user_id !== id);
        db.entries = db.entries.filter((e) => e.user_id !== id);
      }),
    adminNewCode: () => change(() => void (db.inviteCode = uid().slice(0, 8).toUpperCase())),
  };
}
