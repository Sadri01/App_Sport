export type Period = 'day' | 'week' | 'month' | 'custom';
/** total : atteindre un but ensemble ou chacun ; most : en faire le plus ; best : meilleure performance ; daily : tous les jours */
export type ChallengeMode = 'total' | 'most' | 'best' | 'daily';

export interface Profile {
  id: string;
  name: string;
  emoji: string;
  role: 'member' | 'admin';
  active: boolean;
  share_score: boolean;
  body_score: number | null;
}
export interface Measurement {
  height_cm: number;
  weight_kg: number;
  birth_year: number;
  sex: 'm' | 'f';
  body_fat: number | null;
}
export type GoalKind = 'weight' | 'other';
export interface GoalInput {
  /** « weight » : suit le poids de la personne, relié à ses mesures */
  kind: GoalKind;
  title: string;
  unit: string;
  start_value: number;
  current_value: number;
  target_value: number;
  deadline: string | null;
  shared: boolean;
}
export interface Goal extends GoalInput {
  id: string;
  user_id: string;
}
/** Valeur notée un jour donné pour un de mes objectifs */
export interface GoalLog {
  goal_id: string;
  day: string;
  value: number;
}
export interface WorkoutItem {
  /** Identifiant d'un exercice de src/exercises/data.ts, ou d'une activité personnelle */
  ex: string;
  sets: number;
  /** Répétitions, secondes, minutes ou kilomètres selon l'exercice */
  amount: number;
  /** Charge en kg, facultative */
  weight?: number | null;
  rest: number;
  done: boolean;
}
/** Activité ajoutée par la personne, visible d'elle seule */
export interface CustomInput {
  name: string;
  emoji: string;
  unit: 'reps' | 'sec' | 'min' | 'km';
}
export interface Custom extends CustomInput {
  id: string;
  /** Retirée de la liste, mais gardée pour l'historique */
  archived: boolean;
}
export interface WorkoutInput {
  title: string;
  day: string;
  at_time: string | null;
  items: WorkoutItem[];
  done_at: string | null;
}
export interface Workout extends WorkoutInput {
  id: string;
}
export interface ChallengeInput {
  title: string;
  mode: ChallengeMode;
  unit: string;
  /** But total, ou minimum par jour ; null s'il n'y a pas de but */
  target: number | null;
  /** Pour « best » : la plus petite valeur gagne (un temps, par exemple) */
  lowest: boolean;
  rules: string;
  /** Ce que l'on gagne ou perd */
  stake: string;
  /** Personnes défiées ; null = tout le groupe */
  invited: string[] | null;
  period: Period;
  starts_on: string;
  ends_on: string;
}
export interface Challenge extends ChallengeInput {
  id: string;
  creator: string;
}
export interface ChallengeMember {
  challenge_id: string;
  user_id: string;
  status: 'accepted' | 'declined';
}
export interface ChallengeEntry {
  id: string;
  challenge_id: string;
  user_id: string;
  amount: number;
  created_at: string;
}
export interface Cheer {
  from_user: string;
  to_user: string;
  day: string;
}
export interface Snapshot {
  me: Profile;
  email: string;
  measurement: Measurement | null;
  profiles: Profile[];
  /** Les miens, plus ceux que les amis partagent */
  goals: Goal[];
  /** Suivi de mes objectifs, dans l'ordre du temps */
  goalLogs: GoalLog[];
  /** Les miennes uniquement */
  workouts: Workout[];
  customs: Custom[];
  challenges: Challenge[];
  members: ChallengeMember[];
  entries: ChallengeEntry[];
  cheers: Cheer[];
  /** Séances faites sur 7 jours, par personne */
  week: Record<string, number>;
  inviteCode: string;
}
export interface AdminUser extends Profile {
  email: string;
  last_sign_in_at: string | null;
}

export type ErrorCode =
  | 'bad_login'
  | 'bad_invite'
  | 'email_taken'
  | 'weak_password'
  | 'wrong_password'
  | 'last_admin'
  | 'confirm_email'
  | 'too_many'
  | 'network'
  | 'unknown';

export class ApiError extends Error {
  constructor(public code: ErrorCode, detail?: string) {
    super(detail ?? code);
  }
}

export interface Api {
  mode: 'demo' | 'live';
  signedIn(): Promise<boolean>;
  signIn(email: string, password: string): Promise<void>;
  signUp(input: { name: string; email: string; password: string; code: string }): Promise<void>;
  signOut(): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  deleteAccount(): Promise<void>;
  load(): Promise<Snapshot>;

  updateProfile(patch: Partial<Pick<Profile, 'name' | 'emoji' | 'share_score' | 'body_score'>>): Promise<void>;
  saveMeasurement(m: Measurement): Promise<void>;
  addGoal(g: GoalInput): Promise<void>;
  updateGoal(id: string, g: Partial<GoalInput>): Promise<void>;
  /** Note où j'en suis aujourd'hui (une valeur par jour) */
  logGoal(id: string, value: number): Promise<void>;
  deleteGoal(id: string): Promise<void>;
  addWorkout(w: WorkoutInput): Promise<void>;
  updateWorkout(id: string, w: Partial<WorkoutInput>): Promise<void>;
  deleteWorkout(id: string): Promise<void>;
  addCustom(c: CustomInput): Promise<void>;
  archiveCustom(id: string): Promise<void>;
  /** Crée le défi et y inscrit son auteur */
  addChallenge(c: ChallengeInput): Promise<void>;
  updateChallenge(id: string, c: Partial<Pick<ChallengeInput, 'title' | 'rules' | 'stake' | 'ends_on' | 'invited'>>): Promise<void>;
  deleteChallenge(id: string): Promise<void>;
  answerChallenge(id: string, status: ChallengeMember['status']): Promise<void>;
  addEntry(challengeId: string, amount: number): Promise<void>;
  deleteEntry(id: string): Promise<void>;
  cheer(userId: string): Promise<void>;

  adminUsers(): Promise<AdminUser[]>;
  adminUpdate(id: string, patch: Pick<Profile, 'name' | 'role' | 'active'>): Promise<void>;
  adminResetPassword(id: string, password: string): Promise<void>;
  adminDelete(id: string): Promise<void>;
  adminNewCode(): Promise<void>;
}
