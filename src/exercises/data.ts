import { cycle, type Muscle, type Pose, type Pt, type RigOptions } from './rig';

export type Category = 'legs' | 'glutes' | 'chest' | 'back' | 'shoulders' | 'arms' | 'core' | 'cardio';
export type Target =
  | 'quads' | 'calves' | 'glutes' | 'hamstrings' | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'abs' | 'obliques' | 'cardio';
export type Gear = 'none' | 'dumbbell' | 'bar' | 'chair' | 'wall' | 'machine' | 'barbell';
/** Ce que l'on compte */
export type Unit = 'reps' | 'sec' | 'min' | 'km';
type Bi = [fr: string, en: string];

type Joint = 'hand' | 'hand2' | 'foot' | 'foot2' | 'knee' | 'hip' | 'shoulder';
/** Point fixe, ou point accroché au corps (avec un décalage) pour les pièces mobiles des machines */
export type Anchor = Pt | [joint: Joint, dx: number, dy: number];
export type Prop = { front?: boolean } & (
  | { kind: 'box'; at: [x: number, y: number, w: number, h: number]; pad?: boolean }
  | { kind: 'bar'; at: Pt }
  | { kind: 'wall'; x: number }
  /** Montant, coussin ou câble entre deux points */
  | { kind: 'line'; from: Anchor; to: Anchor; look: 'frame' | 'pad' | 'cable' | 'bar' }
  | { kind: 'disc'; at: Anchor; r: number; look: 'plate' | 'pad' | 'wheel' }
  /** Pile de poids : monte quand la main (ou le pied) s'éloigne de la poulie */
  | { kind: 'stack'; x: number; pulley: Pt; joint: Joint }
);

export interface Exercise {
  id: string;
  name: Bi;
  category: Category;
  target: Target;
  gear: Gear;
  /** Exercice tenu : on compte en secondes */
  timed?: boolean;
  /** Par défaut : répétitions, ou secondes si `timed` */
  unit?: Unit;
  /** Mouvement régulier sans temps d'arrêt (course, vélo) */
  continuous?: boolean;
  /** Valeur proposée (répétitions ou secondes) */
  amount: number;
  steps: Bi[];
  poses: Pose[];
  /** Durée d'une étape de l'animation, en secondes */
  speed?: number;
  rig?: RigOptions;
  /** Parties du corps qui travaillent, mises en couleur */
  hot: Muscle[];
  props?: Prop[];
  /** Charge dans les mains */
  hold?: 'dumbbell' | 'barbell';
}

export const CATEGORIES: { id: Category; name: Bi }[] = [
  { id: 'legs', name: ['Jambes', 'Legs'] },
  { id: 'glutes', name: ['Fessiers', 'Glutes'] },
  { id: 'chest', name: ['Pectoraux', 'Chest'] },
  { id: 'back', name: ['Dos', 'Back'] },
  { id: 'shoulders', name: ['Épaules', 'Shoulders'] },
  { id: 'arms', name: ['Bras', 'Arms'] },
  { id: 'core', name: ['Abdos', 'Core'] },
  { id: 'cardio', name: ['Cardio', 'Cardio'] },
];
export const TARGETS: Record<Target, Bi> = {
  quads: ['Cuisses', 'Thighs'],
  calves: ['Mollets', 'Calves'],
  glutes: ['Fessiers', 'Glutes'],
  hamstrings: ['Arrière des cuisses', 'Hamstrings'],
  chest: ['Pectoraux', 'Chest'],
  back: ['Dos', 'Back'],
  shoulders: ['Épaules', 'Shoulders'],
  biceps: ['Biceps', 'Biceps'],
  triceps: ['Triceps', 'Triceps'],
  abs: ['Abdominaux', 'Abs'],
  obliques: ['Taille (obliques)', 'Obliques'],
  cardio: ['Souffle', 'Stamina'],
};
export const GEAR: Record<Gear, Bi> = {
  none: ['Sans matériel', 'No equipment'],
  dumbbell: ['Haltères', 'Dumbbells'],
  bar: ['Barre fixe', 'Pull-up bar'],
  chair: ['Chaise ou banc', 'Chair or bench'],
  wall: ['Mur', 'Wall'],
  machine: ['Machine de salle', 'Gym machine'],
  barbell: ['Barre et poids', 'Barbell'],
};
export const atGym = (e: Exercise) => e.gear === 'machine' || e.gear === 'barbell';
export const unitOf = (e: Exercise): Unit => e.unit ?? (e.timed ? 'sec' : 'reps');

// Poses de base. Le sol est à y = 146, une cheville posée à plat à y = 142.
const STAND: Pose = { h: [100, 81], a: 2, H: [106, 80], F: [100, 142] };
const SQUAT: Pose = { h: [82, 114], a: 38, H: [148, 78], F: [100, 142], n: -25 };
const LIE: Pose = { h: [100, 137], a: -90, H: [100, 140], F: [161, 141], t: -60 };
const PUSH_UP: Pose = { h: [92, 117], a: 68, H: [134, 142], F: [34, 139], t: 70, n: 5 };
const PUSH_DOWN: Pose = { h: [96, 131], a: 83, H: [134, 142], F: [34, 139], t: 70, n: -5 };

// ------------------------------------------------------ Salle de sport
const SEAT: Prop = { kind: 'box', at: [56, 117, 44, 8], pad: true };
const SEAT_LEG: Prop = { kind: 'line', from: [78, 124], to: [78, 148], look: 'frame' };
const SEAT_BACK: Prop = { kind: 'line', from: [63, 114], to: [58, 66], look: 'pad' };
const SIT = { h: [78, 109] as Pt, a: -5, F: [112, 142] as Pt };
/** Course sur place : le pied recule au sol, puis repasse en l'air. */
const run = (turn: number): Pose => {
  const foot = (u: number): [Pt, number] => {
    const k = u % 1;
    if (k < 0.45) return [[118 - (k / 0.45) * 44, 134], k < 0.3 ? 0 : 35];
    const a = (k - 0.45) / 0.55;
    return [[74 + a * 44, 134 - Math.sin(a * Math.PI) * 30], 60 - a * 70];
  };
  const arm = (u: number): Pt => [103 + Math.cos(u * 2 * Math.PI) * 19, 62 - Math.cos(u * 2 * Math.PI) * 9];
  const [F, t] = foot(turn);
  const [F2, t2] = foot(turn + 0.5);
  return { h: [94, 76 - Math.abs(Math.sin(turn * 2 * Math.PI)) * 3], a: 9, H: arm(turn + 0.5), H2: arm(turn), F, F2, t, t2 };
};
const pedal = (c: Pt, rx: number, ry: number, turn: number): Pt => [c[0] + Math.cos(turn * 2 * Math.PI) * rx, c[1] + Math.sin(turn * 2 * Math.PI) * ry];

const GYM: Exercise[] = [
  {
    id: 'legpress', name: ['Presse à cuisses', 'Leg press'], category: 'legs', target: 'quads', gear: 'machine', amount: 12, hot: ['quad', 'glute'],
    props: [
      { kind: 'line', from: [84, 130], to: [40, 96], look: 'pad' }, { kind: 'line', from: [66, 120], to: [66, 148], look: 'frame' },
      { kind: 'line', from: [100, 146], to: [164, 82], look: 'frame' }, { kind: 'line', from: [66, 146], to: [100, 146], look: 'frame' },
      { kind: 'line', from: ['foot', -12, -8], to: ['foot', 13, 17], look: 'bar' }, { kind: 'disc', at: ['foot', 15, 4], r: 12, look: 'plate' },
    ],
    poses: [
      { h: [80, 118], a: -54, H: [86, 122], F: [123, 77], t: 225, n: 20 },
      { h: [80, 118], a: -54, H: [86, 122], F: [105, 95], t: 225, n: 20 },
    ],
    steps: [
      ['Dos et bassin plaqués au dossier, pieds à la largeur des épaules.', 'Back and hips flat on the pad, feet shoulder-width apart.'],
      ['Descends le plateau jusqu’à plier les genoux à angle droit.', 'Lower the platform until your knees reach a right angle.'],
      ['Repousse sans verrouiller les genoux.', 'Push back without locking your knees.'],
    ],
  },
  {
    id: 'smithsquat', name: ['Squat à la barre guidée', 'Smith machine squat'], category: 'legs', target: 'quads', gear: 'machine', amount: 10, hot: ['quad', 'glute'],
    props: [
      { kind: 'line', from: [92, 148], to: [92, -4], look: 'frame' }, { kind: 'line', from: [74, 147], to: [128, 147], look: 'frame' },
      { kind: 'disc', at: ['shoulder', -7, -3], r: 15, look: 'plate' }, { kind: 'disc', at: ['shoulder', -7, -3], r: 3, look: 'wheel', front: true },
    ],
    poses: [
      { h: [97, 81], a: 3, H: [105, 38], F: [108, 142] },
      { h: [80, 113], a: 27, H: [105, 74], F: [108, 142], n: -18 },
    ],
    steps: [
      ['Barre posée sur le haut du dos, pieds un peu en avant.', 'Rest the bar on your upper back, feet slightly forward.'],
      ['Déverrouille la barre et descends, dos droit.', 'Unlock the bar and lower yourself, back straight.'],
      ['Remonte, puis raccroche la barre à la fin.', 'Stand up, and lock the bar when you finish.'],
    ],
  },
  {
    id: 'legext', name: ['Extension des jambes', 'Leg extension'], category: 'legs', target: 'quads', gear: 'machine', amount: 12, hot: ['quad'],
    props: [
      { kind: 'box', at: [54, 103, 48, 8], pad: true }, { kind: 'line', from: [62, 100], to: [54, 54], look: 'pad' },
      { kind: 'line', from: [78, 110], to: [78, 148], look: 'frame' }, { kind: 'line', from: [58, 147], to: [104, 147], look: 'frame' },
      { kind: 'line', from: [106, 101], to: ['foot', 3, -6], look: 'frame' }, { kind: 'disc', at: ['foot', 7, -7], r: 5.5, look: 'pad', front: true },
    ],
    poses: [
      { h: [77, 95], a: -9, H: [84, 99], F: [105, 127], t: 10 },
      { h: [77, 95], a: -9, H: [84, 99], F: [138, 92], t: -70 },
    ],
    steps: [
      ['Assis, dos calé, le boudin posé sur le bas des tibias.', 'Sit back, with the pad on your lower shins.'],
      ['Tends les jambes sans à-coup.', 'Straighten your legs smoothly.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'legcurl', name: ['Flexion des jambes assis', 'Seated leg curl'], category: 'glutes', target: 'hamstrings', gear: 'machine', amount: 12, hot: ['ham'],
    props: [
      { kind: 'box', at: [54, 103, 44, 8], pad: true }, { kind: 'line', from: [62, 100], to: [54, 54], look: 'pad' },
      { kind: 'line', from: [78, 110], to: [78, 148], look: 'frame' }, { kind: 'line', from: [58, 147], to: [104, 147], look: 'frame' },
      { kind: 'line', from: [106, 101], to: ['foot', -3, 4], look: 'frame' }, { kind: 'disc', at: ['foot', -5, 7], r: 5.5, look: 'pad', front: true },
      { kind: 'disc', at: [99, 84], r: 5.5, look: 'pad', front: true },
    ],
    poses: [
      { h: [77, 95], a: -9, H: [88, 84], F: [138, 97], t: -70 },
      { h: [77, 95], a: -9, H: [88, 84], F: [99, 125], t: 20 },
    ],
    steps: [
      ['Assis, chevilles posées sur le boudin, cuisses bloquées.', 'Sit with your ankles on the pad and your thighs held down.'],
      ['Ramène les talons sous le siège.', 'Pull your heels under the seat.'],
      ['Laisse remonter lentement.', 'Let them rise slowly.'],
    ],
  },
  {
    id: 'calfmachine', name: ['Mollets à la machine', 'Standing calf machine'], category: 'legs', target: 'calves', gear: 'machine', amount: 15, speed: 1, hot: ['calf'],
    props: [
      { kind: 'box', at: [98, 138, 34, 10] }, { kind: 'line', from: [142, 148], to: [142, 6], look: 'frame' },
      { kind: 'line', from: [142, 40], to: ['shoulder', 2, -7], look: 'frame' }, { kind: 'line', from: ['shoulder', -8, -8], to: ['shoulder', 10, -8], look: 'pad', front: true },
    ],
    poses: [
      { h: [96, 77], a: 2, H: [110, 38], F: [95, 138], t: -12 },
      { h: [98, 67], a: 2, H: [112, 28], F: [97, 128], t: 48 },
    ],
    steps: [
      ['Épaules sous les coussins, avant des pieds sur la marche.', 'Shoulders under the pads, balls of your feet on the step.'],
      ['Monte sur la pointe des pieds.', 'Rise onto your toes.'],
      ['Descends les talons plus bas que la marche.', 'Lower your heels below the step.'],
    ],
  },
  {
    id: 'cablekick', name: ['Extension de hanche à la poulie', 'Cable kickback'], category: 'glutes', target: 'glutes', gear: 'machine', amount: 12, hot: ['glute', 'ham'],
    props: [
      { kind: 'line', from: [152, 148], to: [152, 0], look: 'frame' }, { kind: 'line', from: [150, 138], to: ['foot', 2, -3], look: 'cable' },
      { kind: 'stack', x: 166, pulley: [150, 138], joint: 'foot' }, { kind: 'line', from: [152, 60], to: [132, 60], look: 'frame' },
    ],
    poses: [
      { h: [100, 82], a: 18, H: [132, 60], F: [108, 139], F2: [98, 142], t: 0, t2: 0, n: -8 },
      { h: [100, 82], a: 24, H: [132, 60], F: [48, 114], F2: [98, 142], t: 55, t2: 0, n: -12 },
    ],
    steps: [
      ['Attache la sangle à ta cheville et tiens le montant.', 'Strap the cuff to your ankle and hold the frame.'],
      ['Pousse la jambe vers l’arrière en serrant le fessier.', 'Push your leg back and squeeze your glute.'],
      ['Reviens lentement, puis change de jambe.', 'Return slowly, then switch legs.'],
    ],
  },
  {
    id: 'deadlift', name: ['Soulevé de terre à la barre', 'Barbell deadlift'], category: 'glutes', target: 'hamstrings', gear: 'barbell', amount: 6, speed: 1.4, hot: ['ham', 'glute', 'back'], hold: 'barbell',
    poses: [
      { h: [76, 103], a: 56, H: [113, 121], F: [102, 142], n: -22 },
      { h: [100, 81], a: 1, H: [107, 80], F: [102, 142] },
    ],
    steps: [
      ['Barre contre les tibias, dos plat, bras tendus.', 'Bar against your shins, back flat, arms straight.'],
      ['Pousse dans le sol et redresse-toi, barre près du corps.', 'Push the floor away and stand up, bar close to your body.'],
      ['Repose la barre en reculant les fesses. Commence léger.', 'Lower the bar by pushing your hips back. Start light.'],
    ],
  },
  {
    id: 'benchpress', name: ['Développé couché à la barre', 'Barbell bench press'], category: 'chest', target: 'chest', gear: 'barbell', amount: 8, hot: ['chest', 'triceps'], hold: 'barbell', rig: { elbow: -1 },
    props: [
      { kind: 'box', at: [34, 113, 74, 8], pad: true }, { kind: 'line', from: [50, 120], to: [50, 148], look: 'frame' }, { kind: 'line', from: [96, 120], to: [96, 148], look: 'frame' },
      { kind: 'line', from: [42, 148], to: [42, 62], look: 'frame' },
    ],
    poses: [
      { h: [98, 105], a: -90, H: [60, 64], F: [124, 142] },
      { h: [98, 105], a: -90, H: [70, 90], F: [124, 142] },
    ],
    steps: [
      ['Allongé sur le banc, pieds au sol, omoplates serrées.', 'Lie on the bench, feet down, shoulder blades squeezed.'],
      ['Descends la barre jusqu’à la poitrine.', 'Lower the bar to your chest.'],
      ['Repousse vers le haut. Fais-toi assurer si c’est lourd.', 'Press it back up. Ask for a spotter if it is heavy.'],
    ],
  },
  {
    id: 'chestpress', name: ['Presse pectoraux', 'Chest press machine'], category: 'chest', target: 'chest', gear: 'machine', amount: 12, hot: ['chest', 'triceps'],
    props: [SEAT, SEAT_LEG, SEAT_BACK,
      { kind: 'line', from: [58, 148], to: [58, 20], look: 'frame' }, { kind: 'line', from: [58, 20], to: [112, 20], look: 'frame' },
      { kind: 'line', from: [104, 20], to: ['hand', 3, 0], look: 'frame' }, { kind: 'disc', at: ['hand', 0, 0], r: 3.5, look: 'wheel', front: true }],
    poses: [{ ...SIT, H: [90, 78] }, { ...SIT, H: [115, 74] }],
    steps: [
      ['Règle le siège : les poignées arrivent au milieu de la poitrine.', 'Set the seat so the handles are at mid-chest.'],
      ['Pousse devant toi, dos collé au dossier.', 'Push forward with your back on the pad.'],
      ['Reviens lentement sans relâcher la charge.', 'Return slowly without dropping the weight.'],
    ],
  },
  {
    id: 'cablefly', name: ['Écarté aux poulies', 'Cable fly'], category: 'chest', target: 'chest', gear: 'machine', amount: 12, hot: ['chest'], rig: { front: true },
    props: [
      { kind: 'line', from: [188, 148], to: [188, -4], look: 'frame' }, { kind: 'line', from: [12, 148], to: [12, -4], look: 'frame' }, { kind: 'line', from: [12, -4], to: [188, -4], look: 'frame' },
      { kind: 'line', from: [186, 4], to: ['hand', 0, 0], look: 'cable', front: true }, { kind: 'line', from: [14, 4], to: ['hand2', 0, 0], look: 'cable', front: true },
    ],
    poses: [
      { h: [100, 81], a: 0, H: [150, 33], F: [112, 142] },
      { h: [100, 81], a: 0, H: [105, 80], F: [112, 142] },
    ],
    steps: [
      ['Une poignée dans chaque main, bras ouverts, coudes souples.', 'One handle in each hand, arms open, soft elbows.'],
      ['Ramène les mains devant toi en arc de cercle.', 'Bring your hands together in front of you in an arc.'],
      ['Ouvre lentement les bras.', 'Open your arms slowly.'],
    ],
  },
  {
    id: 'latpull', name: ['Tirage vertical', 'Lat pulldown'], category: 'back', target: 'back', gear: 'machine', amount: 12, hot: ['back', 'biceps'],
    props: [SEAT, SEAT_LEG,
      { kind: 'line', from: [152, 148], to: [152, -4], look: 'frame' }, { kind: 'line', from: [152, -4], to: [94, -4], look: 'frame' },
      { kind: 'line', from: [96, -3], to: ['hand', 0, 0], look: 'cable' }, { kind: 'stack', x: 166, pulley: [96, -3], joint: 'hand' },
      { kind: 'disc', at: [99, 96], r: 6, look: 'pad', front: true }, { kind: 'disc', at: ['hand', 0, 0], r: 4, look: 'wheel', front: true }],
    poses: [
      { ...SIT, a: 2, H: [94, 27] },
      { ...SIT, a: -12, H: [87, 62], n: 4, c: -2 },
    ],
    steps: [
      ['Cuisses calées, mains plus larges que les épaules.', 'Thighs held, hands wider than your shoulders.'],
      ['Tire la barre vers le haut de la poitrine.', 'Pull the bar to your upper chest.'],
      ['Laisse remonter lentement, bras presque tendus.', 'Let it rise slowly until your arms are almost straight.'],
    ],
  },
  {
    id: 'cablerow', name: ['Tirage horizontal', 'Seated cable row'], category: 'back', target: 'back', gear: 'machine', amount: 12, hot: ['back', 'biceps'],
    props: [
      { kind: 'box', at: [44, 122, 62, 8], pad: true }, { kind: 'line', from: [72, 128], to: [72, 148], look: 'frame' },
      { kind: 'line', from: [140, 104], to: [134, 138], look: 'bar' }, { kind: 'line', from: [158, 148], to: [158, 0], look: 'frame' },
      { kind: 'line', from: [156, 92], to: ['hand', 0, 0], look: 'cable' }, { kind: 'stack', x: 172, pulley: [156, 92], joint: 'hand' },
    ],
    poses: [
      { h: [70, 114], a: 16, H: [121, 88], F: [129, 122], t: -75, c: 3 },
      { h: [70, 114], a: -7, H: [82, 92], F: [129, 122], t: -75, c: -2 },
    ],
    steps: [
      ['Assis, pieds calés, genoux un peu pliés, dos droit.', 'Sit with your feet braced, knees soft, back straight.'],
      ['Tire la poignée vers le nombril en serrant les omoplates.', 'Pull the handle to your navel and squeeze your shoulder blades.'],
      ['Reviens lentement vers l’avant.', 'Return forward slowly.'],
    ],
  },
  {
    id: 'assistpull', name: ['Tractions assistées', 'Assisted pull-ups'], category: 'back', target: 'back', gear: 'machine', amount: 8, hot: ['back', 'biceps'],
    props: [
      { kind: 'line', from: [132, 148], to: [132, 14], look: 'frame' }, { kind: 'line', from: [132, 14], to: [100, 14], look: 'frame' }, { kind: 'bar', at: [100, 14] },
      { kind: 'line', from: ['knee', -18, 9], to: ['knee', 10, 9], look: 'pad' }, { kind: 'line', from: ['knee', 10, 10], to: [132, 120], look: 'frame' },
    ],
    poses: [
      { h: [97, 97], a: 0, H: [100, 15], F: [69, 132], t: 175 },
      { h: [93, 68], a: -8, H: [100, 15], F: [65, 103], t: 175, n: 8 },
    ],
    steps: [
      ['Genoux sur le coussin, mains sur la barre.', 'Kneel on the pad with your hands on the bar.'],
      ['Tire jusqu’à passer le menton au-dessus de la barre.', 'Pull until your chin is over the bar.'],
      ['Plus le poids choisi est lourd, plus la machine t’aide.', 'The heavier the weight you select, the more it helps.'],
    ],
  },
  {
    id: 'backext', name: ['Extension du dos au banc', 'Back extension'], category: 'back', target: 'back', gear: 'machine', amount: 12, hot: ['back', 'glute', 'ham'],
    props: [
      { kind: 'line', from: [40, 146], to: [104, 146], look: 'frame' }, { kind: 'line', from: [86, 146], to: [86, 108], look: 'frame' },
      { kind: 'line', from: [76, 118], to: [91, 103], look: 'pad' }, { kind: 'line', from: [42, 130], to: [58, 146], look: 'bar' },
    ],
    poses: [
      { h: [90, 90], a: 122, H: [110, 110], F: [47, 133], t: 45, n: 6, c: 5 },
      { h: [90, 90], a: 46, H: [116, 73], F: [47, 133], t: 45, n: -4 },
    ],
    steps: [
      ['Bassin sur le coussin, chevilles calées, bras croisés.', 'Hips on the pad, ankles held, arms crossed.'],
      ['Penche-toi en avant, dos long.', 'Lean forward with a long back.'],
      ['Remonte jusqu’à aligner le corps, pas plus haut.', 'Rise until your body is in line, no higher.'],
    ],
  },
  {
    id: 'shoulderpress', name: ['Presse épaules', 'Shoulder press machine'], category: 'shoulders', target: 'shoulders', gear: 'machine', amount: 10, hot: ['shoulder', 'triceps'],
    props: [SEAT, SEAT_LEG, SEAT_BACK,
      { kind: 'line', from: [40, 148], to: [40, 50], look: 'frame' }, { kind: 'line', from: [40, 50], to: ['hand', 0, 0], look: 'frame' }, { kind: 'disc', at: ['hand', 0, 0], r: 3.5, look: 'wheel', front: true }],
    poses: [{ ...SIT, H: [87, 56] }, { ...SIT, H: [79, 26] }],
    steps: [
      ['Assis, dos calé, poignées à hauteur des épaules.', 'Sit back with the handles at shoulder height.'],
      ['Pousse vers le haut sans cambrer.', 'Press up without arching.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'cablecurl', name: ['Biceps à la poulie', 'Cable curl'], category: 'arms', target: 'biceps', gear: 'machine', amount: 12, hot: ['biceps'],
    props: [
      { kind: 'line', from: [152, 148], to: [152, 0], look: 'frame' }, { kind: 'line', from: [150, 140], to: ['hand', 0, 0], look: 'cable' },
      { kind: 'stack', x: 166, pulley: [150, 140], joint: 'hand' }, { kind: 'disc', at: ['hand', 0, 0], r: 4, look: 'wheel', front: true }],
    poses: [{ h: [96, 81], a: 0, H: [106, 79], F: [97, 142] }, { h: [96, 81], a: -2, H: [112, 45], F: [97, 142] }],
    steps: [
      ['Poulie en bas, paumes vers le haut, coudes contre le corps.', 'Low pulley, palms up, elbows at your sides.'],
      ['Plie les bras sans bouger les coudes.', 'Bend your arms without moving your elbows.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'pushdown', name: ['Triceps à la poulie', 'Triceps pushdown'], category: 'arms', target: 'triceps', gear: 'machine', amount: 12, hot: ['triceps'],
    props: [
      { kind: 'line', from: [152, 148], to: [152, -4], look: 'frame' }, { kind: 'line', from: [152, -4], to: [116, -4], look: 'frame' },
      { kind: 'line', from: [118, -3], to: ['hand', 0, 0], look: 'cable' }, { kind: 'stack', x: 166, pulley: [118, -3], joint: 'hand' },
      { kind: 'disc', at: ['hand', 0, 0], r: 4, look: 'wheel', front: true }],
    poses: [{ h: [94, 81], a: 9, H: [118, 50], F: [97, 142] }, { h: [94, 81], a: 9, H: [109, 80], F: [97, 142] }],
    steps: [
      ['Poulie en haut, coudes collés au corps.', 'High pulley, elbows tucked in.'],
      ['Pousse vers le bas jusqu’à tendre les bras.', 'Push down until your arms are straight.'],
      ['Remonte lentement jusqu’à la poitrine.', 'Return slowly to chest height.'],
    ],
  },
  {
    id: 'cablecrunch', name: ['Crunch à la poulie', 'Cable crunch'], category: 'core', target: 'abs', gear: 'machine', amount: 15, hot: ['abs'],
    props: [
      { kind: 'line', from: [168, 148], to: [168, -4], look: 'frame' }, { kind: 'line', from: [168, -4], to: [134, -4], look: 'frame' },
      { kind: 'line', from: [136, -3], to: ['hand', 0, 0], look: 'cable' }, { kind: 'stack', x: 181, pulley: [136, -3], joint: 'hand' }],
    poses: [
      { h: [90, 108], a: 14, H: [115, 54], F: [60, 141], t: 180 },
      { h: [86, 109], a: 62, H: [136, 92], F: [60, 141], t: 180, n: 30, c: 10 },
    ],
    steps: [
      ['À genoux face à la poulie, corde tenue près du front.', 'Kneel facing the pulley, rope held near your forehead.'],
      ['Enroule le dos pour rapprocher les côtes du bassin.', 'Curl your back to bring your ribs to your hips.'],
      ['Remonte lentement, sans tirer avec les bras.', 'Rise slowly without pulling with your arms.'],
    ],
  },
  {
    id: 'treadmill', name: ['Tapis de course', 'Treadmill'], category: 'cardio', target: 'cardio', gear: 'machine', unit: 'min', amount: 20, continuous: true, speed: 0.07, hot: ['quad', 'calf'],
    props: [{ kind: 'box', at: [46, 139, 112, 9] }, { kind: 'line', from: [150, 140], to: [158, 62], look: 'frame' }, { kind: 'line', from: [160, 62], to: [138, 68], look: 'bar' }],
    poses: cycle(12, run),
    steps: [
      ['Accroche la pince de sécurité et démarre en marchant.', 'Clip on the safety key and start at a walk.'],
      ['Accélère petit à petit, buste droit, sans tenir les barres.', 'Speed up gradually, chest up, without holding the rails.'],
      ['Ralentis pendant deux minutes avant de descendre.', 'Slow down for two minutes before stepping off.'],
    ],
  },
  {
    id: 'bike', name: ['Vélo d’appartement', 'Exercise bike'], category: 'cardio', target: 'cardio', gear: 'machine', unit: 'min', amount: 20, continuous: true, speed: 0.1, hot: ['quad', 'calf'],
    props: [
      { kind: 'line', from: [60, 147], to: [156, 147], look: 'frame' }, { kind: 'line', from: [100, 118], to: [78, 76], look: 'frame' }, { kind: 'line', from: [66, 75], to: [90, 75], look: 'pad' },
      { kind: 'line', from: [100, 118], to: [140, 118], look: 'frame' }, { kind: 'disc', at: [142, 118], r: 21, look: 'plate' }, { kind: 'line', from: [134, 112], to: [126, 58], look: 'frame' }, { kind: 'line', from: [126, 58], to: [122, 62], look: 'bar' },
      { kind: 'line', from: [102, 118], to: ['foot2', 3, 4], look: 'bar' }, { kind: 'disc', at: [102, 118], r: 5, look: 'wheel' }, { kind: 'line', from: [102, 118], to: ['foot', 3, 4], look: 'bar', front: true }],
    poses: cycle(12, (u) => ({ h: [80, 68], a: 32, H: [124, 60], F: pedal([99, 114], 13, 13, u), F2: pedal([99, 114], 13, 13, u + 0.5), t: 8 + 14 * Math.sin(u * 2 * Math.PI), t2: 8 - 14 * Math.sin(u * 2 * Math.PI), n: -14 })),
    steps: [
      ['Règle la selle : la jambe reste un peu pliée en bas.', 'Set the saddle so your leg stays slightly bent at the bottom.'],
      ['Pédale de façon régulière, épaules détendues.', 'Pedal steadily with relaxed shoulders.'],
      ['Ajoute de la résistance au fil des séances.', 'Add resistance over time.'],
    ],
  },
  {
    id: 'elliptical', name: ['Vélo elliptique', 'Elliptical'], category: 'cardio', target: 'cardio', gear: 'machine', unit: 'min', amount: 20, continuous: true, speed: 0.13, hot: ['quad', 'glute'],
    props: [
      { kind: 'line', from: [44, 147], to: [164, 147], look: 'frame' }, { kind: 'disc', at: [150, 124], r: 20, look: 'plate' }, { kind: 'line', from: [144, 112], to: [138, 50], look: 'frame' },
      { kind: 'line', from: [150, 124], to: ['foot2', -4, 6], look: 'bar' }, { kind: 'line', from: [144, 104], to: ['hand2', 0, -5], look: 'frame' },
      { kind: 'line', from: [150, 124], to: ['foot', -4, 6], look: 'bar', front: true }, { kind: 'line', from: [144, 104], to: ['hand', 0, -5], look: 'frame' }],
    poses: cycle(12, (u) => ({ h: [94, 72], a: 5, H: [122 - 11 * Math.cos(u * 2 * Math.PI), 52], H2: [122 + 11 * Math.cos(u * 2 * Math.PI), 52], F: pedal([96, 126], 20, 7, u), F2: pedal([96, 126], 20, 7, u + 0.5), t: 6, t2: 6 })),
    steps: [
      ['Pieds à plat sur les pédales, mains sur les poignées.', 'Feet flat on the pedals, hands on the handles.'],
      ['Pousse et tire en rythme, buste droit.', 'Push and pull in rhythm, chest up.'],
      ['Peu de chocs : utile si courir te fait mal aux genoux.', 'Low impact: useful if running hurts your knees.'],
    ],
  },
  {
    id: 'rower', name: ['Rameur', 'Rowing machine'], category: 'cardio', target: 'cardio', gear: 'machine', unit: 'min', amount: 10, speed: 0.75, hot: ['quad', 'back', 'biceps'],
    props: [
      { kind: 'line', from: [20, 136], to: [150, 132], look: 'frame' }, { kind: 'line', from: [30, 136], to: [30, 148], look: 'frame' }, { kind: 'line', from: [150, 130], to: [150, 148], look: 'frame' },
      { kind: 'disc', at: [162, 114], r: 20, look: 'plate' }, { kind: 'line', from: [156, 100], to: ['hand', 0, 0], look: 'cable' }, { kind: 'line', from: ['hip', -9, 11], to: ['hip', 9, 11], look: 'pad' },
      { kind: 'line', from: [140, 112], to: [130, 132], look: 'bar' }, { kind: 'disc', at: ['hand', 0, 0], r: 3.5, look: 'wheel', front: true }],
    poses: [
      { h: [100, 122], a: 20, H: [150, 97], F: [128, 124], t: -60, c: 3 },
      { h: [68, 123], a: 12, H: [118, 90], F: [128, 124], t: -60 },
      { h: [67, 123], a: -16, H: [72, 98], F: [128, 124], t: -60, c: -2 },
      { h: [68, 123], a: 12, H: [118, 90], F: [128, 124], t: -60 },
    ],
    steps: [
      ['Pousse d’abord avec les jambes, bras tendus.', 'Push with your legs first, arms straight.'],
      ['Incline un peu le dos, puis tire la poignée vers le ventre.', 'Lean back slightly, then pull the handle to your stomach.'],
      ['Reviens dans l’ordre inverse : bras, dos, jambes.', 'Return in reverse order: arms, back, legs.'],
    ],
  },
];

export const EXERCISES: Exercise[] = [
  // ------------------------------------------------------------- Jambes
  {
    id: 'squat', name: ['Squat', 'Squat'], category: 'legs', target: 'quads', gear: 'none', amount: 12,
    hot: ['quad', 'glute'], poses: [{ ...STAND, H: [136, 46] }, SQUAT],
    steps: [
      ['Debout, pieds écartés à la largeur des épaules.', 'Stand with your feet shoulder-width apart.'],
      ['Descends les fesses en arrière, comme pour t’asseoir, dos droit.', 'Push your hips back as if sitting down, back straight.'],
      ['Remonte en poussant dans les talons.', 'Stand back up by pushing through your heels.'],
    ],
  },
  {
    id: 'goblet', name: ['Squat avec haltère', 'Goblet squat'], category: 'legs', target: 'quads', gear: 'dumbbell', amount: 10,
    hot: ['quad', 'glute'], hold: 'dumbbell',
    poses: [{ ...STAND, H: [114, 55] }, { ...SQUAT, h: [84, 114], a: 26, H: [117, 90], n: -15 }],
    steps: [
      ['Tiens l’haltère contre ta poitrine, à deux mains.', 'Hold the dumbbell against your chest with both hands.'],
      ['Descends en gardant le buste droit et les talons au sol.', 'Lower yourself with your chest up and heels down.'],
      ['Remonte en poussant dans les talons.', 'Push through your heels to stand.'],
    ],
  },
  {
    id: 'lunge', name: ['Fente arrière', 'Reverse lunge'], category: 'legs', target: 'quads', gear: 'none', amount: 10,
    hot: ['quad', 'glute'],
    poses: [{ ...STAND, F2: [100, 142] }, { h: [92, 108], a: 6, H: [98, 104], F: [118, 142], F2: [48, 138], t: 0, t2: 65 }],
    steps: [
      ['Debout, fais un grand pas en arrière.', 'From standing, take a big step back.'],
      ['Plie les deux genoux jusqu’à frôler le sol avec le genou arrière.', 'Bend both knees until the back knee almost touches the floor.'],
      ['Pousse sur la jambe avant pour revenir, puis change de jambe.', 'Push with the front leg to return, then switch legs.'],
    ],
  },
  {
    id: 'splitsquat', name: ['Fente, pied sur une chaise', 'Bulgarian split squat'], category: 'legs', target: 'quads', gear: 'chair', amount: 8,
    hot: ['quad', 'glute'], props: [{ kind: 'box', at: [22, 112, 38, 34] }],
    poses: [
      { h: [96, 86], a: 8, H: [103, 84], F: [112, 142], F2: [50, 108], t: 0, t2: 120 },
      { h: [90, 110], a: 14, H: [99, 107], F: [112, 142], F2: [50, 108], t: 0, t2: 120 },
    ],
    steps: [
      ['Pose le dessus du pied arrière sur une chaise stable.', 'Rest the top of your back foot on a sturdy chair.'],
      ['Descends tout droit en pliant la jambe avant.', 'Lower straight down by bending your front leg.'],
      ['Remonte, finis ta série, puis change de jambe.', 'Come back up, finish the set, then switch legs.'],
    ],
  },
  {
    id: 'wallsit', name: ['Chaise contre le mur', 'Wall sit'], category: 'legs', target: 'quads', gear: 'wall', timed: true, amount: 40,
    hot: ['quad'], props: [{ kind: 'wall', x: 66 }],
    poses: [{ h: [76, 111], a: 0, H: [92, 108], F: [107, 142] }], 
    steps: [
      ['Dos plat contre un mur, pieds avancés.', 'Keep your back flat on a wall with your feet forward.'],
      ['Glisse jusqu’à avoir les cuisses à l’horizontale.', 'Slide down until your thighs are horizontal.'],
      ['Tiens la position en respirant calmement.', 'Hold the position and breathe calmly.'],
    ],
  },
  {
    id: 'stepup', name: ['Montée sur une marche', 'Step-up'], category: 'legs', target: 'quads', gear: 'chair', amount: 10,
    hot: ['quad', 'glute'], props: [{ kind: 'box', at: [104, 128, 50, 18] }],
    poses: [
      { h: [88, 83], a: 10, H: [98, 80], F: [120, 124], F2: [82, 142] },
      { h: [122, 63], a: 2, H: [127, 62], F: [120, 124], F2: [124, 124] },
    ],
    steps: [
      ['Pose un pied entier sur une marche ou un banc solide.', 'Place one whole foot on a step or a sturdy bench.'],
      ['Monte en poussant sur cette jambe seulement.', 'Step up by pushing with that leg only.'],
      ['Redescends lentement et change de jambe.', 'Lower slowly and switch legs.'],
    ],
  },
  {
    id: 'calfraise', name: ['Montée sur la pointe des pieds', 'Calf raise'], category: 'legs', target: 'calves', gear: 'none', amount: 20,
    hot: ['calf'], speed: 0.9,
    poses: [STAND, { h: [104, 73], a: 2, H: [110, 72], F: [102, 135], t: 52 }],
    steps: [
      ['Debout, pieds à la largeur du bassin.', 'Stand with your feet hip-width apart.'],
      ['Monte le plus haut possible sur la pointe des pieds.', 'Rise as high as you can onto your toes.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'seatedcalf', name: ['Mollets assis', 'Seated calf raise'], category: 'legs', target: 'calves', gear: 'chair', amount: 25,
    hot: ['calf'], speed: 0.9, props: [{ kind: 'box', at: [64, 114, 42, 32] }],
    poses: [
      { h: [88, 109], a: 2, H: [112, 104], F: [118, 142] },
      { h: [88, 109], a: 2, H: [112, 99], F: [118, 134], t: 55 },
    ],
    steps: [
      ['Assis sur une chaise, pieds à plat.', 'Sit on a chair with your feet flat.'],
      ['Lève les talons le plus haut possible.', 'Lift your heels as high as you can.'],
      ['Redescends lentement. Pose un poids sur les genoux pour durcir.', 'Lower slowly. Put a weight on your knees to make it harder.'],
    ],
  },
  // ----------------------------------------------------------- Fessiers
  {
    id: 'bridge', name: ['Pont fessier', 'Glute bridge'], category: 'glutes', target: 'glutes', gear: 'none', amount: 15,
    hot: ['glute', 'ham'],
    poses: [
      { h: [96, 137], a: -90, H: [95, 141], F: [126, 142] },
      { h: [95, 117], a: -118, H: [99, 141], F: [126, 142], n: 26 },
    ],
    steps: [
      ['Allongé sur le dos, genoux pliés, pieds à plat.', 'Lie on your back with your knees bent and feet flat.'],
      ['Monte le bassin en serrant les fessiers.', 'Lift your hips and squeeze your glutes.'],
      ['Redescends sans reposer complètement le bassin.', 'Lower without fully resting your hips.'],
    ],
  },
  {
    id: 'hipthrust', name: ['Relevé de bassin sur banc', 'Hip thrust'], category: 'glutes', target: 'glutes', gear: 'chair', amount: 12,
    hot: ['glute', 'ham'], props: [{ kind: 'box', at: [24, 112, 40, 34] }],
    poses: [
      { h: [88, 133], a: -52, H: [80, 122], F: [124, 142], n: 30 },
      { h: [95, 107], a: -88, H: [86, 107], F: [124, 142], n: 38 },
    ],
    steps: [
      ['Le haut du dos posé sur un banc ou un canapé, pieds à plat.', 'Rest your upper back on a bench or sofa, feet flat.'],
      ['Monte le bassin jusqu’à aligner épaules et genoux.', 'Lift your hips until shoulders and knees are level.'],
      ['Serre les fessiers une seconde, puis redescends.', 'Squeeze for one second, then lower.'],
    ],
  },
  {
    id: 'kickback', name: ['Extension de jambe à quatre pattes', 'Donkey kick'], category: 'glutes', target: 'glutes', gear: 'none', amount: 15,
    hot: ['glute', 'ham'], 
    poses: [
      { h: [88, 109], a: 76, H: [130, 141], F: [58, 141], F2: [58, 141], t: 180, t2: 180 },
      { h: [88, 109], a: 76, H: [130, 141], F: [32, 90], F2: [58, 141], t: 240, t2: 180 },
    ],
    steps: [
      ['À quatre pattes, mains sous les épaules.', 'Get on all fours with your hands under your shoulders.'],
      ['Pousse une jambe vers l’arrière et vers le haut.', 'Push one leg back and up.'],
      ['Garde le dos plat. Finis ta série, puis change de jambe.', 'Keep your back flat. Finish the set, then switch legs.'],
    ],
  },
  {
    id: 'rdl', name: ['Soulevé de terre jambes tendues', 'Romanian deadlift'], category: 'glutes', target: 'hamstrings', gear: 'dumbbell', amount: 10,
    hot: ['ham', 'glute', 'back'], hold: 'dumbbell',
    poses: [{ ...STAND, H: [108, 80] }, { h: [84, 86], a: 78, H: [113, 117], F: [100, 142], n: -10 }],
    steps: [
      ['Debout, haltères devant les cuisses, genoux un peu pliés.', 'Stand with dumbbells in front of your thighs, knees soft.'],
      ['Penche-toi en reculant les fesses, dos bien plat.', 'Hinge forward by pushing your hips back, back flat.'],
      ['Remonte en serrant les fessiers.', 'Come back up by squeezing your glutes.'],
    ],
  },
  {
    id: 'singlebridge', name: ['Pont sur une jambe', 'Single-leg bridge'], category: 'glutes', target: 'hamstrings', gear: 'none', amount: 10,
    hot: ['ham', 'glute'],
    poses: [
      { h: [96, 137], a: -90, H: [95, 141], F: [130, 142], F2: [150, 108], t2: -50 },
      { h: [95, 117], a: -118, H: [99, 141], F: [130, 142], F2: [150, 88], t2: -50, n: 26 },
    ],
    steps: [
      ['Allongé sur le dos, un pied au sol, l’autre jambe tendue.', 'Lie on your back, one foot down, the other leg straight.'],
      ['Monte le bassin en poussant dans le talon.', 'Lift your hips by pushing through the heel.'],
      ['Redescends lentement, puis change de jambe.', 'Lower slowly, then switch legs.'],
    ],
  },
  // ---------------------------------------------------------- Pectoraux
  {
    id: 'pushup', name: ['Pompes', 'Push-ups'], category: 'chest', target: 'chest', gear: 'none', amount: 10,
    hot: ['chest', 'triceps'], poses: [PUSH_UP, PUSH_DOWN],
    steps: [
      ['Mains un peu plus larges que les épaules, corps bien droit.', 'Hands slightly wider than your shoulders, body straight.'],
      ['Descends la poitrine près du sol.', 'Lower your chest close to the floor.'],
      ['Repousse le sol sans creuser le dos.', 'Push back up without arching your back.'],
    ],
  },
  {
    id: 'kneepushup', name: ['Pompes sur les genoux', 'Knee push-ups'], category: 'chest', target: 'chest', gear: 'none', amount: 12,
    hot: ['chest', 'triceps'],
    poses: [
      { h: [94, 121], a: 62, H: [134, 142], F: [43.6, 125], t: 200, n: 5 },
      { h: [98, 131], a: 81, H: [134, 142], F: [42.4, 125.5], t: 200, n: -5 },
    ],
    steps: [
      ['Comme des pompes, mais genoux au sol.', 'Like push-ups, but with your knees on the floor.'],
      ['Garde une ligne droite des genoux à la tête.', 'Keep a straight line from knees to head.'],
      ['Descends lentement, puis repousse.', 'Lower slowly, then push back up.'],
    ],
  },
  {
    id: 'inclinepushup', name: ['Pompes inclinées', 'Incline push-ups'], category: 'chest', target: 'chest', gear: 'chair', amount: 12,
    hot: ['chest', 'triceps'], props: [{ kind: 'box', at: [118, 108, 48, 38] }],
    poses: [
      { h: [87, 100], a: 47, H: [130, 105], F: [44, 140], t: 55 },
      { h: [91, 110], a: 62, H: [130, 105], F: [44, 140], t: 55, n: -8 },
    ],
    steps: [
      ['Mains sur un banc ou une table solide, corps droit.', 'Put your hands on a bench or a sturdy table, body straight.'],
      ['Descends la poitrine vers le bord.', 'Lower your chest towards the edge.'],
      ['Repousse. Plus l’appui est haut, plus c’est facile.', 'Push back up. The higher the support, the easier it is.'],
    ],
  },
  {
    id: 'floorpress', name: ['Développé couché au sol', 'Dumbbell floor press'], category: 'chest', target: 'chest', gear: 'dumbbell', amount: 10,
    hot: ['chest', 'triceps'], hold: 'dumbbell', rig: { elbow: -1 },
    poses: [
      { h: [104, 137], a: -90, H: [67, 97], F: [134, 142] },
      { h: [104, 137], a: -90, H: [75, 116], F: [134, 142] },
    ],
    steps: [
      ['Allongé sur le dos, un haltère dans chaque main.', 'Lie on your back with a dumbbell in each hand.'],
      ['Tends les bras au-dessus de la poitrine.', 'Press your arms straight above your chest.'],
      ['Redescends jusqu’à ce que les coudes touchent le sol.', 'Lower until your elbows touch the floor.'],
    ],
  },
  // --------------------------------------------------------------- Dos
  {
    id: 'pullup', name: ['Tractions', 'Pull-ups'], category: 'back', target: 'back', gear: 'bar', amount: 5,
    hot: ['back', 'biceps'], props: [{ kind: 'bar', at: [100, 14] }],
    poses: [
      { h: [98, 98], a: 0, H: [100, 15], F: [84, 146], t: 60 },
      { h: [94, 68], a: -8, H: [100, 15], F: [78, 114], t: 60, n: 8 },
    ],
    steps: [
      ['Suspends-toi à la barre, mains vers l’avant.', 'Hang from the bar with your palms facing forward.'],
      ['Tire les coudes vers le bas jusqu’à passer le menton.', 'Pull your elbows down until your chin is over the bar.'],
      ['Redescends lentement, bras presque tendus.', 'Lower slowly until your arms are almost straight.'],
    ],
  },
  {
    id: 'row', name: ['Tirage haltère penché', 'Bent-over row'], category: 'back', target: 'back', gear: 'dumbbell', amount: 10,
    hot: ['back', 'biceps'], hold: 'dumbbell',
    poses: [
      { h: [84, 88], a: 68, H: [124, 113], F: [100, 142], n: -10 },
      { h: [84, 88], a: 68, H: [103, 90], F: [100, 142], n: -10 },
    ],
    steps: [
      ['Penche le buste en avant, dos plat, genoux un peu pliés.', 'Lean forward with a flat back and soft knees.'],
      ['Tire les haltères vers les hanches.', 'Pull the dumbbells towards your hips.'],
      ['Redescends en contrôlant.', 'Lower under control.'],
    ],
  },
  {
    id: 'invertedrow', name: ['Tirage sous une table', 'Inverted row'], category: 'back', target: 'back', gear: 'chair', amount: 8,
    hot: ['back', 'biceps'], props: [{ kind: 'box', at: [60, 78, 112, 7] }, { kind: 'box', at: [162, 84, 7, 64] }],
    poses: [
      { h: [99, 132], a: -78, H: [62, 84], F: [160, 142], t: -75, n: 10 },
      { h: [100, 114], a: -66, H: [62, 84], F: [160, 142], t: -75, n: 4 },
    ],
    steps: [
      ['Allongé sous une table très solide, attrape le bord.', 'Lie under a very sturdy table and grab the edge.'],
      ['Tire ta poitrine vers la table, corps droit.', 'Pull your chest to the table, body straight.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'superman', name: ['Superman', 'Superman'], category: 'back', target: 'back', gear: 'none', amount: 12,
    hot: ['back', 'glute'], rig: { knee: 1 },
    poses: [
      { h: [90, 138], a: 90, H: [174, 141], F: [29, 141], t: 180 },
      { h: [90, 138], a: 74, H: [172, 110], F: [31, 122], t: 190, n: -12 },
    ],
    steps: [
      ['Allongé sur le ventre, bras tendus devant.', 'Lie on your stomach with your arms stretched out.'],
      ['Décolle les bras et les jambes en même temps.', 'Lift your arms and legs at the same time.'],
      ['Tiens deux secondes, puis relâche.', 'Hold for two seconds, then release.'],
    ],
  },
  // ------------------------------------------------------------ Épaules
  {
    id: 'press', name: ['Développé épaules', 'Overhead press'], category: 'shoulders', target: 'shoulders', gear: 'dumbbell', amount: 10,
    hot: ['shoulder', 'triceps'], hold: 'dumbbell', rig: { front: true },
    poses: [
      { h: [100, 81], a: 0, H: [124, 30], F: [110, 142] },
      { h: [100, 81], a: 0, H: [117, 2], F: [110, 142] },
    ],
    steps: [
      ['Debout, haltères à hauteur des épaules.', 'Stand with the dumbbells at shoulder height.'],
      ['Pousse vers le haut jusqu’à tendre les bras.', 'Press up until your arms are straight.'],
      ['Redescends sans creuser le dos.', 'Lower without arching your back.'],
    ],
  },
  {
    id: 'lateralraise', name: ['Élévations sur les côtés', 'Lateral raise'], category: 'shoulders', target: 'shoulders', gear: 'dumbbell', amount: 12,
    hot: ['shoulder'], hold: 'dumbbell', rig: { front: true, elbow: -1 },
    poses: [
      { h: [100, 81], a: 0, H: [118, 81], F: [110, 142] },
      { h: [100, 81], a: 0, H: [152, 40], F: [110, 142] },
    ],
    steps: [
      ['Debout, un haltère dans chaque main, le long du corps.', 'Stand with a dumbbell in each hand at your sides.'],
      ['Lève les bras sur les côtés jusqu’aux épaules.', 'Raise your arms to the sides up to shoulder height.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'pike', name: ['Pompes en V', 'Pike push-ups'], category: 'shoulders', target: 'shoulders', gear: 'none', amount: 8,
    hot: ['shoulder', 'triceps'],
    poses: [
      { h: [94, 83], a: 136, H: [150, 142], F: [68, 138], t: 60 },
      { h: [98, 84], a: 143, H: [150, 142], F: [68, 138], t: 60 },
    ],
    steps: [
      ['Mains au sol, fesses hautes, corps en V à l’envers.', 'Hands on the floor, hips high, body in an upside-down V.'],
      ['Plie les bras pour approcher la tête du sol.', 'Bend your arms to bring your head near the floor.'],
      ['Repousse vers le haut.', 'Push back up.'],
    ],
  },
  // --------------------------------------------------------------- Bras
  {
    id: 'curl', name: ['Flexion des biceps', 'Biceps curl'], category: 'arms', target: 'biceps', gear: 'dumbbell', amount: 12,
    hot: ['biceps'], hold: 'dumbbell',
    poses: [{ ...STAND, H: [106, 80] }, { ...STAND, H: [114, 44] }],
    steps: [
      ['Debout, bras tendus, paumes vers l’avant.', 'Stand with straight arms, palms forward.'],
      ['Monte les haltères sans bouger les coudes.', 'Curl the dumbbells without moving your elbows.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'chinup', name: ['Tractions paumes vers toi', 'Chin-ups'], category: 'arms', target: 'biceps', gear: 'bar', amount: 5,
    hot: ['biceps', 'back'], rig: { elbow: -1 }, props: [{ kind: 'bar', at: [106, 14] }],
    poses: [
      { h: [98, 98], a: 0, H: [106, 15], F: [84, 146], t: 60 },
      { h: [88, 68], a: -6, H: [106, 15], F: [74, 114], t: 60, n: 6 },
    ],
    steps: [
      ['Suspends-toi à la barre, paumes vers toi.', 'Hang from the bar with your palms facing you.'],
      ['Tire jusqu’à passer le menton au-dessus.', 'Pull until your chin is over the bar.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'dips', name: ['Dips sur chaise', 'Chair dips'], category: 'arms', target: 'triceps', gear: 'chair', amount: 10,
    hot: ['triceps'], props: [{ kind: 'box', at: [38, 108, 42, 38] }],
    poses: [
      { h: [89, 106], a: -2, H: [76, 105], F: [136, 142], t: -10 },
      { h: [91, 126], a: -4, H: [76, 105], F: [136, 142], t: -10 },
    ],
    steps: [
      ['Mains sur le bord d’une chaise stable, fesses dans le vide.', 'Hands on the edge of a sturdy chair, hips in front of it.'],
      ['Plie les coudes vers l’arrière pour descendre.', 'Bend your elbows backwards to lower yourself.'],
      ['Repousse avec les bras.', 'Push back up with your arms.'],
    ],
  },
  {
    id: 'diamond', name: ['Pompes mains serrées', 'Diamond push-ups'], category: 'arms', target: 'triceps', gear: 'none', amount: 8,
    hot: ['triceps', 'chest'],
    poses: [{ ...PUSH_UP, H: [126, 142] }, { ...PUSH_DOWN, H: [126, 142] }],
    steps: [
      ['En position de pompe, mains rapprochées sous la poitrine.', 'In a push-up position, hands close together under your chest.'],
      ['Descends en gardant les coudes près du corps.', 'Lower with your elbows close to your body.'],
      ['Repousse. Fais-le sur les genoux si c’est trop dur.', 'Push back up. Do it on your knees if it is too hard.'],
    ],
  },
  {
    id: 'tricepsext', name: ['Extension derrière la tête', 'Overhead triceps extension'], category: 'arms', target: 'triceps', gear: 'dumbbell', amount: 12,
    hot: ['triceps'], hold: 'dumbbell', rig: { elbow: -1 },
    poses: [{ ...STAND, h: [100, 85], F: [100, 146], H: [104, 4] }, { ...STAND, h: [100, 85], F: [100, 146], H: [88, 32] }],
    steps: [
      ['Tiens un haltère à deux mains au-dessus de la tête.', 'Hold one dumbbell overhead with both hands.'],
      ['Plie les coudes pour le descendre derrière la tête.', 'Bend your elbows to lower it behind your head.'],
      ['Tends les bras sans écarter les coudes.', 'Straighten your arms without flaring your elbows.'],
    ],
  },
  // -------------------------------------------------------------- Abdos
  {
    id: 'plank', name: ['Gainage (planche)', 'Plank'], category: 'core', target: 'abs', gear: 'none', timed: true, amount: 45,
    hot: ['abs'],
    poses: [{ h: [92, 124], a: 78, H: [152, 142], F: [32, 138], t: 75 }],
    steps: [
      ['Appuie-toi sur les avant-bras et la pointe des pieds.', 'Rest on your forearms and toes.'],
      ['Serre le ventre et les fessiers, corps bien droit.', 'Tighten your stomach and glutes, body straight.'],
      ['Tiens sans laisser tomber le bassin.', 'Hold without letting your hips drop.'],
    ],
  },
  {
    id: 'kneeplank', name: ['Gainage sur les genoux', 'Knee plank'], category: 'core', target: 'abs', gear: 'none', timed: true, amount: 30,
    hot: ['abs'],
    poses: [{ h: [92, 125], a: 77, H: [152, 142], F: [39, 125.6], t: 205 }],
    steps: [
      ['Appuie-toi sur les avant-bras et les genoux.', 'Rest on your forearms and knees.'],
      ['Garde le dos droit et le ventre serré.', 'Keep your back straight and your stomach tight.'],
      ['Tiens en respirant calmement.', 'Hold while breathing calmly.'],
    ],
  },
  {
    id: 'crunch', name: ['Crunch', 'Crunch'], category: 'core', target: 'abs', gear: 'none', amount: 15,
    hot: ['abs'], rig: { elbow: -1 },
    poses: [
      { h: [104, 137], a: -90, H: [90, 122], F: [132, 142] },
      { h: [104, 137], a: -58, H: [112, 106], F: [132, 142], n: 22, c: 7 },
    ],
    steps: [
      ['Allongé sur le dos, genoux pliés.', 'Lie on your back with your knees bent.'],
      ['Décolle les épaules en soufflant, sans tirer sur la nuque.', 'Breathe out and lift your shoulders without pulling your neck.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'legraise', name: ['Relevé de jambes', 'Leg raises'], category: 'core', target: 'abs', gear: 'none', amount: 10,
    hot: ['abs'],
    poses: [{ ...LIE, F: [161, 134] }, { ...LIE, F: [108, 76], t: -90 }],
    steps: [
      ['Allongé sur le dos, jambes tendues, mains le long du corps.', 'Lie on your back, legs straight, hands at your sides.'],
      ['Monte les jambes jusqu’à la verticale.', 'Raise your legs until they are vertical.'],
      ['Redescends lentement en gardant le bas du dos au sol.', 'Lower slowly while keeping your lower back down.'],
    ],
  },
  {
    id: 'climber', name: ['Grimpeur', 'Mountain climbers'], category: 'core', target: 'abs', gear: 'none', timed: true, amount: 30,
    hot: ['abs', 'quad'], speed: 0.45,
    poses: [
      { ...PUSH_UP, h: [92, 112], a: 76, F: [34, 139], F2: [96, 138], t: 70, t2: 60 },
      { ...PUSH_UP, h: [92, 112], a: 76, F: [96, 138], F2: [34, 139], t: 60, t2: 70 },
    ],
    steps: [
      ['En position haute de pompe.', 'Start at the top of a push-up.'],
      ['Ramène un genou vers la poitrine, puis l’autre.', 'Bring one knee to your chest, then the other.'],
      ['Accélère en gardant le bassin bas.', 'Speed up while keeping your hips low.'],
    ],
  },
  {
    id: 'sideplank', name: ['Gainage sur le côté', 'Side plank'], category: 'core', target: 'obliques', gear: 'none', timed: true, amount: 30,
    hot: ['abs'],
    poses: [{ h: [92, 122], a: 64, H: [146, 142], H2: [126, 66], F: [33, 140], t: 20 }],
    steps: [
      ['Sur le côté, en appui sur un avant-bras.', 'Lie on your side, resting on one forearm.'],
      ['Décolle le bassin pour aligner tout le corps.', 'Lift your hips so your whole body is in line.'],
      ['Tiens, puis change de côté.', 'Hold, then switch sides.'],
    ],
  },
  {
    id: 'twist', name: ['Rotation du buste assis', 'Russian twist'], category: 'core', target: 'obliques', gear: 'none', amount: 20,
    hot: ['abs'], speed: 0.8, 
    poses: [
      { h: [88, 134], a: -32, H: [102, 118], H2: [98, 114], F: [132, 126], t: -20, n: 12 },
      { h: [88, 134], a: -32, H: [74, 128], H2: [78, 122], F: [132, 126], t: -20, n: 12 },
    ],
    steps: [
      ['Assis, buste un peu en arrière, pieds décollés.', 'Sit leaning back slightly with your feet off the floor.'],
      ['Tourne le buste pour amener les mains d’un côté.', 'Turn your torso to bring your hands to one side.'],
      ['Passe de l’autre côté. Pose les pieds si c’est trop dur.', 'Go to the other side. Put your feet down if it is too hard.'],
    ],
  },
  // ------------------------------------------------------------- Cardio
  {
    id: 'jacks', name: ['Jumping jacks', 'Jumping jacks'], category: 'cardio', target: 'cardio', gear: 'none', timed: true, amount: 40,
    hot: ['quad', 'shoulder'], speed: 0.5, rig: { front: true, elbow: -1 },
    poses: [
      { h: [100, 81], a: 0, H: [119, 80], F: [107, 142] },
      { h: [100, 84], a: 0, H: [126, 8], F: [132, 142] },
    ],
    steps: [
      ['Debout, pieds serrés, bras le long du corps.', 'Stand with feet together and arms at your sides.'],
      ['Saute en écartant les jambes et en levant les bras.', 'Jump your legs apart and raise your arms.'],
      ['Reviens en sautant. Fais des pas de côté pour éviter les sauts.', 'Jump back. Step side to side for a no-jump version.'],
    ],
  },
  {
    id: 'highknees', name: ['Montées de genoux', 'High knees'], category: 'cardio', target: 'cardio', gear: 'none', timed: true, amount: 30,
    hot: ['quad', 'calf'], speed: 0.4,
    poses: [
      { h: [100, 80], a: 4, H: [124, 46], H2: [88, 72], F: [116, 108], F2: [100, 141], t: 30, t2: 0 },
      { h: [100, 80], a: 4, H: [88, 72], H2: [124, 46], F: [100, 141], F2: [116, 108], t: 0, t2: 30 },
    ],
    steps: [
      ['Cours sur place, buste droit.', 'Run on the spot with your chest up.'],
      ['Monte les genoux à hauteur des hanches.', 'Bring your knees up to hip height.'],
      ['Aide-toi des bras. Marche sur place si besoin.', 'Use your arms. March on the spot if needed.'],
    ],
  },
  {
    id: 'burpee', name: ['Burpees', 'Burpees'], category: 'cardio', target: 'cardio', gear: 'none', amount: 8,
    hot: ['quad', 'chest', 'triceps'], speed: 0.6,
    poses: [
      { ...STAND, h: [88, 81], F: [88, 142], H: [94, 80], t: 0 },
      { h: [76, 120], a: 62, H: [124, 142], F: [88, 142], t: 0 },
      { ...PUSH_UP, H: [124, 142], h: [82, 117], F: [24, 139] },
      { h: [76, 120], a: 62, H: [124, 142], F: [88, 142], t: 0 },
      { h: [88, 73], a: 0, H: [93, -7], F: [88, 134], t: 60 },
    ],
    steps: [
      ['Accroupis-toi et pose les mains au sol.', 'Squat down and put your hands on the floor.'],
      ['Envoie les pieds en arrière, puis ramène-les.', 'Kick your feet back, then bring them in.'],
      ['Saute vers le haut, bras levés.', 'Jump up with your arms raised.'],
    ],
  },
  {
    id: 'jumpsquat', name: ['Squat sauté', 'Jump squat'], category: 'cardio', target: 'cardio', gear: 'none', amount: 10,
    hot: ['quad', 'glute', 'calf'], speed: 0.6,
    poses: [{ ...SQUAT, t: 0 }, { h: [100, 66], a: 2, H: [90, 65], F: [99, 127], t: 65 }],
    steps: [
      ['Descends en squat.', 'Lower into a squat.'],
      ['Saute le plus haut possible.', 'Jump as high as you can.'],
      ['Atterris en douceur, genoux souples, et enchaîne.', 'Land softly with bent knees and repeat.'],
    ],
  },
  ...GYM,
];

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const getExercise = (id: string): Exercise | undefined => byId.get(id);

/** Autres exercices qui travaillent la même zone, ceux sans matériel d'abord. */
export function alternatives(ex: Exercise): Exercise[] {
  const rank = (e: Exercise) => (e.gear === 'none' ? 0 : atGym(e) ? 2 : 1);
  return EXERCISES.filter((e) => e.id !== ex.id && e.target === ex.target).sort((a, b) => rank(a) - rank(b));
}
