import React from 'react';
import { AlertCircle, Loader2, Inbox } from 'lucide-react';

interface AsyncSectionProps {
  loading: boolean;
  error: string | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  loadingMessage?: string;
  onRetry?: () => void;
  children: React.ReactNode;
}

export const AsyncSection: React.FC<AsyncSectionProps> = ({
  loading,
  error,
  isEmpty,
  emptyMessage = 'No hay datos para mostrar',
  loadingMessage = 'Cargando…',
  onRetry,
  children,
}) => {
  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-3 text-slate-600 shadow-sm">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" aria-hidden="true" />
        <span className="text-sm font-medium">{loadingMessage}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-start gap-3 text-red-900">
          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-600" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold text-red-900 mb-1">No se pudo cargar la información</p>
            <p className="text-sm text-red-800">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 px-4 py-2 bg-white hover:bg-red-100 text-red-800 border border-red-300 rounded-xl text-sm font-semibold min-h-[40px]"
              >
                Reintentar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center gap-3 text-slate-600 shadow-sm text-center">
        <Inbox className="w-8 h-8 text-slate-400" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-700">{emptyMessage}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-sm font-medium min-h-[40px]"
          >
            Recargar
          </button>
        )}
      </div>
    );
  }

  return <>{children}</>;
};
