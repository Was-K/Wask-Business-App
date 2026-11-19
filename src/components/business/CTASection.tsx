import React from 'react';
import { Plus } from 'lucide-react';

interface CTASectionProps {
  onAddProduct?: () => void;
}

export const CTASection: React.FC<CTASectionProps> = ({ onAddProduct }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            ¿Listo para añadir un nuevo producto?
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md">
            Expande tu catálogo con fotos, precio en soles y stock inicial por almacén.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddProduct}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Añadir Producto</span>
        </button>
      </div>
    </div>
  );
};
