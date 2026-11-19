import React, { useCallback, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  RefreshCw,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { PrintReportModal } from '../../components/ui/PrintReportModal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getOrderStatusMeta } from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { analyticsService } from '../../services/analyticsService';
import { formatCurrencyPEN, normalizeOrderAnalytics } from '../../utils/formatters';
import {
  computeIgvBreakdown,
  downloadExcelCsv,
  type PrintableReportPayload,
  type ReportKind,
} from '../../utils/reportExport';
import type { OrderMonthlyMetric } from '../../types/api';

const Reportes: React.FC = () => {
  const fetcher = useCallback(async () => {
    const [summary, orders, inventory] = await Promise.allSettled([
      analyticsService.getAnalyticsSummary(),
      analyticsService.getOrderAnalytics(),
      analyticsService.getInventoryAnalytics(),
    ]);
    const result = {
      summary: summary.status === 'fulfilled' ? summary.value : null,
      orders: orders.status === 'fulfilled' ? orders.value : null,
      inventory: inventory.status === 'fulfilled' ? inventory.value : null,
    };
    if (!result.summary && !result.orders && !result.inventory) {
      const reason =
        summary.status === 'rejected'
          ? summary.reason
          : orders.status === 'rejected'
          ? orders.reason
          : inventory.status === 'rejected'
          ? inventory.reason
          : null;
      throw reason instanceof Error
        ? reason
        : new Error('No se pudieron cargar las analíticas');
    }
    return result;
  }, []);

  const { data, loading, error, refetch } = useApiResource(fetcher);

  const [reportKind, setReportKind] = useState<ReportKind>('Ventas');
  const [printReport, setPrintReport] = useState<PrintableReportPayload | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const summary = useMemo(
    () => (data?.summary ?? {}) as Record<string, unknown>,
    [data?.summary],
  );
  const parsedOrders = useMemo(() => normalizeOrderAnalytics(data?.orders), [data?.orders]);

  const adminReportPayload = useMemo((): PrintableReportPayload => {
    const totalRevenue = Number(summary.totalRevenue ?? 0);
    const completedOrders = Number(summary.completedOrders ?? 0);
    const generatedAt = new Date().toLocaleString('es-PE');

    const kpis = [
      { label: 'Ingresos Totales', value: formatCurrencyPEN(totalRevenue) },
      { label: 'Pedidos Completados', value: String(completedOrders) },
      {
        label: 'Promedio Mensual',
        value: formatCurrencyPEN(Number(summary.averageMonthlyRevenue ?? 0)),
      },
      { label: 'Retención', value: `${summary.retentionRate ?? 0}%` },
    ];

    if (reportKind === 'Pedidos') {
      return {
        title: 'Reporte Global Admin — Pedidos por Estado',
        kind: 'Pedidos',
        companyName: 'Wask Plataforma (Admin)',
        ruc: 'ADMIN-GLOBAL',
        generatedAt,
        kpis,
        headers: ['Estado', 'Cantidad de pedidos'],
        rows: parsedOrders.byStatus.map((s) => [s.status, s.count]),
        totalAmount: totalRevenue,
      };
    }

    if (reportKind === 'Inventario') {
      const invObj = (data?.inventory ?? {}) as Record<string, unknown>;
      const entries = Object.entries(invObj);
      return {
        title: 'Reporte Global Admin — Inventario Consolidado',
        kind: 'Inventario',
        companyName: 'Wask Plataforma (Admin)',
        ruc: 'ADMIN-GLOBAL',
        generatedAt,
        kpis,
        headers: ['Métrica de Inventario', 'Valor'],
        rows: entries.map(([k, v]) => [
          k,
          typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—'),
        ]),
      };
    }

    return {
      title: 'Reporte Global Admin — Ventas Consolidadas',
      kind: 'Ventas',
      companyName: 'Wask Plataforma (Admin)',
      ruc: 'ADMIN-GLOBAL',
      generatedAt,
      kpis,
      headers: ['Mes', 'Pedidos', 'Base (S/)', 'IGV 18%', 'Ingresos (S/)', 'Ticket Promedio'],
      rows: parsedOrders.monthly.map((m) => {
        const igv = computeIgvBreakdown(m.revenue);
        return [
          m.month,
          m.orders,
          formatCurrencyPEN(igv.subtotal),
          formatCurrencyPEN(igv.igv),
          formatCurrencyPEN(m.revenue),
          formatCurrencyPEN(m.averageTicket),
        ];
      }),
      totalAmount: totalRevenue,
    };
  }, [data?.inventory, parsedOrders, reportKind, summary]);

  const monthlyCols: DataTableColumn<OrderMonthlyMetric>[] = [
    {
      key: 'month',
      header: 'Mes',
      render: (m) => <span className="font-semibold text-slate-900">{m.month}</span>,
    },
    {
      key: 'orders',
      header: 'Pedidos',
      render: (m) => <span className="tabular-nums">{m.orders}</span>,
    },
    {
      key: 'revenue',
      header: 'Ingresos',
      render: (m) => (
        <span className="font-bold text-slate-900 tabular-nums">
          {formatCurrencyPEN(m.revenue)}
        </span>
      ),
    },
    {
      key: 'avg',
      header: 'Ticket promedio',
      render: (m) => (
        <span className="tabular-nums text-slate-700">
          {formatCurrencyPEN(m.averageTicket)}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Reportes y Análisis"
      subtitle="Consolidado global de ventas, pedidos e inventario"
    >
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Seleccionar reporte global"
              value={reportKind}
              onChange={(e) => setReportKind(e.target.value as ReportKind)}
              className="px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 min-h-[44px]"
            >
              <option value="Ventas">Ventas</option>
              <option value="Pedidos">Pedidos</option>
              <option value="Inventario">Inventario</option>
            </select>

            <button
              type="button"
              onClick={() => {
                const file = downloadExcelCsv(adminReportPayload);
                setExportNotice(`Excel CSV descargado: ${file}`);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl min-h-[44px]"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Exportar Excel (.csv)</span>
            </button>

            <button
              type="button"
              onClick={() => setPrintReport(adminReportPayload)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl min-h-[44px]"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Exportar Reporte PDF</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-sm rounded-xl min-h-[44px]"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Recargar datos</span>
          </button>
        </div>

        {exportNotice && (
          <div
            role="status"
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>{exportNotice}</span>
          </div>
        )}

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          loadingMessage="Cargando reportes…"
        >
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {adminReportPayload.kpis.map((kpi, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
                >
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center mb-3">
                    <TrendingUp className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-medium text-slate-600">{kpi.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {parsedOrders.byStatus.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900 mb-3">
                  Pedidos por estado (Global)
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {parsedOrders.byStatus.map((entry) => {
                    const meta = getOrderStatusMeta(entry.status);
                    return (
                      <div
                        key={entry.status}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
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

            <DataTable
              title="Resumen mensual de plataforma"
              ariaLabel="Resumen mensual de plataforma"
              columns={monthlyCols}
              data={parsedOrders.monthly}
              rowKey={(m, idx) => `${m.month}-${idx}`}
              emptyMessage="No hay registros mensuales todavía."
            />
          </div>
        </AsyncSection>
      </div>

      <PrintReportModal report={printReport} onClose={() => setPrintReport(null)} />
    </AdminLayout>
  );
};

export default Reportes;
