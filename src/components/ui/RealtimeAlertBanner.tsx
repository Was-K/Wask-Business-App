import React from 'react';
import { BellRing, RefreshCw, X } from 'lucide-react';
import type { RealtimeEventItem } from '../../hooks/useRealtimeEvents';

interface RealtimeAlertBannerProps {
  event: RealtimeEventItem | null;
  connected: boolean;
  onRefresh?: () => void;
  onDismiss: () => void;
}

export const RealtimeAlertBanner: React.FC<RealtimeAlertBannerProps> = ({
  event,
  connected,
  onRefresh,
  onDismiss,
}) => {
  if (!event) return null;

  const isOrder = event.kind === 'order';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-5 rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm ${
        isOrder
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
          : 'bg-blue-50 border-blue-200 text-blue-900'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
            isOrder ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
          }`}
        >
          <BellRing className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{event.message}</p>
          <p className="text-xs text-slate-600 tabular-nums">
            {connected ? 'Conectado en vivo' : 'Actualización reciente'} ·{' '}
            {new Date(event.receivedAt).toLocaleTimeString('es-PE', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 min-h-[36px]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Actualizar
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso"
          className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white/70"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
