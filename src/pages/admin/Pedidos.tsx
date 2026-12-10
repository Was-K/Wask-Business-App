import React, { useCallback, useMemo, useState } from 'react';
import { Bike, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { useApiResource, usePolling } from '../../hooks/useApiResource';
import { ordersService } from '../../services/ordersService';
import type { Order, OrderStatus } from '../../types/api';
import { OrderStatusBadge } from '../../components/orders/OrderStatusBadge';
import { OrderDetailDrawer } from '../../components/orders/OrderDetailDrawer';
import {
  ACTIVE_STATUSES,
  ORDER_STATUS_LABEL,
  formatDateTime,
  formatMoney,
  minutesSince,
  personName,
} from '../../components/orders/orderFormat';

const STATUS_FILTERS: (OrderStatus | 'ACTIVE' | 'ALL')[] = ['ACTIVE', 'ALL', 'PENDING', 'APPROVED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

/** Monitor de toda la operación. Un pedido que espera mucho se resalta. */
const Pedidos: React.FC = () => {
  const fetcher = useCallback(() => ordersService.getOrders(), []);
  const { data, loading, error, refetch } = useApiResource<Order[]>(fetcher);
  usePolling(refetch, 20_000);

  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('ACTIVE');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const orders = useMemo(() => data ?? [], [data]);
  const visible = orders.filter((o) =>
    filter === 'ALL' ? true : filter === 'ACTIVE' ? ACTIVE_STATUSES.includes(o.status) : o.status === filter,
  );
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const cancel = async (order: Order) => {
    setActionError(null);
    try {
      await ordersService.updateOrderStatus(order.id, { status: 'CANCELLED', message: 'Cancelado por WAS-K' });
      await refetch({ silent: true });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo cancelar');
    }
  };

  /** Alerta operativa: pendiente >10 min o sin repartidor >15 min. */
  const isLate = (o: Order) =>
    (o.status === 'PENDING' && minutesSince(o.createdAt) > 10) ||
    (['APPROVED', 'PROCESSING'].includes(o.status) && !o.deliveryUser && minutesSince(o.createdAt) > 15);

  const late = orders.filter(isLate);

  return (
    <AdminLayout title="Pedidos" subtitle="Monitor de todos los pedidos de la plataforma">
      <div className="space-y-6">
        {late.length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
            {late.length} pedido(s) demorado(s): sin respuesta de la tienda o sin repartidor. Revisa y contacta a la tienda.
          </div>
        )}
        {actionError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex justify-between">
            {actionError}
            <button onClick={() => setActionError(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                filter === f ? 'bg-white/15 text-white border-white/20' : 'text-white/50 hover:text-white hover:bg-white/[0.06] border-transparent'
              }`}
            >
              {f === 'ACTIVE' ? 'En curso' : f === 'ALL' ? 'Todos' : ORDER_STATUS_LABEL[f]}
              <span className="ml-1.5 text-white/40">
                {f === 'ALL' ? orders.length : f === 'ACTIVE' ? orders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length : orders.filter((o) => o.status === f).length}
              </span>
            </button>
          ))}
        </div>

        <AsyncSection
          loading={loading}
          error={error && !data ? error : null}
          onRetry={refetch}
          isEmpty={!loading && visible.length === 0}
          emptyMessage="No hay pedidos en esta vista."
          loadingMessage="Cargando pedidos…"
        >
          <div className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                    {['Pedido', 'Tienda', 'Cliente', 'Total', 'Repartidor', 'Estado'].map((c) => (
                      <th key={c} className="px-5 py-3.5 text-left text-[11px] font-semibold text-white/40 uppercase tracking-wider">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedId(o.id)}
                      className={`cursor-pointer border-b border-white/[0.05] last:border-b-0 hover:bg-white/[0.03] ${isLate(o) ? 'bg-amber-500/[0.06]' : ''}`}
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-mono text-white/80 whitespace-nowrap">{o.orderNumber}</p>
                        <p className={`text-xs ${isLate(o) ? 'text-amber-400' : 'text-white/35'}`}>{formatDateTime(o.createdAt)} · {minutesSince(o.createdAt)} min</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-white/80">{o.business?.companyName ?? '—'}</td>
                      <td className="px-5 py-4 text-sm text-white/70">{personName(o.customer)}</td>
                      <td className="px-5 py-4 text-sm font-semibold text-white/85 whitespace-nowrap">{formatMoney(o.grandTotal)}</td>
                      <td className="px-5 py-4 text-sm text-white/60">
                        {o.deliveryUser ? <span className="inline-flex items-center gap-1.5"><Bike className="w-3.5 h-3.5" />{personName(o.deliveryUser)}</span> : '—'}
                      </td>
                      <td className="px-5 py-4"><OrderStatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </AsyncSection>
      </div>

      {selected && (
        <OrderDetailDrawer
          order={selected}
          showBusiness
          onClose={() => setSelectedId(null)}
          actions={
            ['PENDING', 'APPROVED', 'PROCESSING'].includes(selected.status) ? (
              <button
                onClick={() => cancel(selected)}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/25 rounded-lg text-sm font-semibold"
              >
                Cancelar pedido
              </button>
            ) : undefined
          }
        />
      )}
    </AdminLayout>
  );
};

export default Pedidos;
