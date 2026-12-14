import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { go } from '../lib/router';
import { HOTLINE } from '../lib/safety';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: IconName;
  size?: 'md' | 'lg' | 'sm';
}

export function Button({ variant = 'primary', icon, size = 'md', className = '', children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={`btn btn-${variant} btn-${size} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      <span>{children}</span>
    </button>
  );
}

/** Tombol yang berpindah halaman (hash route). */
export function NavButton({ to, ...props }: ButtonProps & { to: string }) {
  return <Button {...props} onClick={() => go(to)} />;
}

export function Segmented<T extends string | number>({
  label,
  name,
  value,
  options,
  onChange,
  describe,
  columns,
}: {
  label: string;
  name: string;
  value: T | null;
  options: { value: T; label: ReactNode; aria?: string }[];
  onChange: (v: T) => void;
  describe?: string;
  columns?: number;
}) {
  const id = useId();
  return (
    <fieldset className="seg" aria-describedby={describe ? `${id}-d` : undefined}>
      <legend className="field-label">{label}</legend>
      {describe && (
        <p className="field-hint" id={`${id}-d`}>
          {describe}
        </p>
      )}
      <div className="seg-row" style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label key={String(o.value)} className={`seg-opt${checked ? ' is-on' : ''}`}>
              <input
                type="radio"
                name={name}
                value={String(o.value)}
                checked={checked}
                onChange={() => onChange(o.value)}
                aria-label={o.aria}
              />
              <span className="seg-content">{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: ReactNode; disabled?: boolean }) {
  const id = useId();
  return (
    <div className={`toggle${disabled ? ' is-disabled' : ''}`}>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        className={`switch${checked ? ' is-on' : ''}`}
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
      >
        <span className="switch-knob" />
      </button>
      <label htmlFor={id} className="toggle-text">
        <span className="toggle-label">{label}</span>
        {hint && <span className="toggle-hint">{hint}</span>}
      </label>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancelRef.current();
      if (e.key !== 'Tab') return;
      // Jaga fokus keyboard tetap berputar di dalam dialog.
      const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>('button');
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const outside = !dialogRef.current?.contains(document.activeElement);
      if (e.shiftKey && (outside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus(); // kembalikan fokus ke tombol yang membuka dialog
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div ref={dialogRef} className="dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId} onClick={(e) => e.stopPropagation()}>
        <h2 id={titleId} className="dialog-title">
          {title}
        </h2>
        <div className="dialog-body" id={bodyId}>
          {body}
        </div>
        <div className="dialog-actions">
          <button ref={cancelRef} type="button" className="btn btn-quiet btn-md" onClick={onCancel}>
            <span>Batal</span>
          </button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Kartu bantuan krisis. Ditampilkan saat sinyal keselamatan muncul. */
export function HelpBanner({ compact = false }: { compact?: boolean }) {
  return (
    <aside className={`help-banner${compact ? ' is-compact' : ''}`} role="note" aria-label="Bantuan segera">
      <div className="help-banner-icon">
        <Icon name="pelampung" size={22} />
      </div>
      <div>
        <p className="help-banner-title">Kamu tidak harus menghadapinya sendirian.</p>
        <p className="help-banner-text">
          Kalau kamu sedang dalam bahaya atau terpikir menyakiti diri, hubungi {HOTLINE.name} di <strong>{HOTLINE.phoneLabel}</strong> (gratis, 24 jam) atau datang ke IGD terdekat.
        </p>
        <div className="help-banner-actions">
          <a className="btn btn-primary btn-sm" href={HOTLINE.tel}>
            <Icon name="telepon" size={16} />
            <span>Telepon 119</span>
          </a>
          {!compact && (
            <a className="btn btn-secondary btn-sm" href="#/pelampung">
              <Icon name="pelampung" size={16} />
              <span>Bantuan lainnya</span>
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}

export function PageHeader({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1 className="page-title" tabIndex={-1} data-autofocus>
          {title}
        </h1>
        {lead && <p className="page-lead">{lead}</p>}
      </div>
      {children && <div className="page-header-actions">{children}</div>}
    </header>
  );
}

export function Empty({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={26} />
      </div>
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
