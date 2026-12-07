import React from 'react';
import { ScoreBreakdown } from '../../types';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-teal-500/40 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-navy-900 text-white hover:bg-navy-800 shadow-sm',
    secondary: 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm',
    outline: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
    ghost: 'text-slate-700 hover:bg-slate-100',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm'
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base'
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({
  className = '',
  children
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200/90 shadow-soft ${className}`}>
      {children}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  OPEN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  RESERVED: 'bg-amber-50 text-amber-800 border-amber-200',
  RETURNED: 'bg-teal-50 text-teal-800 border-teal-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
  FLAGGED: 'bg-rose-50 text-rose-700 border-rose-200',
  EXPIRED: 'bg-slate-100 text-slate-500 border-slate-200',
  LOST: 'bg-rose-50 text-rose-700 border-rose-200',
  FOUND: 'bg-teal-50 text-teal-800 border-teal-200',
  STRONG: 'bg-teal-600 text-white border-teal-600',
  POSSIBLE: 'bg-amber-100 text-amber-900 border-amber-200',
  SUGGESTED: 'bg-sky-50 text-sky-700 border-sky-200',
  DISMISSED: 'bg-slate-100 text-slate-500 border-slate-200',
  CLAIMED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  UNDER_REVIEW: 'bg-sky-50 text-sky-800 border-sky-200',
  APPROVED: 'bg-teal-50 text-teal-800 border-teal-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SUSPENDED: 'bg-rose-50 text-rose-700 border-rose-200',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-800 border-amber-200'
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}
    >
      {label || status.replace(/_/g, ' ')}
    </span>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse space-y-3">
      <div className="flex justify-between">
        <div className="h-4 w-20 bg-slate-200 rounded" />
        <div className="h-4 w-16 bg-slate-200 rounded-full" />
      </div>
      <div className="h-5 w-3/4 bg-slate-200 rounded" />
      <div className="h-3 w-full bg-slate-100 rounded" />
      <div className="h-3 w-2/3 bg-slate-100 rounded" />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md mt-1">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ScoreBreakdownCard({ breakdown }: { breakdown: ScoreBreakdown }) {
  const rows = [
    { key: 'Category', item: breakdown.category },
    { key: 'Name & Keywords', item: breakdown.nameSimilarity },
    { key: 'Campus Location', item: breakdown.location },
    { key: 'Date Proximity', item: breakdown.dateProximity },
    { key: 'Colour', item: breakdown.colour },
    { key: 'Brand / Model', item: breakdown.brandModel }
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-500 pb-1 border-b border-slate-100">
        <span>
          Raw Score: <strong className="text-slate-800">{breakdown.rawEarned}</strong> /{' '}
          {breakdown.maxPossible} applicable points
        </span>
        <span className="font-semibold text-teal-700">
          Normalized: {breakdown.normalizedScore}%
        </span>
      </div>
      {rows.map(({ key, item }) => {
        const pct = item.included && item.weight > 0 ? Math.min(100, (item.earned / item.weight) * 100) : 0;
        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800">{key}</span>
              <span className={item.included ? 'text-slate-700 font-semibold' : 'text-slate-400 italic'}>
                {item.included ? `${item.earned} / ${item.weight}` : 'Excluded (not provided)'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  !item.included ? 'bg-slate-200' : pct >= 75 ? 'bg-teal-500' : pct >= 40 ? 'bg-amber-400' : 'bg-slate-400'
                }`}
                style={{ width: `${item.included ? pct : 0}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">{item.reason}</p>
          </div>
        );
      })}
    </div>
  );
}
