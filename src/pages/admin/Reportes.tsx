import React, { useCallback } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { SalesReport } from '../../components/reports/SalesReport';
import { useApiResource } from '../../hooks/useApiResource';
import { analyticsService } from '../../services/analyticsService';

const Reportes: React.FC = () => {
  const fetcher = useCallback(async () => {
    const [summary, orders] = await Promise.all([
      analyticsService.getAnalyticsSummary(),
      analyticsService.getOrderAnalytics(),
    ]);
    return { summary, orders };
  }, []);
  const { data, loading, error, refetch } = useApiResource(fetcher);

  return (
    <AdminLayout title="Reportes" subtitle="Ventas de toda la plataforma WAS-K">
      <AsyncSection loading={loading} error={error} onRetry={refetch} loadingMessage="Cargando reportes…">
        <SalesReport summary={data?.summary ?? null} orders={data?.orders ?? null} />
      </AsyncSection>
    </AdminLayout>
  );
};

export default Reportes;
