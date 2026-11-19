import { apiClient } from './apiClient';
import type { OrderAnalyticsResponse } from '../types/api';

export interface AnalyticsSummary {
  totalRevenue?: number;
  completedOrders?: number;
  averageTicket?: number;
  averageMonthlyRevenue?: number;
  growthRate?: number;
  grossMargin?: number;
  retentionRate?: number;
  [key: string]: unknown;
}

export type OrderAnalytics = OrderAnalyticsResponse | Array<Record<string, unknown>>;

export interface InventoryAnalytics {
  [key: string]: unknown;
}

export const analyticsService = {
  getAnalyticsSummary: () =>
    apiClient.get<AnalyticsSummary>('/analytics/summary'),
  getOrderAnalytics: () => apiClient.get<OrderAnalytics>('/analytics/orders'),
  getInventoryAnalytics: () =>
    apiClient.get<InventoryAnalytics>('/analytics/inventory'),
};
