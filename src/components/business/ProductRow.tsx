import React from 'react';
import { Edit, Trash2, Eye } from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';

export interface Product {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: string;
  status: 'En Stock' | 'Bajo Stock' | 'Agotado';
}

interface ProductRowProps {
  product: Product;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onView?: (id: string) => void;
}

export const ProductRow: React.FC<ProductRowProps> = ({
  product,
  onEdit,
  onDelete,
  onView,
}) => {
  const stockColor =
    product.stock > 20
      ? 'text-emerald-700'
      : product.stock > 5
      ? 'text-amber-700'
      : 'text-red-700';

  const tone =
    product.status === 'En Stock'
      ? 'emerald'
      : product.status === 'Bajo Stock'
      ? 'amber'
      : 'red';

  return (
    <tr className="hover:bg-slate-50 border-b border-slate-200 last:border-b-0">
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-blue-700">
              {product.name.charAt(0)}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{product.name}</p>
            <p className="text-xs text-slate-600 font-mono">{product.id}</p>
          </div>
        </div>
      </td>

      <td className="px-5 py-3.5">
        <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-xs font-medium text-slate-700">
          {product.category}
        </span>
      </td>

      <td className="px-5 py-3.5">
        <div className="flex items-center gap-1.5 tabular-nums">
          <span className={`text-sm font-bold ${stockColor}`}>{product.stock}</span>
          <span className="text-xs text-slate-600">unidades</span>
        </div>
      </td>

      <td className="px-5 py-3.5">
        <span className="text-sm font-semibold text-slate-900 tabular-nums">{product.price}</span>
      </td>

      <td className="px-5 py-3.5">
        <StatusBadge label={product.status} tone={tone} showDot />
      </td>

      <td className="px-5 py-3.5">
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => onView?.(product.id)}
            aria-label="Ver detalles"
            className="p-2 hover:bg-blue-50 rounded-lg text-slate-600 hover:text-blue-700 min-h-[38px] min-w-[38px] inline-flex items-center justify-center"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(product.id)}
            aria-label="Editar"
            className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-900 min-h-[38px] min-w-[38px] inline-flex items-center justify-center"
          >
            <Edit className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(product.id)}
            aria-label="Eliminar"
            className="p-2 hover:bg-red-50 rounded-lg text-slate-600 hover:text-red-700 min-h-[38px] min-w-[38px] inline-flex items-center justify-center"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </td>
    </tr>
  );
};
