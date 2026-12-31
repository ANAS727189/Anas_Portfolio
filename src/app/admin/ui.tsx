'use client';

/** Shared admin primitives. Their look lives in the admin block of globals.css. */
import { forwardRef } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const VARIANTS = {
  primary: 'a-btn-primary',
  secondary: 'a-btn-secondary',
  ghost: 'a-btn-ghost',
  danger: 'a-btn-danger',
} as const;

// Spelled out: Tailwind drops component classes it cannot find as whole words.
const SIZES = { sm: 'a-btn-sm', icon: 'a-btn-icon' } as const;

export function Button({
  variant = 'primary',
  size,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES }) {
  return <button type="button" className={cn('a-btn', VARIANTS[variant], size && SIZES[size], className)} {...props} />;
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn('a-input', className)} {...props} />
);
Input.displayName = 'Input';

export const Textarea = ({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={cn('a-input', className)} {...props} />
);

export function Select({ className, wrapperClassName, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }) {
  return (
    <span className={cn('a-select', wrapperClassName)}>
      <select className={cn('a-input', className)} {...props} />
      <ChevronDown size={16} aria-hidden="true" />
    </span>
  );
}

export function PageHeader({ title, description, children }: { title: string; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {description && <p className="a-muted mt-1 max-w-2xl text-sm">{description}</p>}
      </div>
      {children}
    </div>
  );
}

const NOTES = {
  ok: [CheckCircle2, 'a-note-ok'],
  bad: [AlertCircle, 'a-note-bad'],
  warn: [TriangleAlert, 'a-note-warn'],
} as const;

export function Note({ tone, className, children }: { tone: keyof typeof NOTES; className?: string; children: React.ReactNode }) {
  const [Icon, toneClass] = NOTES[tone];
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={cn('a-note', toneClass, className)}>
      <Icon size={16} aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-[var(--a-line-strong)] px-6 py-10 text-center">
      <Icon size={22} aria-hidden="true" className="a-muted mb-3" />
      <p className="text-sm font-semibold">{title}</p>
      {children && <div className="a-muted mt-1 text-sm">{children}</div>}
    </div>
  );
}

export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="a-skeleton h-16" aria-hidden="true" />
      ))}
    </div>
  );
}
