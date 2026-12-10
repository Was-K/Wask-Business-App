import React, { useCallback } from 'react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { SalesReport } from '../../components/reports/SalesReport';
import { useApiResource } from '../../hooks/useApiResource';
import { analyticsService } from '../../services/analyticsService';

const BusinessVentas: React.FC = () => {
  const fetchAnalytics = useCallback(async () => {
    const [summary, orders] = await Promise.all([
      analyticsService.getAnalyticsSummary(),
      analyticsService.getOrderAnalytics(),
    ]);
    return { summary, orders };
  }, []);
  const { data, loading, error, refetch } = useApiResource(fetchAnalytics);

  return (
    <BusinessLayout title="Ventas" subtitle="Cuánto vendes, qué vendes y cómo terminan tus pedidos">
      <AsyncSection loading={loading} error={error} onRetry={refetch} loadingMessage="Cargando ventas…">
        <SalesReport summary={data?.summary ?? null} orders={data?.orders ?? null} />
      </AsyncSection>
    </BusinessLayout>
  );
};

export default BusinessVentas;
