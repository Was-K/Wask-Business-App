import React, { useCallback } from 'react';
import { Download } from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { SalesReport } from '../../components/reports/SalesReport';
import { useApiResource } from '../../hooks/useApiResource';
import { analyticsService } from '../../services/analyticsService';
import { ordersService } from '../../services/ordersService';
import { ORDER_STATUS_LABEL, paymentLabel, personName } from '../../components/orders/orderFormat';
import type { Order } from '../../types/api';

/** Descarga el historial de pedidos como CSV (se abre en Excel). */
function downloadCsv(orders: Order[]): void {
  const header = ['Pedido', 'Fecha', 'Cliente', 'Estado', 'Pago', 'Subtotal', 'Delivery', 'Total', 'Repartidor'];
  const rows = orders.map((o) => [
    o.orderNumber ?? o.id,
    o.createdAt ? new Date(o.createdAt).toLocaleString('es-PE') : '',
    personName(o.customer),
    ORDER_STATUS_LABEL[o.status],
    paymentLabel(o.paymentMethod),
    Number(o.subtotal ?? 0).toFixed(2),
    Number(o.deliveryFee ?? 0).toFixed(2),
    Number(o.grandTotal ?? 0).toFixed(2),
    o.deliveryUser ? personName(o.deliveryUser) : '',
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
    .join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pedidos-wask-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const BusinessReportes: React.FC = () => {
  const fetcher = useCallback(async () => {
    const [summary, orders, list] = await Promise.all([
      analyticsService.getAnalyticsSummary(),
      analyticsService.getOrderAnalytics(),
      ordersService.getBusinessOrders(),
    ]);
    return { summary, orders, list };
  }, []);
  const { data, loading, error, refetch } = useApiResource(fetcher);

  return (
    <BusinessLayout title="Reportes" subtitle="Métricas de tu negocio y exportación de pedidos">
      <AsyncSection loading={loading} error={error} onRetry={refetch} loadingMessage="Cargando reportes…">
        <div className="space-y-6">
          <div className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Exportar pedidos</h3>
              <p className="text-xs text-white/40">Últimos {data?.list.length ?? 0} pedidos en CSV (Excel), para tu contabilidad.</p>
            </div>
            <button
              onClick={() => data && downloadCsv(data.list)}
              disabled={!data?.list.length}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold rounded-xl disabled:opacity-40"
            >
              <Download className="w-4 h-4" />Descargar CSV
            </button>
          </div>
          <SalesReport summary={data?.summary ?? null} orders={data?.orders ?? null} />
        </div>
      </AsyncSection>
    </BusinessLayout>
  );
};

export default BusinessReportes;
