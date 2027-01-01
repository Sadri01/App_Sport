import { createContext, useContext } from 'react';
import type { Api, Snapshot } from './api/types';
import type { Key, Lang } from './i18n';

export type Tab = 'home' | 'training' | 'timer' | 'challenges' | 'settings';
export type Theme = 'auto' | 'light' | 'dark';
export interface TimerPreset {
  sets: number;
  work: number;
  rest: number;
  label: string;
}

export interface App {
  api: Api;
  snap: Snapshot;
  lang: Lang;
  setLang(l: Lang): void;
  theme: Theme;
  setTheme(t: Theme): void;
  palette: string;
  setPalette(id: string): void;
  t(key: Key): string;
  /** Texte bilingue des exercices */
  tx(pair: [string, string]): string;
  /** Lance une action, recharge les données et affiche l'erreur éventuelle. Renvoie true si tout va bien. */
  run(action: () => Promise<void>, done?: Key): Promise<boolean>;
  toast(text: string): void;
  go(tab: Tab): void;
  openTimer(p: TimerPreset): void;
  signOut(): void;
}

export const AppContext = createContext<App>(null!);
export const useApp = () => useContext(AppContext);
