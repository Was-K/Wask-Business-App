import React, { useCallback, useMemo } from 'react';
import { Truck, MapPin, Clock, CheckCircle2, Package } from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { RealtimeAlertBanner } from '../../components/ui/RealtimeAlertBanner';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getOrderStatusMeta } from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { useRealtimeEvents } from '../../hooks/useRealtimeEvents';
import { ordersService } from '../../services/ordersService';
import { formatCurrencyPEN, formatDatePE } from '../../utils/formatters';
import type { Order } from '../../types/api';

function deliveryProgress(status: Order['status']): number {
  switch (status) {
    case 'DELIVERED':
      return 100;
    case 'SHIPPED':
      return 70;
    case 'PROCESSING':
    case 'APPROVED':
      return 35;
    default:
      return 15;
  }
}

function progressBarColor(status: Order['status']): string {
  if (status === 'DELIVERED') return 'bg-emerald-600';
  if (status === 'SHIPPED') return 'bg-violet-600';
  return 'bg-blue-600';
}

const BusinessEntregas: React.FC = () => {
  const fetcher = useCallback(() => ordersService.getBusinessOrders(), []);
  const { data, loading, error, refetch } = useApiResource<Order[]>(fetcher);

  const { connected, lastEvent, dismissLastEvent } = useRealtimeEvents({
    onOrderEvent: () => {
      void refetch();
    },
  });

  const deliveries = useMemo(
    () =>
      (data ?? []).filter(
        (o) =>
          o.status === 'PROCESSING' ||
          o.status === 'APPROVED' ||
          o.status === 'SHIPPED' ||
          o.status === 'DELIVERED',
      ),
    [data],
  );

  const preparingCount = deliveries.filter(
    (d) => d.status === 'PROCESSING' || d.status === 'APPROVED',
  ).length;
  const inTransitCount = deliveries.filter((d) => d.status === 'SHIPPED').length;
  const deliveredCount = deliveries.filter((d) => d.status === 'DELIVERED').length;

  const isEmpty = !loading && !error && deliveries.length === 0;

  return (
    <BusinessLayout
      title="Entregas"
      subtitle="Seguimiento de despachos y entregas a domicilio"
    >
      <RealtimeAlertBanner
        event={lastEvent}
        connected={connected}
        onRefresh={() => void refetch()}
        onDismiss={dismissLastEvent}
      />

      <AsyncSection
        loading={loading}
        error={error}
        isEmpty={isEmpty}
        onRetry={refetch}
        loadingMessage="Cargando entregas…"
        emptyMessage="No hay entregas en curso o completadas todavía."
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                label: 'En preparación',
                value: preparingCount,
                icon: Clock,
                tone: 'bg-blue-50 text-blue-700 border-blue-200',
              },
              {
                label: 'En camino',
                value: inTransitCount,
                icon: Truck,
                tone: 'bg-violet-50 text-violet-700 border-violet-200',
              },
              {
                label: 'Entregadas',
                value: deliveredCount,
                icon: CheckCircle2,
                tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
              },
            ].map((s, i) => (
              <div
                key={i}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm"
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${s.tone}`}
                >
                  <s.icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600">{s.label}</p>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            {deliveries.map((delivery) => {
              const meta = getOrderStatusMeta(delivery.status);
              const progress = deliveryProgress(delivery.status);
              const customerName = delivery.customer
                ? `${delivery.customer.firstName ?? ''} ${delivery.customer.lastName ?? ''}`.trim() ||
                  delivery.customer.email
                : `Cliente ${delivery.customerId.slice(0, 8)}`;

              return (
                <div
                  key={delivery.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
                        <Package className="w-5 h-5 text-blue-600" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                            {delivery.orderNumber ?? delivery.id.slice(0, 8)}
                          </span>
                          <span className="text-xs text-slate-500">·</span>
                          <span className="text-sm font-medium text-slate-700">{customerName}</span>
                          <span className="text-xs text-slate-500">·</span>
                          <span className="text-sm font-semibold text-slate-900 tabular-nums">
                            {formatCurrencyPEN(delivery.grandTotal)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-slate-600">
                          <MapPin className="w-4 h-4 text-slate-500 flex-shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {delivery.deliveryAddress || 'Dirección de entrega en Lima'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 tabular-nums">
                          {formatDatePE(delivery.createdAt)} · {delivery.items?.length ?? 0} producto(s)
                        </p>
                      </div>
                    </div>

                    <StatusBadge label={meta.label} tone={meta.tone} showDot />
                  </div>

                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${progressBarColor(delivery.status)} rounded-full transition-all duration-300`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AsyncSection>
    </BusinessLayout>
  );
};

export default BusinessEntregas;
