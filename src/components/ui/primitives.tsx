'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Loader2, X } from 'lucide-react';

// ---------------- Button ----------------
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const variants: Record<string, string> = {
      primary: 'bg-[#141619] text-white hover:bg-[#26292e]',
      accent: 'bg-[#166534] text-white hover:bg-[#14532d]',
      secondary: 'bg-white text-[#141619] border border-[#dad9d3] hover:bg-[#f4f3ef]',
      ghost: 'bg-transparent text-[#52555c] hover:bg-[#f0efe9] hover:text-[#141619]',
      danger: 'bg-[#991b1b] text-white hover:bg-[#7f1d1d]',
    };
    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
      md: 'h-9 px-4 text-sm rounded-lg gap-2',
      lg: 'h-11 px-5 text-sm font-medium rounded-lg gap-2',
    };
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534]/30',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

// ---------------- Card ----------------
export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-[#e6e5e0]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ---------------- Badge ----------------
export function Badge({
  className,
  tone = 'neutral',
  children,
}: {
  className?: string;
  tone?: 'neutral' | 'emerald' | 'amber' | 'rose' | 'blue' | 'slate';
  children: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-[#f4f3ef] text-[#45484f] border-[#e6e5e0]',
    slate: 'bg-[#141619] text-white border-[#141619]',
    emerald: 'bg-[#edf7f0] text-[#166534] border-[#cbe6d3]',
    amber: 'bg-[#faf4e8] text-[#8a5308] border-[#e9d8b4]',
    rose: 'bg-[#fbeeed] text-[#991b1b] border-[#ecc6c4]',
    blue: 'bg-[#eff3f8] text-[#1e40af] border-[#d3dfec]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

// ---------------- Inputs ----------------
export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full h-10 px-3 text-sm bg-white border border-[#dcdbd5] rounded-lg text-[#141619] placeholder:text-[#8c8f96] focus:outline-none focus:ring-2 focus:ring-[#166534]/20 focus:border-[#166534] transition',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full p-3 text-sm bg-white border border-[#dcdbd5] rounded-lg text-[#141619] placeholder:text-[#8c8f96] focus:outline-none focus:ring-2 focus:ring-[#166534]/20 focus:border-[#166534] transition resize-y',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'w-full h-10 px-3 text-sm bg-white border border-[#dcdbd5] rounded-lg text-[#141619] focus:outline-none focus:ring-2 focus:ring-[#166534]/20 focus:border-[#166534] transition',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#3b3e45]">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-[#757880]">{hint}</span>}
    </label>
  );
}

// ---------------- Progress ----------------
export function ProgressBar({
  value,
  tone = 'blue',
  className,
}: {
  value: number;
  tone?: 'blue' | 'emerald' | 'amber' | 'slate';
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const colors: Record<string, string> = {
    blue: 'bg-[#1e40af]',
    emerald: 'bg-[#166534]',
    amber: 'bg-[#a16207]',
    slate: 'bg-[#141619]',
  };
  return (
    <div className={cn('w-full h-1.5 bg-[#efeee9] rounded-full overflow-hidden', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-300', colors[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

// ---------------- Modal ----------------
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141619]/35 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={cn(
          'w-full bg-white rounded-xl border border-[#e6e5e0] shadow-xl max-h-[90vh] flex flex-col overflow-hidden',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#efeee9]">
          <div>
            <h3 id="modal-title" className="text-base font-semibold text-[#141619]">
              {title}
            </h3>
            {description && (
              <p className="text-xs text-[#64676e] mt-0.5">{description}</p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-[#64676e] hover:text-[#141619] hover:bg-[#f4f3ef] transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ---------------- EmptyState ----------------
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-xl border border-dashed border-[#dcdbd5] bg-[#f7f6f2]">
      <div className="h-10 w-10 rounded-lg bg-white border border-[#e6e5e0] flex items-center justify-center text-[#3b3e45] mb-3">
        {icon}
      </div>
      <h4 className="text-sm font-semibold text-[#141619]">{title}</h4>
      <p className="text-xs text-[#64676e] max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---------------- PageHeader ----------------
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-6 border-b border-[#e6e5e0]">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#64676e] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#141619]">{title}</h1>
        {description && (
          <p className="text-sm text-[#64676e] mt-1 max-w-2xl leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
