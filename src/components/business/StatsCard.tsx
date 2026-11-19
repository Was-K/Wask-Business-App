import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
  prefix?: string;
  decimalPlaces?: number;
  change: string;
  changeType: 'up' | 'down' | 'neutral';
  accentColor?: 'blue' | 'cyan' | 'violet' | 'emerald' | 'amber' | 'red';
}

const ACCENT_MAP: Record<
  NonNullable<StatsCardProps['accentColor']>,
  { bg: string; text: string; border: string }
> = {
  blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  cyan: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  violet: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  red: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
};

export const StatsCard: React.FC<StatsCardProps> = ({
  icon: Icon,
  label,
  value,
  suffix = '',
  prefix = '',
  decimalPlaces = 0,
  change,
  changeType,
  accentColor = 'blue',
}) => {
  const colors = ACCENT_MAP[accentColor] ?? ACCENT_MAP.blue;

  const changeColor =
    changeType === 'up'
      ? 'text-emerald-700'
      : changeType === 'down'
      ? 'text-red-700'
      : 'text-slate-600';

  const changeIcon =
    changeType === 'up' ? '↑' : changeType === 'down' ? '↓' : '·';

  const safeValue = Number.isFinite(value) ? value : 0;
  const formattedValue = safeValue.toLocaleString('es-PE', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm hover:border-slate-300">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-600 mb-1.5">{label}</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
            {prefix}
            {formattedValue}
            {suffix}
          </p>
        </div>
        <div
          className={`w-11 h-11 rounded-xl ${colors.bg} border ${colors.border} flex items-center justify-center flex-shrink-0`}
        >
          <Icon className={`w-5 h-5 ${colors.text}`} aria-hidden="true" />
        </div>
      </div>

      {change && (
        <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-slate-100">
          <span className={`text-xs font-semibold tabular-nums ${changeColor}`}>
            {changeIcon} {change}
          </span>
        </div>
      )}
    </div>
  );
};
