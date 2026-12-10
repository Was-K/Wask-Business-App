import React, { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bike, Package, ShoppingBag, Store, TrendingUp, Users } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ordersService } from '../../services/ordersService';
import { OrderStatusBadge } from '../../components/orders/OrderStatusBadge';
import { formatDateTime, formatMoney, personName } from '../../components/orders/orderFormat';
import { AsyncSection } from '../../components/AsyncSection';
import { useApiResource, usePolling } from '../../hooks/useApiResource';
import { dashboardService } from '../../services/dashboardService';
import type { AdminOverview } from '../../types/api';

interface StatCard {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  to?: string;
  alert?: boolean;
}

function n(value: unknown): number {
  const num = typeof value === 'string' ? Number(value) : value;
  return typeof num === 'number' && Number.isFinite(num) ? num : 0;
}

function buildStats(o: AdminOverview): StatCard[] {
  return [
    {
      icon: <ShoppingBag className="w-6 h-6" />,
      label: 'Pedidos en curso',
      value: n(o.activeOrders).toLocaleString('es-PE'),
      hint: `${n(o.totalOrders).toLocaleString('es-PE')} pedidos en total`,
      to: '/admin/pedidos',
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      label: 'Ventas totales',
      value: `S/ ${n(o.totalRevenue).toLocaleString('es-PE', { maximumFractionDigits: 2 })}`,
      hint: 'Sin contar pedidos cancelados',
      to: '/admin/reportes',
    },
    {
      icon: <Store className="w-6 h-6" />,
      label: 'Negocios',
      value: n(o.totalBusinesses).toLocaleString('es-PE'),
      hint: `${n(o.pendingBusinesses)} por aprobar`,
      to: '/admin/solicitudes',
      alert: n(o.pendingBusinesses) > 0,
    },
    {
      icon: <Bike className="w-6 h-6" />,
      label: 'Repartidores',
      value: n(o.totalDeliveryUsers).toLocaleString('es-PE'),
      hint: `${n(o.pendingDeliveryUsers)} por aprobar`,
      to: '/admin/repartidores',
      alert: n(o.pendingDeliveryUsers) > 0,
    },
    {
      icon: <Package className="w-6 h-6" />,
      label: 'Productos por aprobar',
      value: n(o.pendingProducts).toLocaleString('es-PE'),
      hint: 'Se publican en la app al aprobarlos',
      to: '/admin/productos',
      alert: n(o.pendingProducts) > 0,
    },
    {
      icon: <Users className="w-6 h-6" />,
      label: 'Clientes',
      value: n(o.totalCustomers).toLocaleString('es-PE'),
      hint: `${n(o.totalUsers)} usuarios en total`,
    },
  ];
}

const Dashboard: React.FC = () => {
  const fetchOverview = useCallback(async () => {
    const [overview, orders] = await Promise.all([dashboardService.getAdminOverview(), ordersService.getOrders()]);
    return { overview, recent: orders.slice(0, 8) };
  }, []);
  const { data, loading, error, refetch } = useApiResource(fetchOverview);
  usePolling(refetch, 30_000);
  const stats = data ? buildStats(data.overview) : [];
  const recent = data?.recent ?? [];

  return (
    <AdminLayout title="Panel de control" subtitle="Operación WAS-K en tiempo real">
      <AsyncSection
        loading={loading}
        error={error}
        onRetry={refetch}
        loadingMessage="Cargando métricas del dashboard…"
      >
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
          {stats.map((stat) => {
            const card = (
              <div
                className={`group h-full bg-black/40 backdrop-blur-2xl border rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-white/5 overflow-hidden relative ${
                  stat.alert ? 'border-amber-500/40 hover:border-amber-500/60' : 'border-white/10 hover:border-white/20'
                }`}
              >
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center mb-4 text-white/70 group-hover:text-white transition-all duration-300">
                    {stat.icon}
                  </div>
                  <p className="text-sm text-white/60 mb-2">{stat.label}</p>
                  <h3 className="text-3xl font-bold text-white mb-2">{stat.value}</h3>
                  <p className={`text-sm font-medium ${stat.alert ? 'text-amber-400' : 'text-white/45'}`}>{stat.hint}</p>
                </div>
              </div>
            );
            return stat.to ? (
              <Link key={stat.label} to={stat.to}>{card}</Link>
            ) : (
              <div key={stat.label}>{card}</div>
            );
          })}
        </div>

        {/* Pedidos recientes */}
        <div className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-2xl overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white">Pedidos recientes</h3>
              <p className="text-sm text-white/50">Últimos pedidos de toda la plataforma</p>
            </div>
            <Link to="/admin/pedidos" className="text-sm text-white/60 hover:text-white">Ver todos →</Link>
          </div>
          {recent.length === 0 ? (
            <p className="p-6 text-sm text-white/50">Todavía no hay pedidos.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id} className="border-b border-white/[0.05] last:border-b-0">
                      <td className="px-6 py-3.5 text-sm font-mono text-white/70 whitespace-nowrap">{o.orderNumber}</td>
                      <td className="px-6 py-3.5 text-sm text-white/80">{o.business?.companyName ?? '—'}</td>
                      <td className="px-6 py-3.5 text-sm text-white/60">{personName(o.customer)}</td>
                      <td className="px-6 py-3.5 text-sm text-white/45 whitespace-nowrap">{formatDateTime(o.createdAt)}</td>
                      <td className="px-6 py-3.5 text-sm font-semibold text-white/85 whitespace-nowrap">{formatMoney(o.grandTotal)}</td>
                      <td className="px-6 py-3.5"><OrderStatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </AsyncSection>
    </AdminLayout>
  );
};

export default Dashboard;
