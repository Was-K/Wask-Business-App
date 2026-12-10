import React from 'react';
import { CheckCircle2, ChefHat, Clock, PackageCheck, Truck, XCircle } from 'lucide-react';
import type { OrderStatus } from '../../types/api';
import { ORDER_STATUS_LABEL } from './orderFormat';

const STATUS_STYLE: Record<OrderStatus, { color: string; icon: React.ReactNode }> = {
  PENDING: { color: 'bg-amber-500/15 text-amber-400 border-amber-500/25', icon: <Clock className="w-3 h-3" /> },
  APPROVED: { color: 'bg-blue-500/15 text-blue-400 border-blue-500/25', icon: <ChefHat className="w-3 h-3" /> },
  PROCESSING: { color: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25', icon: <PackageCheck className="w-3 h-3" /> },
  SHIPPED: { color: 'bg-violet-500/15 text-violet-400 border-violet-500/25', icon: <Truck className="w-3 h-3" /> },
  DELIVERED: { color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25', icon: <CheckCircle2 className="w-3 h-3" /> },
  CANCELLED: { color: 'bg-red-500/15 text-red-400 border-red-500/25', icon: <XCircle className="w-3 h-3" /> },
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.PENDING;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${style.color}`}>
      {style.icon}
      {ORDER_STATUS_LABEL[status] ?? status}
    </span>
  );
};
