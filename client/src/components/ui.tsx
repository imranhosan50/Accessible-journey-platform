import { cloneElement, isValidElement, useId, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, LoaderCircle } from 'lucide-react';

export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <section className={`card ${className}`.trim()} style={style}>{children}</section>;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="section-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="section-description">{description}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </header>
  );
}

export function Badge({
  children,
  tone = 'neutral'
}: {
  children: ReactNode;
  tone?: 'neutral' | 'teal' | 'amber' | 'red' | 'blue' | 'green';
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatusPill({ status }: { status: string }) {
  const tone = status === 'verified' ? 'green' : status === 'resolved' ? 'blue' : 'amber';
  return <Badge tone={tone}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
}

export function StatePanel({
  kind,
  title,
  description,
  action
}: {
  kind: 'loading' | 'error' | 'empty' | 'info' | 'success';
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  const icons = {
    loading: LoaderCircle,
    error: AlertCircle,
    empty: Info,
    info: Info,
    success: CheckCircle2
  };
  const Icon = icons[kind];
  return (
    <div className={`state-panel state-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon className={kind === 'loading' ? 'spin' : ''} size={26} aria-hidden="true" />
      <div>
        <h3>{title}</h3>
        {description && <p>{description}</p>}
        {action && <div className="state-action">{action}</div>}
      </div>
    </div>
  );
}

export function Alert({
  tone = 'info',
  title,
  children
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger';
  title: string;
  children: ReactNode;
}) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  return (
    <div className={`alert alert-${tone}`} role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}>
      <Icon size={20} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <div className="alert-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  children
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const labelId = `${id}-label`;
  let control = children;
  if (isValidElement(children)) {
    const element = children as ReactElement<Record<string, unknown>>;
    const isNativeControl =
      typeof element.type === 'string' && ['input', 'select', 'textarea'].includes(element.type);
    control = cloneElement(element, {
      ...(element.props.id ? {} : { id }),
      ...(required && isNativeControl ? { required: true, 'aria-required': true } : {})
    });
  }
  return (
    <div className="field" role="group" aria-labelledby={labelId}>
      <span className="field-label" id={labelId}>
        {label}{required && <span className="required" aria-hidden="true"> *</span>}
      </span>
      {control}
      {hint && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="toggle-row">
      <span>
        <span className="toggle-label">{label}</span>
        {description && <span className="toggle-description">{description}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="toggle-switch" aria-hidden="true" />
    </label>
  );
}

export function Stat({
  label,
  value,
  note,
  icon
}: {
  label: string;
  value: ReactNode;
  note?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="stat">
      {icon && <div className="stat-icon" aria-hidden="true">{icon}</div>}
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {note && <p className="stat-note">{note}</p>}
      </div>
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <span className="inline-spinner" role="status"><LoaderCircle className="spin" size={18} /> {label}</span>;
}
