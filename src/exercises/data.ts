import type { Pose, Pt, RigOptions, Seg } from './rig';

export type Category = 'legs' | 'glutes' | 'chest' | 'back' | 'shoulders' | 'arms' | 'core' | 'cardio';
export type Target =
  | 'quads' | 'calves' | 'glutes' | 'hamstrings' | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'abs' | 'obliques' | 'cardio';
export type Gear = 'none' | 'dumbbell' | 'bar' | 'chair' | 'wall';
type Bi = [fr: string, en: string];

/** Décor : boîte [x, y, largeur, hauteur], barre fixe vue de côté, mur, ou tapis */
export type Prop =
  | { kind: 'box'; at: [number, number, number, number] }
  | { kind: 'bar'; at: Pt }
  | { kind: 'wall'; x: number };

export interface Exercise {
  id: string;
  name: Bi;
  category: Category;
  target: Target;
  gear: Gear;
  /** Exercice tenu : on compte en secondes */
  timed?: boolean;
  /** Valeur proposée (répétitions ou secondes) */
  amount: number;
  steps: Bi[];
  poses: Pose[];
  /** Durée d'une étape de l'animation, en secondes */
  speed?: number;
  rig?: RigOptions;
  /** Parties du corps qui travaillent, mises en couleur */
  hot: Seg[];
  props?: Prop[];
  /** Haltère dans les mains */
  hold?: 'dumbbell';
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
};

// Poses de base. Le sol est à y = 146, une cheville posée à plat à y = 142.
const STAND: Pose = { h: [100, 81], a: 2, H: [106, 80], F: [100, 142] };
const SQUAT: Pose = { h: [82, 114], a: 38, H: [148, 78], F: [100, 142], n: -25 };
const LIE: Pose = { h: [100, 137], a: -90, H: [100, 140], F: [161, 141], t: -60 };
const PUSH_UP: Pose = { h: [92, 117], a: 68, H: [134, 142], F: [34, 139], t: 70, n: 5 };
const PUSH_DOWN: Pose = { h: [96, 131], a: 83, H: [134, 142], F: [34, 139], t: 70, n: -5 };

export const EXERCISES: Exercise[] = [
  // ------------------------------------------------------------- Jambes
  {
    id: 'squat', name: ['Squat', 'Squat'], category: 'legs', target: 'quads', gear: 'none', amount: 12,
    hot: ['thigh', 'glute'], poses: [{ ...STAND, H: [136, 46] }, SQUAT],
    steps: [
      ['Debout, pieds écartés à la largeur des épaules.', 'Stand with your feet shoulder-width apart.'],
      ['Descends les fesses en arrière, comme pour t’asseoir, dos droit.', 'Push your hips back as if sitting down, back straight.'],
      ['Remonte en poussant dans les talons.', 'Stand back up by pushing through your heels.'],
    ],
  },
  {
    id: 'goblet', name: ['Squat avec haltère', 'Goblet squat'], category: 'legs', target: 'quads', gear: 'dumbbell', amount: 10,
    hot: ['thigh', 'glute'], hold: 'dumbbell',
    poses: [{ ...STAND, H: [114, 55] }, { ...SQUAT, h: [84, 114], a: 26, H: [117, 90], n: -15 }],
    steps: [
      ['Tiens l’haltère contre ta poitrine, à deux mains.', 'Hold the dumbbell against your chest with both hands.'],
      ['Descends en gardant le buste droit et les talons au sol.', 'Lower yourself with your chest up and heels down.'],
      ['Remonte en poussant dans les talons.', 'Push through your heels to stand.'],
    ],
  },
  {
    id: 'lunge', name: ['Fente arrière', 'Reverse lunge'], category: 'legs', target: 'quads', gear: 'none', amount: 10,
    hot: ['thigh', 'glute'],
    poses: [{ ...STAND, F2: [100, 142] }, { h: [92, 108], a: 6, H: [98, 104], F: [118, 142], F2: [48, 138], t: 0, t2: 65 }],
    steps: [
      ['Debout, fais un grand pas en arrière.', 'From standing, take a big step back.'],
      ['Plie les deux genoux jusqu’à frôler le sol avec le genou arrière.', 'Bend both knees until the back knee almost touches the floor.'],
      ['Pousse sur la jambe avant pour revenir, puis change de jambe.', 'Push with the front leg to return, then switch legs.'],
    ],
  },
  {
    id: 'splitsquat', name: ['Fente, pied sur une chaise', 'Bulgarian split squat'], category: 'legs', target: 'quads', gear: 'chair', amount: 8,
    hot: ['thigh', 'glute'], props: [{ kind: 'box', at: [22, 112, 38, 34] }],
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
    hot: ['thigh'], props: [{ kind: 'wall', x: 66 }],
    poses: [{ h: [76, 111], a: 0, H: [92, 108], F: [107, 142] }], 
    steps: [
      ['Dos plat contre un mur, pieds avancés.', 'Keep your back flat on a wall with your feet forward.'],
      ['Glisse jusqu’à avoir les cuisses à l’horizontale.', 'Slide down until your thighs are horizontal.'],
      ['Tiens la position en respirant calmement.', 'Hold the position and breathe calmly.'],
    ],
  },
  {
    id: 'stepup', name: ['Montée sur une marche', 'Step-up'], category: 'legs', target: 'quads', gear: 'chair', amount: 10,
    hot: ['thigh', 'glute'], props: [{ kind: 'box', at: [104, 128, 50, 18] }],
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
    hot: ['shin'], speed: 0.9,
    poses: [STAND, { h: [104, 73], a: 2, H: [110, 72], F: [102, 135], t: 52 }],
    steps: [
      ['Debout, pieds à la largeur du bassin.', 'Stand with your feet hip-width apart.'],
      ['Monte le plus haut possible sur la pointe des pieds.', 'Rise as high as you can onto your toes.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'seatedcalf', name: ['Mollets assis', 'Seated calf raise'], category: 'legs', target: 'calves', gear: 'chair', amount: 25,
    hot: ['shin'], speed: 0.9, props: [{ kind: 'box', at: [64, 114, 42, 32] }],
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
    hot: ['glute', 'thigh'],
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
    hot: ['glute', 'thigh'], props: [{ kind: 'box', at: [24, 112, 40, 34] }],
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
    hot: ['glute', 'thigh'], 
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
    hot: ['thigh', 'glute'], hold: 'dumbbell',
    poses: [{ ...STAND, H: [108, 80] }, { h: [84, 86], a: 78, H: [113, 117], F: [100, 142], n: -10 }],
    steps: [
      ['Debout, haltères devant les cuisses, genoux un peu pliés.', 'Stand with dumbbells in front of your thighs, knees soft.'],
      ['Penche-toi en reculant les fesses, dos bien plat.', 'Hinge forward by pushing your hips back, back flat.'],
      ['Remonte en serrant les fessiers.', 'Come back up by squeezing your glutes.'],
    ],
  },
  {
    id: 'singlebridge', name: ['Pont sur une jambe', 'Single-leg bridge'], category: 'glutes', target: 'hamstrings', gear: 'none', amount: 10,
    hot: ['thigh', 'glute'],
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
    hot: ['shoulder', 'arm'], poses: [PUSH_UP, PUSH_DOWN],
    steps: [
      ['Mains un peu plus larges que les épaules, corps bien droit.', 'Hands slightly wider than your shoulders, body straight.'],
      ['Descends la poitrine près du sol.', 'Lower your chest close to the floor.'],
      ['Repousse le sol sans creuser le dos.', 'Push back up without arching your back.'],
    ],
  },
  {
    id: 'kneepushup', name: ['Pompes sur les genoux', 'Knee push-ups'], category: 'chest', target: 'chest', gear: 'none', amount: 12,
    hot: ['shoulder', 'arm'],
    poses: [
      { h: [94, 121], a: 62, H: [134, 142], F: [47, 124], t: 200, n: 5 },
      { h: [94, 131], a: 81, H: [134, 142], F: [47, 124], t: 200, n: -5 },
    ],
    steps: [
      ['Comme des pompes, mais genoux au sol.', 'Like push-ups, but with your knees on the floor.'],
      ['Garde une ligne droite des genoux à la tête.', 'Keep a straight line from knees to head.'],
      ['Descends lentement, puis repousse.', 'Lower slowly, then push back up.'],
    ],
  },
  {
    id: 'inclinepushup', name: ['Pompes inclinées', 'Incline push-ups'], category: 'chest', target: 'chest', gear: 'chair', amount: 12,
    hot: ['shoulder', 'arm'], props: [{ kind: 'box', at: [118, 108, 48, 38] }],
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
    hot: ['shoulder', 'arm'], hold: 'dumbbell', rig: { elbow: -1 },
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
    hot: ['torso', 'arm'], props: [{ kind: 'bar', at: [100, 14] }],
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
    hot: ['torso', 'arm'], hold: 'dumbbell',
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
    hot: ['torso', 'arm'], props: [{ kind: 'box', at: [60, 78, 112, 7] }, { kind: 'box', at: [162, 84, 7, 64] }],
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
    hot: ['torso', 'glute'], rig: { knee: 1 },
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
    hot: ['shoulder', 'arm'], hold: 'dumbbell', rig: { front: true },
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
    hot: ['shoulder', 'arm'], hold: 'dumbbell', rig: { front: true, elbow: -1 },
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
    hot: ['shoulder', 'arm'],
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
    hot: ['arm'], hold: 'dumbbell',
    poses: [{ ...STAND, H: [106, 80] }, { ...STAND, H: [114, 44] }],
    steps: [
      ['Debout, bras tendus, paumes vers l’avant.', 'Stand with straight arms, palms forward.'],
      ['Monte les haltères sans bouger les coudes.', 'Curl the dumbbells without moving your elbows.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'chinup', name: ['Tractions paumes vers toi', 'Chin-ups'], category: 'arms', target: 'biceps', gear: 'bar', amount: 5,
    hot: ['arm', 'torso'], rig: { elbow: -1 }, props: [{ kind: 'bar', at: [106, 14] }],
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
    hot: ['arm'], props: [{ kind: 'box', at: [38, 108, 42, 38] }],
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
    hot: ['arm'],
    poses: [{ ...PUSH_UP, H: [126, 142] }, { ...PUSH_DOWN, H: [126, 142] }],
    steps: [
      ['En position de pompe, mains rapprochées sous la poitrine.', 'In a push-up position, hands close together under your chest.'],
      ['Descends en gardant les coudes près du corps.', 'Lower with your elbows close to your body.'],
      ['Repousse. Fais-le sur les genoux si c’est trop dur.', 'Push back up. Do it on your knees if it is too hard.'],
    ],
  },
  {
    id: 'tricepsext', name: ['Extension derrière la tête', 'Overhead triceps extension'], category: 'arms', target: 'triceps', gear: 'dumbbell', amount: 12,
    hot: ['arm'], hold: 'dumbbell', rig: { elbow: -1 },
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
    hot: ['torso'],
    poses: [{ h: [92, 124], a: 78, H: [152, 142], F: [32, 138], t: 75 }],
    steps: [
      ['Appuie-toi sur les avant-bras et la pointe des pieds.', 'Rest on your forearms and toes.'],
      ['Serre le ventre et les fessiers, corps bien droit.', 'Tighten your stomach and glutes, body straight.'],
      ['Tiens sans laisser tomber le bassin.', 'Hold without letting your hips drop.'],
    ],
  },
  {
    id: 'kneeplank', name: ['Gainage sur les genoux', 'Knee plank'], category: 'core', target: 'abs', gear: 'none', timed: true, amount: 30,
    hot: ['torso'],
    poses: [{ h: [92, 125], a: 77, H: [152, 142], F: [42, 120], t: 210 }],
    steps: [
      ['Appuie-toi sur les avant-bras et les genoux.', 'Rest on your forearms and knees.'],
      ['Garde le dos droit et le ventre serré.', 'Keep your back straight and your stomach tight.'],
      ['Tiens en respirant calmement.', 'Hold while breathing calmly.'],
    ],
  },
  {
    id: 'crunch', name: ['Crunch', 'Crunch'], category: 'core', target: 'abs', gear: 'none', amount: 15,
    hot: ['torso'], rig: { elbow: -1 },
    poses: [
      { h: [104, 137], a: -90, H: [90, 122], F: [132, 142] },
      { h: [104, 137], a: -62, H: [112, 108], F: [132, 142], n: 14 },
    ],
    steps: [
      ['Allongé sur le dos, genoux pliés.', 'Lie on your back with your knees bent.'],
      ['Décolle les épaules en soufflant, sans tirer sur la nuque.', 'Breathe out and lift your shoulders without pulling your neck.'],
      ['Redescends lentement.', 'Lower slowly.'],
    ],
  },
  {
    id: 'legraise', name: ['Relevé de jambes', 'Leg raises'], category: 'core', target: 'abs', gear: 'none', amount: 10,
    hot: ['torso', 'thigh'],
    poses: [{ ...LIE, F: [161, 134] }, { ...LIE, F: [108, 76], t: -90 }],
    steps: [
      ['Allongé sur le dos, jambes tendues, mains le long du corps.', 'Lie on your back, legs straight, hands at your sides.'],
      ['Monte les jambes jusqu’à la verticale.', 'Raise your legs until they are vertical.'],
      ['Redescends lentement en gardant le bas du dos au sol.', 'Lower slowly while keeping your lower back down.'],
    ],
  },
  {
    id: 'climber', name: ['Grimpeur', 'Mountain climbers'], category: 'core', target: 'abs', gear: 'none', timed: true, amount: 30,
    hot: ['torso', 'thigh'], speed: 0.45,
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
    hot: ['torso'],
    poses: [{ h: [92, 122], a: 64, H: [146, 142], H2: [126, 66], F: [33, 140], t: 20 }],
    steps: [
      ['Sur le côté, en appui sur un avant-bras.', 'Lie on your side, resting on one forearm.'],
      ['Décolle le bassin pour aligner tout le corps.', 'Lift your hips so your whole body is in line.'],
      ['Tiens, puis change de côté.', 'Hold, then switch sides.'],
    ],
  },
  {
    id: 'twist', name: ['Rotation du buste assis', 'Russian twist'], category: 'core', target: 'obliques', gear: 'none', amount: 20,
    hot: ['torso'], speed: 0.8, 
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
    hot: ['thigh', 'arm'], speed: 0.5, rig: { front: true, elbow: -1 },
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
    hot: ['thigh'], speed: 0.4,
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
    hot: ['thigh', 'shoulder', 'arm'], speed: 0.6,
    poses: [
      { ...STAND, h: [88, 81], F: [88, 142], H: [94, 80], t: 0 },
      { h: [76, 120], a: 62, H: [124, 142], F: [88, 142], t: 0 },
      { ...PUSH_UP, H: [124, 142], h: [82, 117], F: [24, 139] },
      { h: [76, 120], a: 62, H: [124, 142], F: [88, 142], t: 0 },
      { h: [88, 72], a: 0, H: [93, 0], F: [88, 133], t: 60 },
    ],
    steps: [
      ['Accroupis-toi et pose les mains au sol.', 'Squat down and put your hands on the floor.'],
      ['Envoie les pieds en arrière, puis ramène-les.', 'Kick your feet back, then bring them in.'],
      ['Saute vers le haut, bras levés.', 'Jump up with your arms raised.'],
    ],
  },
  {
    id: 'jumpsquat', name: ['Squat sauté', 'Jump squat'], category: 'cardio', target: 'cardio', gear: 'none', amount: 10,
    hot: ['thigh', 'glute'], speed: 0.6,
    poses: [{ ...SQUAT, t: 0 }, { h: [100, 66], a: 2, H: [90, 65], F: [99, 127], t: 65 }],
    steps: [
      ['Descends en squat.', 'Lower into a squat.'],
      ['Saute le plus haut possible.', 'Jump as high as you can.'],
      ['Atterris en douceur, genoux souples, et enchaîne.', 'Land softly with bent knees and repeat.'],
    ],
  },
];

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const getExercise = (id: string): Exercise | undefined => byId.get(id);

/** Autres exercices qui travaillent la même zone, ceux sans matériel d'abord. */
export function alternatives(ex: Exercise): Exercise[] {
  return EXERCISES.filter((e) => e.id !== ex.id && e.target === ex.target).sort(
    (a, b) => Number(a.gear !== 'none') - Number(b.gear !== 'none'),
  );
}
