import React from 'react';
import type { BadgeTone } from '../../utils/statusMeta';

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
  violet: 'bg-violet-50 text-violet-800 border-violet-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-600',
  red: 'bg-red-600',
  blue: 'bg-blue-600',
  violet: 'bg-violet-600',
  slate: 'bg-slate-500',
};

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  showDot?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'slate',
  showDot = false,
  icon,
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
  >
    {icon}
    {showDot && <span className={`w-1.5 h-1.5 rounded-full ${DOT_CLASSES[tone]}`} aria-hidden="true" />}
    <span>{label}</span>
  </span>
);
