export interface TimerConfig {
  sets: number;
  work: number;
  rest: number;
}
export interface Phase {
  kind: 'prep' | 'work' | 'rest';
  set: number;
  /** Début et durée en secondes */
  start: number;
  secs: number;
}

export const PREP_SECONDS = 5;

export function buildPhases({ sets, work, rest }: TimerConfig): Phase[] {
  const phases: Phase[] = [];
  let start = 0;
  const push = (kind: Phase['kind'], set: number, secs: number) => {
    if (secs <= 0) return;
    phases.push({ kind, set, start, secs });
    start += secs;
  };
  push('prep', 1, PREP_SECONDS);
  for (let s = 1; s <= sets; s++) {
    push('work', s, work);
    if (s < sets) push('rest', s, rest);
  }
  return phases;
}

/** Position dans le minuteur, calculée sur l'heure réelle : reste juste même si le téléphone a mis la page en pause. */
export function phaseAt(phases: Phase[], elapsed: number): { index: number; remaining: number } | null {
  const index = phases.findIndex((p) => elapsed < p.start + p.secs);
  if (index === -1) return null;
  return { index, remaining: phases[index].start + phases[index].secs - elapsed };
}

export function formatSecs(total: number): string {
  const s = Math.max(0, Math.ceil(total));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
