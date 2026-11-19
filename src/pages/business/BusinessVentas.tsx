import React, { useCallback } from 'react';
import { DollarSign, TrendingUp, ShoppingBag } from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { RealtimeAlertBanner } from '../../components/ui/RealtimeAlertBanner';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getOrderStatusMeta } from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { useRealtimeEvents } from '../../hooks/useRealtimeEvents';
import { analyticsService, type AnalyticsSummary } from '../../services/analyticsService';
import { ENABLE_MOCKS } from '../../services/env';
import { formatCurrencyPEN, normalizeOrderAnalytics } from '../../utils/formatters';
import type { OrderMonthlyMetric } from '../../types/api';

const BusinessVentas: React.FC = () => {
  const fetchAnalytics = useCallback(async () => {
    const [summary, orders] = await Promise.allSettled([
      analyticsService.getAnalyticsSummary(),
      analyticsService.getOrderAnalytics(),
    ]);
    return {
      summary: summary.status === 'fulfilled' ? (summary.value as AnalyticsSummary) : null,
      orders: orders.status === 'fulfilled' ? orders.value : null,
    };
  }, []);

  const { data, loading, error, refetch } = useApiResource(fetchAnalytics);

  const { connected, lastEvent, dismissLastEvent } = useRealtimeEvents({
    onOrderEvent: () => {
      void refetch();
    },
  });

  const s = data?.summary ?? null;
  const parsedOrders = normalizeOrderAnalytics(data?.orders);
  const isEmpty = !loading && !error && !s && parsedOrders.monthly.length === 0;

  const monthlyColumns: DataTableColumn<OrderMonthlyMetric>[] = [
    {
      key: 'month',
      header: 'Mes',
      render: (row) => <span className="font-semibold text-slate-900">{row.month}</span>,
    },
    {
      key: 'revenue',
      header: 'Ingresos',
      render: (row) => (
        <span className="font-bold text-slate-900 tabular-nums">
          {formatCurrencyPEN(row.revenue)}
        </span>
      ),
    },
    {
      key: 'orders',
      header: 'Pedidos',
      render: (row) => (
        <span className="text-slate-700 tabular-nums">{row.orders}</span>
      ),
    },
    {
      key: 'averageTicket',
      header: 'Venta promedio',
      render: (row) => (
        <span className="text-slate-800 font-medium tabular-nums">
          {formatCurrencyPEN(row.averageTicket)}
        </span>
      ),
    },
  ];

  return (
    <BusinessLayout title="Ventas" subtitle="Análisis de ingresos, estados y productos líderes">
      <RealtimeAlertBanner
        event={lastEvent}
        connected={connected}
        onRefresh={() => void refetch()}
        onDismiss={dismissLastEvent}
      />

      <AsyncSection
        loading={loading}
        error={error}
        onRetry={refetch}
        isEmpty={isEmpty && !ENABLE_MOCKS}
        emptyMessage="No hay datos de ventas disponibles aún."
        loadingMessage="Cargando métricas de ventas…"
      >
        <div className="space-y-6">
          {/* Summary KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-slate-600">Ingresos Totales</p>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {formatCurrencyPEN(s?.totalRevenue)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-blue-600" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-slate-600">Pedidos Completados</p>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {s?.completedOrders !== undefined ? String(s.completedOrders) : '—'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-violet-700" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-slate-600">Venta Promedio</p>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {formatCurrencyPEN(s?.averageTicket)}
              </p>
            </div>
          </div>

          {/* Orders by Status */}
          {parsedOrders.byStatus.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Distribución de pedidos por estado
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {parsedOrders.byStatus.map((entry) => {
                  const meta = getOrderStatusMeta(entry.status);
                  return (
                    <div
                      key={entry.status}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2"
                    >
                      <StatusBadge label={meta.label} tone={meta.tone} showDot />
                      <p className="text-xl font-bold text-slate-900 tabular-nums">
                        {entry.count}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Monthly Sales Table */}
          {parsedOrders.monthly.length > 0 ? (
            <DataTable
              title="Ventas Mensuales"
              subtitle="Evolución mensual de ingresos y venta promedio"
              ariaLabel="Ventas mensuales"
              columns={monthlyColumns}
              data={parsedOrders.monthly}
              rowKey={(row, idx) => `${row.month}-${idx}`}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-slate-600 text-sm shadow-sm">
              Datos de ventas mensuales aún no disponibles.
            </div>
          )}

          {/* Top Products */}
          {parsedOrders.topProducts.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                  Productos Más Vendidos
                </h2>
              </div>
              <div className="divide-y divide-slate-200">
                {parsedOrders.topProducts.map((product, idx) => (
                  <div
                    key={`${product.name}-${idx}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-xs font-bold text-blue-700 tabular-nums flex-shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {product.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-5 flex-shrink-0 tabular-nums">
                      <span className="text-xs font-medium text-slate-600">
                        {product.units} unidades
                      </span>
                      <span className="text-sm font-bold text-emerald-700">
                        {formatCurrencyPEN(product.revenue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </AsyncSection>
    </BusinessLayout>
  );
};

export default BusinessVentas;
