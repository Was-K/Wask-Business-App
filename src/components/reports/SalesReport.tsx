import React from 'react';
import { CheckCircle2, DollarSign, Receipt, XCircle } from 'lucide-react';
import type { OrderAnalytics, SalesSummary } from '../../services/analyticsService';
import { ORDER_STATUS_LABEL, formatMoney } from '../orders/orderFormat';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return `${MONTHS[month - 1] ?? key} ${year}`;
}

const card = 'bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl';

/** KPIs + ventas mensuales + top productos + pedidos por estado (negocio o plataforma). */
export const SalesReport: React.FC<{ summary: SalesSummary | null; orders: OrderAnalytics | null }> = ({ summary, orders }) => {
  const byStatus = orders?.byStatus ?? [];
  const total = byStatus.reduce((sum, r) => sum + r.count, 0);
  const cancelled = byStatus.find((r) => r.status === 'CANCELLED')?.count ?? 0;
  const delivered = byStatus.find((r) => r.status === 'DELIVERED')?.count ?? 0;
  const revenue = byStatus.filter((r) => r.status !== 'CANCELLED').reduce((sum, r) => sum + r.revenue, 0);
  const nonCancelled = total - cancelled;
  const maxMonthly = Math.max(1, ...(orders?.monthly ?? []).map((m) => m.revenue));

  const kpis = [
    { label: 'Ventas', value: formatMoney(summary?.totalRevenue ?? revenue), sub: 'Sin cancelados', icon: DollarSign, color: 'text-emerald-400' },
    { label: 'Ticket promedio', value: formatMoney(nonCancelled ? revenue / nonCancelled : 0), sub: `${nonCancelled} pedidos`, icon: Receipt, color: 'text-blue-400' },
    { label: 'Entregados', value: String(delivered), sub: total ? `${Math.round((delivered / total) * 100)}% del total` : '—', icon: CheckCircle2, color: 'text-violet-400' },
    { label: 'Cancelados', value: String(cancelled), sub: total ? `${Math.round((cancelled / total) * 100)}% del total` : '—', icon: XCircle, color: 'text-red-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className={`${card} p-5`}>
            <div className="flex items-center gap-2 mb-3">
              <k.icon className={`w-4 h-4 ${k.color}`} />
              <p className="text-xs text-white/45">{k.label}</p>
            </div>
            <p className="text-2xl font-bold text-white">{k.value}</p>
            <p className="text-xs text-white/35 mt-1">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className={`${card} overflow-hidden`}>
          <div className="px-6 py-4 border-b border-white/[0.06]">
            <h3 className="text-sm font-semibold text-white">Ventas de los últimos 6 meses</h3>
          </div>
          <div className="p-6 space-y-3">
            {(orders?.monthly ?? []).map((m) => (
              <div key={m.month} className="flex items-center gap-3 text-sm">
                <span className="w-20 text-white/50 capitalize">{monthLabel(m.month)}</span>
                <div className="flex-1 h-2.5 bg-white/[0.05] rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500/80 rounded-full" style={{ width: `${(m.revenue / maxMonthly) * 100}%` }} />
                </div>
                <span className="w-28 text-right font-semibold text-white/85">{formatMoney(m.revenue)}</span>
                <span className="w-20 text-right text-xs text-white/40">{m.orders} pedidos</span>
              </div>
            ))}
            {!orders?.monthly?.length && <p className="text-sm text-white/40">Sin ventas todavía.</p>}
          </div>
        </div>

        <div className={`${card} overflow-hidden`}>
          <div className="px-6 py-4 border-b border-white/[0.06]">
            <h3 className="text-sm font-semibold text-white">Productos más vendidos</h3>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {(orders?.topProducts ?? []).map((p, idx) => (
              <div key={p.productId} className="flex items-center justify-between px-6 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-blue-500/12 border border-blue-500/15 flex items-center justify-center text-xs font-bold text-blue-400">{idx + 1}</span>
                  <span className="text-sm text-white/80">{p.name}</span>
                </div>
                <div className="flex items-center gap-5">
                  <span className="text-xs text-white/40">{p.units} uds</span>
                  <span className="text-sm font-bold text-emerald-400">{formatMoney(p.revenue)}</span>
                </div>
              </div>
            ))}
            {!orders?.topProducts?.length && <p className="px-6 py-4 text-sm text-white/40">Sin ventas todavía.</p>}
          </div>
        </div>
      </div>

      {byStatus.length > 0 && (
        <div className={`${card} p-6`}>
          <h3 className="text-sm font-semibold text-white mb-4">Pedidos por estado</h3>
          <div className="flex flex-wrap gap-3">
            {byStatus.map((r) => (
              <div key={r.status} className="px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                <p className="text-xs text-white/45">{ORDER_STATUS_LABEL[r.status]}</p>
                <p className="text-lg font-bold text-white">{r.count}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
