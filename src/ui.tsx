import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useApp } from './app';

const ICONS: Record<string, string> = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  training: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2h5',
  challenges: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8.5 20h7',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 10 17l9-10',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z',
  next: 'M9 5l7 7-7 7',
  swap: 'M4 8h14l-3-3M20 16H6l3 3',
};
export const Icon = ({ name }: { name: keyof typeof ICONS | string }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
);

export function Sheet({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useApp();
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-in">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="round" onClick={onClose} aria-label={t('close')}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

/** Lit un nombre saisi avec une virgule ou un point. NaN si vide ou invalide. */
export const num = (s: string): number => (s.trim() === '' ? NaN : Number(s.trim().replace(',', '.')));

/** Nombre écrit comme on le tape dans la langue affichée (virgule en français). */
export const numText = (n: number | null | undefined): string =>
  n == null ? '' : document.documentElement.lang === 'fr' ? String(n).replace('.', ',') : String(n);

export function NumInput({ value, onChange, ...rest }: { value: string; onChange(v: string): void; placeholder?: string; 'aria-label'?: string }) {
  return <input type="text" inputMode="decimal" maxLength={9} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

export function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: [NoInfer<T>, string][]; onChange(v: NoInfer<T>): void; label: string }) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange(v: boolean): void; label: string; hint?: string }) {
  return (
    <label className="switch">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** Bouton pour une action définitive : demande un deuxième appui. */
export function ConfirmButton({ children, onConfirm }: { children: ReactNode; onConfirm(): void }) {
  const [armed, setArmed] = useState(false);
  const { t } = useApp();
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(id);
  }, [armed]);
  return (
    <button type="button" className={'btn danger' + (armed ? ' armed' : '')} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? t('confirm') : children}
    </button>
  );
}

export function Bar({ value, tone = '' }: { value: number; tone?: string }) {
  return (
    <div className={'bar ' + tone} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function Stepper({ label, value, set, min, max, step = 1, format }: { label: string; value: number; set(n: number): void; min: number; max: number; step?: number; format?(n: number): string }) {
  const { t } = useApp();
  const to = (n: number) => set(Math.max(min, Math.min(max, n)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        <button type="button" className="round" aria-label={`${t('less')} : ${label}`} disabled={value <= min} onClick={() => to(value - step)}>
          <Icon name="minus" />
        </button>
        <output>{format ? format(value) : value}</output>
        <button type="button" className="round" aria-label={`${t('more')} : ${label}`} disabled={value >= max} onClick={() => to(value + step)}>
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}
