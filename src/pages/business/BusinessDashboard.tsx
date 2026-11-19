import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  AlertTriangle,
  DollarSign,
  Package,
  Clock,
  ArrowRight,
  Store,
  Power,
  Smartphone,
  BellRing,
} from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { StatsCard } from '../../components/business/StatsCard';
import { AsyncSection } from '../../components/AsyncSection';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';
import { RealtimeAlertBanner } from '../../components/ui/RealtimeAlertBanner';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  getApprovalBadgeMeta,
  getProductStatusMeta,
} from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { useRealtimeEvents } from '../../hooks/useRealtimeEvents';
import { businessService } from '../../services/businessService';
import { dashboardService } from '../../services/dashboardService';
import { productsService } from '../../services/productsService';
import { ENABLE_MOCKS } from '../../services/env';
import {
  formatCurrencyPEN,
  getProductImageUrl,
  getProductTotalStock,
} from '../../utils/formatters';
import type { Business, DashboardSummary, OperationalStatus, Product } from '../../types/api';

function parseHhMmToMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function getLimaCurrentMinutes(): number {
  const now = new Date();
  const limaMs = now.getTime() - 5 * 60 * 60 * 1000;
  const limaDate = new Date(limaMs);
  return limaDate.getUTCHours() * 60 + limaDate.getUTCMinutes();
}

function isWithinLimaSchedule(openTime: string, closeTime: string): boolean {
  const openMin = parseHhMmToMinutes(openTime);
  const closeMin = parseHhMmToMinutes(closeTime);
  if (openMin === null || closeMin === null) return true;
  if (openMin === closeMin || (openMin === 0 && closeMin === 23 * 60 + 59)) {
    return true;
  }
  const nowMin = getLimaCurrentMinutes();
  if (openMin < closeMin) {
    return nowMin >= openMin && nowMin <= closeMin;
  }
  // Crosses midnight (e.g. 18:00 -> 03:00)
  return nowMin >= openMin || nowMin <= closeMin;
}

const BusinessDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [togglingStore, setTogglingStore] = useState(false);

  const fetchDashboard = useCallback(async () => {
    const [summary, products, business] = await Promise.allSettled([
      dashboardService.getDashboardSummary(),
      productsService.getProducts({ pageSize: 6 }),
      businessService.getMyBusiness(),
    ]);
    return {
      summary: summary.status === 'fulfilled' ? summary.value : null,
      products: products.status === 'fulfilled' ? products.value : [],
      business: business.status === 'fulfilled' ? business.value : null,
    };
  }, []);

  const { data, loading, error, refetch } = useApiResource(fetchDashboard);

  const handleToggleStoreOpen = async () => {
    const currentStatus = data?.business?.operationalStatus ?? 'ACTIVE';
    const nextStatus: OperationalStatus = currentStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    setTogglingStore(true);
    try {
      await businessService.updateMyBusiness({ operationalStatus: nextStatus });
      await refetch();
    } finally {
      setTogglingStore(false);
    }
  };

  const { connected, lastEvent, dismissLastEvent } = useRealtimeEvents({
    onOrderEvent: () => {
      void refetch();
    },
    onStockEvent: () => {
      void refetch();
    },
  });

  const summary: DashboardSummary | null = data?.summary ?? null;
  const products: Product[] = data?.products ?? [];
  const business: Business | null = data?.business ?? null;
  const isManualOpen = (business?.operationalStatus ?? 'ACTIVE') === 'ACTIVE';
  const fiscal = (business?.fiscalData ?? {}) as Record<string, unknown>;
  const openTime = typeof fiscal.openTime === 'string' && fiscal.openTime ? fiscal.openTime : '00:00';
  const closeTime =
    typeof fiscal.closeTime === 'string' && fiscal.closeTime ? fiscal.closeTime : '23:59';
  const yapeNumber = typeof fiscal.yapeNumber === 'string' ? fiscal.yapeNumber.trim() : '';
  const plinNumber = typeof fiscal.plinNumber === 'string' ? fiscal.plinNumber.trim() : '';
  const missingPaymentNumbers = Boolean(business && !yapeNumber && !plinNumber);

  const withinSchedule = isWithinLimaSchedule(openTime, closeTime);
  const effectiveStatusMeta = !isManualOpen
    ? { label: 'Cerrada temporalmente', tone: 'red' as const }
    : !withinSchedule
    ? { label: 'Cerrada por horario', tone: 'amber' as const }
    : { label: 'Abierta al público', tone: 'emerald' as const };

  const isEmpty = !loading && !error && products.length === 0;

  const MOCK_SUMMARY: DashboardSummary =
    ENABLE_MOCKS && !summary
      ? {
          totalOrders: 0,
          pendingOrders: 0,
          totalProducts: 0,
          lowStockItems: 0,
          totalRevenue: 0,
          productsPendingApproval: 0,
        }
      : summary ?? {};

  const s = summary ?? (ENABLE_MOCKS ? MOCK_SUMMARY : {});
  const pendingOrdersCount = typeof s.pendingOrders === 'number' ? s.pendingOrders : 0;

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'product',
      header: 'Producto',
      render: (p) => (
        <div className="flex items-center gap-3 min-w-[180px]">
          <ProductThumbnail src={getProductImageUrl(p)} alt={p.name} />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{p.name}</p>
            <p className="text-xs font-mono text-slate-600 tabular-nums">{p.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Categoría',
      render: (p) => <span className="text-slate-700">{p.category}</span>,
    },
    {
      key: 'price',
      header: 'Precio',
      render: (p) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatCurrencyPEN(p.price)}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Cantidad total',
      render: (p) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {getProductTotalStock(p)} unidades
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Visibilidad',
      render: (p) => {
        const meta = getProductStatusMeta(p.status, p.approvalStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} showDot />;
      },
    },
    {
      key: 'approval',
      header: 'Revisión',
      render: (p) => {
        const meta = getApprovalBadgeMeta(p.approvalStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
  ];

  return (
    <BusinessLayout title="Inicio" subtitle="Resumen diario de tu negocio en Wask">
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
        loadingMessage="Cargando resumen de tu tienda…"
      >
        {/* Pilot Store Quick Open/Close Card */}
        {business && (
          <div className="mb-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${
                  effectiveStatusMeta.tone === 'emerald'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : effectiveStatusMeta.tone === 'amber'
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                <Store className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    Estado de tu tienda hoy
                  </h2>
                  <StatusBadge
                    label={effectiveStatusMeta.label}
                    tone={effectiveStatusMeta.tone}
                    showDot
                  />
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Horario de atención: {openTime} a {closeTime} (hora Lima).{' '}
                  {!isManualOpen
                    ? 'Tu tienda está cerrada manualmente; ábrela cuando quieras volver a recibir pedidos.'
                    : !withinSchedule
                    ? 'Fuera de tu horario configurado: los clientes verán la tienda cerrada hasta la hora de apertura.'
                    : 'Tus clientes pueden ver tu tienda abierta y hacer pedidos ahora.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => navigate('/business/configuracion')}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold min-h-[40px]"
              >
                Editar horarios / Yape
              </button>
              <button
                type="button"
                disabled={togglingStore}
                onClick={() => void handleToggleStoreOpen()}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border min-h-[40px] disabled:opacity-50 ${
                  isManualOpen
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                }`}
              >
                <Power className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {togglingStore
                    ? 'Cambiando…'
                    : isManualOpen
                    ? 'Cerrar tienda ahora'
                    : 'Abrir tienda ahora'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Quick Banners: Pending Orders & Missing Yape/Plin */}
        {(pendingOrdersCount > 0 || missingPaymentNumbers) && (
          <div className="mb-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pendingOrdersCount > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center flex-shrink-0">
                    <BellRing className="w-5 h-5 text-amber-800" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-amber-950 tabular-nums">
                      Tienes {pendingOrdersCount}{' '}
                      {pendingOrdersCount === 1 ? 'pedido pendiente' : 'pedidos pendientes'}
                    </p>
                    <p className="text-xs text-amber-900">
                      Revísalos y confirma su preparación para despachar rápido.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/business/pedidos')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold min-h-[40px]"
                >
                  <span>Atender pedidos</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {missingPaymentNumbers && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 border border-blue-200 flex items-center justify-center flex-shrink-0">
                    <Smartphone className="w-5 h-5 text-blue-700" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      Falta configurar tu Yape o Plin
                    </p>
                    <p className="text-xs text-slate-700">
                      Agrega tu celular de cobros para que tus clientes paguen directo al pedir.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/business/configuracion')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold min-h-[40px]"
                >
                  <span>Configurar Yape / Plin</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 mb-6">
          <StatsCard
            icon={DollarSign}
            label="Ventas totales"
            value={typeof s.totalRevenue === 'number' ? s.totalRevenue : 0}
            prefix="S/ "
            decimalPlaces={2}
            change={typeof s.totalRevenue === 'number' ? 'Datos actualizados' : 'Sin datos'}
            changeType="up"
            accentColor="emerald"
          />
          <StatsCard
            icon={ShoppingBag}
            label="Pedidos pendientes"
            value={pendingOrdersCount}
            change={
              typeof s.pendingOrders === 'number'
                ? 'Requieren atención'
                : 'Sin datos'
            }
            changeType={pendingOrdersCount > 0 ? 'up' : 'neutral'}
            accentColor="violet"
          />
          <StatsCard
            icon={Package}
            label="Productos activos"
            value={typeof s.totalProducts === 'number' ? s.totalProducts : 0}
            change={typeof s.totalProducts === 'number' ? 'En tu catálogo' : 'Sin datos'}
            changeType="neutral"
            accentColor="blue"
          />
          <StatsCard
            icon={Clock}
            label="Pendientes de aprobación"
            value={
              typeof s.productsPendingApproval === 'number' ? s.productsPendingApproval : 0
            }
            change={
              typeof s.productsPendingApproval === 'number' ? 'En revisión' : 'Sin datos'
            }
            changeType="neutral"
            accentColor="amber"
          />
          <StatsCard
            icon={AlertTriangle}
            label="Productos con stock bajo"
            value={typeof s.lowStockItems === 'number' ? s.lowStockItems : 0}
            change={typeof s.lowStockItems === 'number' ? 'Revisar tiendas' : 'Sin datos'}
            changeType={Number(s.lowStockItems ?? 0) > 0 ? 'down' : 'neutral'}
            accentColor="red"
          />
        </div>

        {/* Recent products */}
        {isEmpty ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
            <Package className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700 mb-4">
              Aún no tienes productos registrados en tu catálogo.
            </p>
            <button
              type="button"
              onClick={() => navigate('/business/productos')}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl min-h-[44px]"
            >
              Agregar primer producto
            </button>
          </div>
        ) : (
          <DataTable
            title="Productos recientes"
            subtitle="Últimos productos cargados en tu catálogo"
            ariaLabel="Productos recientes"
            columns={columns}
            data={products}
            rowKey={(p) => p.id}
            headerRight={
              <button
                type="button"
                onClick={() => navigate('/business/productos')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 min-h-[38px]"
              >
                <span>Ver todos</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            }
          />
        )}
      </AsyncSection>
    </BusinessLayout>
  );
};

export default BusinessDashboard;
