import React, { useCallback, useMemo } from 'react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { Bike, CheckCircle2, Clock, MapPin, Package, Phone, Truck } from 'lucide-react';
import { useApiResource, usePolling } from '../../hooks/useApiResource';
import { ordersService } from '../../services/ordersService';
import type { Order, OrderStatus } from '../../types/api';
import { OrderStatusBadge } from '../../components/orders/OrderStatusBadge';
import { formatDateTime, formatMoney, minutesSince, personName } from '../../components/orders/orderFormat';

/** Avance visual del despacho: preparando → listo → en camino → entregado. */
const PROGRESS: Partial<Record<OrderStatus, number>> = {
  APPROVED: 25,
  PROCESSING: 50,
  SHIPPED: 80,
  DELIVERED: 100,
};

function isToday(iso?: string): boolean {
  if (!iso) return false;
  return new Date(iso).toDateString() === new Date().toDateString();
}

const BusinessEntregas: React.FC = () => {
  const fetcher = useCallback(() => ordersService.getBusinessOrders(), []);
  const { data, loading, error, refetch } = useApiResource<Order[]>(fetcher);
  usePolling(refetch, 20_000);

  const { inProgress, deliveredToday, waitingRider } = useMemo(() => {
    const orders = data ?? [];
    return {
      inProgress: orders.filter((o) => ['APPROVED', 'PROCESSING', 'SHIPPED'].includes(o.status)),
      deliveredToday: orders.filter((o) => o.status === 'DELIVERED' && isToday(o.updatedAt)),
      waitingRider: orders.filter((o) => ['APPROVED', 'PROCESSING'].includes(o.status) && !o.deliveryUser),
    };
  }, [data]);

  const shipments = [...inProgress, ...deliveredToday];

  return (
    <BusinessLayout title="Entregas" subtitle="Seguimiento de despachos y repartidores">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Esperando repartidor', value: waitingRider.length, icon: Clock, color: 'text-amber-400' },
            { label: 'En camino', value: inProgress.filter((o) => o.status === 'SHIPPED').length, icon: Truck, color: 'text-violet-400' },
            { label: 'Entregadas hoy', value: deliveredToday.length, icon: CheckCircle2, color: 'text-emerald-400' },
          ].map((s) => (
            <div key={s.label} className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-5 flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl bg-white/[0.06] flex items-center justify-center ${s.color}`}>
                <s.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-white/40">{s.label}</p>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        <AsyncSection
          loading={loading}
          error={error && !data ? error : null}
          isEmpty={!loading && shipments.length === 0}
          onRetry={refetch}
          loadingMessage="Cargando entregas…"
          emptyMessage="No hay despachos en curso. Cuando aceptes un pedido, aparecerá aquí con su repartidor."
        >
          <div className="space-y-4">
            {shipments.map((order) => (
              <div key={order.id} className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-6 hover:border-white/[0.15] transition-all">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/12 border border-blue-500/15 flex items-center justify-center flex-shrink-0 mt-1">
                      <Package className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-bold text-white">{personName(order.customer)}</span>
                        <span className="text-xs text-white/30">•</span>
                        <span className="text-xs text-blue-400/70 font-mono">{order.orderNumber}</span>
                        <span className="text-xs text-white/30">• {formatMoney(order.grandTotal)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-white/50">
                        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                        {order.deliveryAddress ?? 'Sin dirección'}
                      </div>
                      <p className="text-xs text-white/30 mt-1">
                        Pedido {formatDateTime(order.createdAt)} · hace {minutesSince(order.createdAt)} min
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-start lg:items-end gap-2">
                    <OrderStatusBadge status={order.status} />
                    {order.deliveryUser ? (
                      <div className="text-xs text-white/60 flex items-center gap-1.5">
                        <Bike className="w-3.5 h-3.5 text-blue-400" />
                        {personName(order.deliveryUser)}
                        {order.deliveryUser.phone && (
                          <a href={`tel:${order.deliveryUser.phone}`} className="ml-1 text-blue-400 hover:underline inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />{order.deliveryUser.phone}
                          </a>
                        )}
                      </div>
                    ) : order.status === 'SHIPPED' ? (
                      <span className="text-xs text-white/40">Repartidor de la tienda</span>
                    ) : (
                      <span className="text-xs text-amber-400/80">Buscando repartidor WAS-K…</span>
                    )}
                  </div>
                </div>

                <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${order.status === 'DELIVERED' ? 'bg-emerald-500' : order.status === 'SHIPPED' ? 'bg-violet-500' : 'bg-blue-500'}`}
                    style={{ width: `${PROGRESS[order.status] ?? 0}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-white/30 mt-2">
                  <span>Preparando</span><span>Listo</span><span>En camino</span><span>Entregado</span>
                </div>
              </div>
            ))}
          </div>
        </AsyncSection>
      </div>
    </BusinessLayout>
  );
};

export default BusinessEntregas;
