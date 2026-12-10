import { apiClient } from './apiClient';
import type { OrderStatus } from '../types/api';

/** GET /analytics/summary (negocio: su resumen; admin: resumen global). */
export interface SalesSummary {
  totalRevenue?: number;
  averageTicket?: number;
  totalOrders?: number;
  completedOrders?: number;
  [key: string]: unknown;
}

/** GET /analytics/orders */
export interface OrderAnalytics {
  byStatus: { status: OrderStatus; count: number; revenue: number }[];
  /** month = 'YYYY-MM', últimos 6 meses, sin cancelados. */
  monthly: { month: string; revenue: number; orders: number; averageTicket: number }[];
  topProducts: { productId: string; name: string; units: number; revenue: number }[];
}

export interface InventoryAnalytics {
  [key: string]: unknown;
}

export const analyticsService = {
  getAnalyticsSummary: () => apiClient.get<SalesSummary>('/analytics/summary'),
  getOrderAnalytics: () => apiClient.get<OrderAnalytics>('/analytics/orders'),
  getInventoryAnalytics: () => apiClient.get<InventoryAnalytics>('/analytics/inventory'),
};
