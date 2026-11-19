import React, { useCallback } from 'react';
import { TrendingUp, Users, Package, AlertCircle } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { RequestTable } from '../../components/admin/RequestTable';
import { AsyncSection } from '../../components/AsyncSection';
import { StatsCard } from '../../components/business/StatsCard';
import { useApiResource } from '../../hooks/useApiResource';
import { dashboardService } from '../../services/dashboardService';
import { ENABLE_MOCKS } from '../../services/env';
import type { AdminOverview, DashboardSummary } from '../../types/api';

function pickNumber(...candidates: Array<unknown>): number | null {
  for (const c of candidates) {
    if (typeof c === 'number' && Number.isFinite(c)) return c;
  }
  return null;
}

const Dashboard: React.FC = () => {
  const fetchDashboard = useCallback(async () => {
    const [summary, overview] = await Promise.allSettled([
      dashboardService.getDashboardSummary(),
      dashboardService.getAdminOverview(),
    ]);
    const summaryData = summary.status === 'fulfilled' ? summary.value : null;
    const overviewData = overview.status === 'fulfilled' ? overview.value : null;
    if (!summaryData && !overviewData) {
      const reason =
        summary.status === 'rejected'
          ? summary.reason
          : overview.status === 'rejected'
          ? overview.reason
          : null;
      throw reason instanceof Error ? reason : new Error('No se pudo cargar el dashboard');
    }
    return { summary: summaryData, overview: overviewData };
  }, []);

  const { data, loading, error, refetch } = useApiResource(fetchDashboard);
  const summaryData: DashboardSummary | null = data?.summary ?? null;
  const overviewData: AdminOverview | null = data?.overview ?? null;

  const totalOrders = pickNumber(summaryData?.totalOrders, overviewData?.totalOrders, overviewData?.totalUsers);
  const pendingCount = pickNumber(
    summaryData?.pendingOrders,
    overviewData?.pendingApprovals,
    overviewData?.pendingBusinesses,
    overviewData?.pendingProducts,
  );
  const totalBusinesses = pickNumber(overviewData?.totalBusinesses, overviewData?.totalUsers);
  const totalRevenue = pickNumber(summaryData?.totalRevenue, overviewData?.totalRevenue);

  return (
    <AdminLayout
      title="Panel de Control Admin"
      subtitle="Resumen general de comercios, catálogo y pedidos"
    >
      <AsyncSection
        loading={loading}
        error={error}
        onRetry={refetch}
        loadingMessage="Cargando métricas del dashboard…"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-6">
          <StatsCard
            icon={Package}
            label="Pedidos Totales"
            value={totalOrders ?? (ENABLE_MOCKS ? 1247 : 0)}
            change={totalOrders !== null ? 'Datos desde API' : 'Sin datos'}
            changeType="neutral"
            accentColor="blue"
          />
          <StatsCard
            icon={AlertCircle}
            label="Pendientes de revisión"
            value={pendingCount ?? (ENABLE_MOCKS ? 48 : 0)}
            change={pendingCount !== null ? 'Negocios y productos' : 'Sin datos'}
            changeType={Number(pendingCount ?? 0) > 0 ? 'up' : 'neutral'}
            accentColor="amber"
          />
          <StatsCard
            icon={Users}
            label="Negocios registrados"
            value={totalBusinesses ?? (ENABLE_MOCKS ? 89 : 0)}
            change={totalBusinesses !== null ? 'Red de tiendas' : 'Sin datos'}
            changeType="neutral"
            accentColor="violet"
          />
          <StatsCard
            icon={TrendingUp}
            label="Ingresos acumulados"
            value={totalRevenue ?? (ENABLE_MOCKS ? 45200 : 0)}
            prefix="S/ "
            decimalPlaces={2}
            change={totalRevenue !== null ? 'Consolidado en S/' : 'Sin datos'}
            changeType="up"
            accentColor="emerald"
          />
        </div>

        <RequestTable />
      </AsyncSection>
    </AdminLayout>
  );
};

export default Dashboard;
