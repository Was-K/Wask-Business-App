import React, { useCallback, useMemo, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { PrintReportModal } from '../../components/ui/PrintReportModal';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { useApiResource } from '../../hooks/useApiResource';
import { analyticsService } from '../../services/analyticsService';
import { businessService } from '../../services/businessService';
import { ordersService } from '../../services/ordersService';
import { inventoryService } from '../../services/inventoryService';
import {
  formatCurrencyPEN,
  formatDatePE,
  normalizeOrderAnalytics,
} from '../../utils/formatters';
import {
  computeIgvBreakdown,
  downloadExcelCsv,
  type PrintableReportPayload,
  type ReportKind,
} from '../../utils/reportExport';

const BusinessReportes: React.FC = () => {
  const fetcher = useCallback(async () => {
    const [summaryRes, ordersAnalyticsRes, bizRes, ordersListRes, invRes] =
      await Promise.allSettled([
        analyticsService.getAnalyticsSummary(),
        analyticsService.getOrderAnalytics(),
        businessService.getMyBusiness(),
        ordersService.getBusinessOrders(),
        inventoryService.getMyInventory(),
      ]);

    if (
      summaryRes.status === 'rejected' &&
      ordersAnalyticsRes.status === 'rejected' &&
      ordersListRes.status === 'rejected' &&
      invRes.status === 'rejected'
    ) {
      throw new Error('No se pudieron cargar los datos de reportes.');
    }

    return {
      summary: summaryRes.status === 'fulfilled' ? summaryRes.value : null,
      orderAnalytics:
        ordersAnalyticsRes.status === 'fulfilled' ? ordersAnalyticsRes.value : null,
      business: bizRes.status === 'fulfilled' ? bizRes.value : null,
      orders: ordersListRes.status === 'fulfilled' ? ordersListRes.value : [],
      inventory: invRes.status === 'fulfilled' ? invRes.value : [],
    };
  }, []);

  const { data, loading, error, refetch } = useApiResource(fetcher);

  const [reportType, setReportType] = useState<ReportKind>('Ventas');
  const [printReport, setPrintReport] = useState<PrintableReportPayload | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const summary = useMemo(
    () => (data?.summary ?? {}) as Record<string, unknown>,
    [data?.summary],
  );
  const parsedAnalytics = useMemo(
    () => normalizeOrderAnalytics(data?.orderAnalytics),
    [data?.orderAnalytics],
  );

  const kpis = useMemo(() => {
    if (!data?.summary) return [];
    return [
      {
        label: 'Ingresos Promedio',
        value: formatCurrencyPEN(Number(summary.averageMonthlyRevenue ?? 0)),
        sub: 'Mensual',
        color: 'text-emerald-700',
        bg: 'bg-emerald-50 border-emerald-200',
      },
      {
        label: 'Crecimiento',
        value: `${summary.growthRate ?? 0}%`,
        sub: 'Interanual',
        color: 'text-blue-700',
        bg: 'bg-blue-50 border-blue-200',
      },
      {
        label: 'Margen Bruto',
        value: `${summary.grossMargin ?? 0}%`,
        sub: 'Este trimestre',
        color: 'text-violet-700',
        bg: 'bg-violet-50 border-violet-200',
      },
      {
        label: 'Tasa Retención',
        value: `${summary.retentionRate ?? 0}%`,
        sub: 'Clientes activos',
        color: 'text-sky-700',
        bg: 'bg-sky-50 border-sky-200',
      },
    ];
  }, [data?.summary, summary]);

  const activeReportPayload = useMemo((): PrintableReportPayload => {
    const companyName = data?.business?.companyName || 'Comercio Wask';
    const ruc = data?.business?.businessIdentifier || 'Sin RUC registrado';
    const generatedAt = new Date().toLocaleString('es-PE');
    const summaryKpis = kpis.map((k) => ({ label: k.label, value: k.value }));

    if (reportType === 'Inventario') {
      const items = data?.inventory ?? [];
      let totalValuation = 0;
      const rows = items.map((item) => {
        const unitPrice = Number(item.product?.price ?? 0);
        const lineValue = unitPrice * (Number(item.availableStock) || 0);
        totalValuation += lineValue;
        const status =
          item.availableStock <= 0
            ? 'Agotado'
            : item.minimumStock && item.availableStock <= item.minimumStock
            ? 'Stock bajo'
            : 'Óptimo';
        return [
          item.product?.sku ?? '—',
          item.product?.name ?? '—',
          item.warehouse?.name ?? 'Tienda principal',
          item.availableStock,
          item.reservedStock ?? 0,
          formatCurrencyPEN(unitPrice),
          formatCurrencyPEN(lineValue),
          status,
        ];
      });

      return {
        title: 'Reporte de Inventario Valorizado',
        kind: 'Inventario',
        companyName,
        ruc,
        generatedAt,
        kpis: [
          { label: 'Productos activos', value: String(items.length) },
          {
            label: 'Unidades totales',
            value: String(items.reduce((a, b) => a + (Number(b.availableStock) || 0), 0)),
          },
          { label: 'Valorizado total', value: formatCurrencyPEN(totalValuation) },
          ...summaryKpis.slice(0, 1),
        ],
        headers: [
          'Código',
          'Producto',
          'Tienda',
          'Disponible',
          'En pedidos',
          'Precio Unit.',
          'Valorizado',
          'Estado',
        ],
        rows,
        totalAmount: totalValuation,
      };
    }

    if (reportType === 'Pedidos') {
      const orders = data?.orders ?? [];
      let totalOrdersAmount = 0;
      const rows = orders.map((o) => {
        const gt = Number(o.grandTotal ?? 0);
        totalOrdersAmount += gt;
        const igv = computeIgvBreakdown(gt);
        const customerName = o.customer
          ? `${o.customer.firstName ?? ''} ${o.customer.lastName ?? ''}`.trim() ||
            o.customer.email
          : o.customerId.slice(0, 8);
        return [
          o.orderNumber ?? o.id.slice(0, 8),
          formatDatePE(o.createdAt),
          customerName,
          o.items?.length ?? 0,
          formatCurrencyPEN(igv.subtotal),
          formatCurrencyPEN(igv.igv),
          formatCurrencyPEN(gt),
          o.status,
        ];
      });

      return {
        title: 'Reporte Detallado de Pedidos',
        kind: 'Pedidos',
        companyName,
        ruc,
        generatedAt,
        kpis: [
          { label: 'Total pedidos', value: String(orders.length) },
          {
            label: 'Entregados',
            value: String(orders.filter((o) => o.status === 'DELIVERED').length),
          },
          { label: 'Total facturado', value: formatCurrencyPEN(totalOrdersAmount) },
          {
            label: 'IGV (18%)',
            value: formatCurrencyPEN(computeIgvBreakdown(totalOrdersAmount).igv),
          },
        ],
        headers: [
          'N° Pedido',
          'Fecha',
          'Cliente',
          'Productos',
          'Base (S/)',
          'IGV 18%',
          'Total (S/)',
          'Estado',
        ],
        rows,
        totalAmount: totalOrdersAmount,
      };
    }

    // Ventas (default)
    const monthly = parsedAnalytics.monthly;
    const rows =
      monthly.length > 0
        ? monthly.map((m) => {
            const igv = computeIgvBreakdown(m.revenue);
            return [
              m.month,
              m.orders,
              formatCurrencyPEN(igv.subtotal),
              formatCurrencyPEN(igv.igv),
              formatCurrencyPEN(m.revenue),
              formatCurrencyPEN(m.averageTicket),
            ];
          })
        : (data?.orders ?? []).map((o) => {
            const gt = Number(o.grandTotal ?? 0);
            const igv = computeIgvBreakdown(gt);
            return [
              o.orderNumber ?? o.id.slice(0, 8),
              1,
              formatCurrencyPEN(igv.subtotal),
              formatCurrencyPEN(igv.igv),
              formatCurrencyPEN(gt),
              formatCurrencyPEN(gt),
            ];
          });

    const totalRevenue =
      monthly.length > 0
        ? monthly.reduce((acc, m) => acc + (Number(m.revenue) || 0), 0)
        : Number(summary.totalRevenue ?? 0);

    return {
      title: 'Reporte Consolidado de Ventas',
      kind: 'Ventas',
      companyName,
      ruc,
      generatedAt,
      kpis: summaryKpis,
      headers: [
        monthly.length > 0 ? 'Período' : 'Pedido',
        'Pedidos',
        'Base Imponible',
        'IGV (18%)',
        'Total Ventas',
        'Venta Promedio',
      ],
      rows,
      totalAmount: totalRevenue,
    };
  }, [data, kpis, parsedAnalytics.monthly, reportType, summary.totalRevenue]);

  const previewColumns: DataTableColumn<Array<string | number>>[] =
    activeReportPayload.headers.map((header, idx) => ({
      key: `col-${idx}`,
      header,
      render: (row) => <span className="tabular-nums">{row[idx] ?? '—'}</span>,
    }));

  const handleExportCsv = () => {
    const filename = downloadExcelCsv(activeReportPayload);
    setExportNotice(`Reporte de Excel descargado: ${filename}`);
  };

  const handleExportPdf = () => {
    setPrintReport(activeReportPayload);
  };

  const isEmpty = !loading && !error && !data;

  return (
    <BusinessLayout title="Reportes" subtitle="Análisis financiero y exportación tributaria en S/">
      <AsyncSection
        loading={loading}
        error={error}
        onRetry={refetch}
        isEmpty={isEmpty}
        emptyMessage="No hay datos de reportes disponibles aún."
        loadingMessage="Cargando reportes…"
      >
        <div className="space-y-6">
          {/* KPI Grid */}
          {kpis.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {kpis.map((kpi, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
                >
                  <div
                    className={`w-9 h-9 rounded-lg ${kpi.bg} border flex items-center justify-center mb-3`}
                  >
                    <TrendingUp className={`w-4 h-4 ${kpi.color}`} aria-hidden="true" />
                  </div>
                  <p className="text-xs font-medium text-slate-600 mb-1">{kpi.label}</p>
                  <p className={`text-xl font-bold tabular-nums ${kpi.color}`}>{kpi.value}</p>
                  <p className="text-xs text-slate-600 mt-1">{kpi.sub}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
              <BarChart3 className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm text-slate-600">Métricas de resumen aún no disponibles.</p>
            </div>
          )}

          {/* Export Controls Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
                  <BarChart3 className="w-5 h-5 text-blue-600" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Exportar Reportes (Excel y PDF)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Incluye RUC, fecha de emisión, desglose IGV 18% y totales en S/
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label htmlFor="report-kind" className="sr-only">
                  Tipo de reporte
                </label>
                <select
                  id="report-kind"
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value as ReportKind)}
                  className="px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 min-h-[44px]"
                >
                  <option value="Ventas">Ventas</option>
                  <option value="Inventario">Inventario</option>
                  <option value="Pedidos">Pedidos</option>
                </select>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl min-h-[44px]"
                >
                  <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                  <span>Descargar en Excel</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl min-h-[44px]"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Exportar Reporte PDF</span>
                </button>
              </div>
            </div>

            {exportNotice && (
              <div
                role="status"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" aria-hidden="true" />
                <span>{exportNotice}</span>
              </div>
            )}
          </div>

          {/* Preview Table */}
          <DataTable
            title={`Vista previa: ${activeReportPayload.title}`}
            subtitle={`RUC: ${activeReportPayload.ruc} · IGV 18% incluido`}
            ariaLabel="Vista previa de reporte"
            columns={previewColumns}
            data={activeReportPayload.rows}
            rowKey={(_, idx) => `row-${idx}`}
            emptyMessage="No hay registros para este tipo de reporte."
          />
        </div>
      </AsyncSection>

      <PrintReportModal report={printReport} onClose={() => setPrintReport(null)} />
    </BusinessLayout>
  );
};

export default BusinessReportes;
