import { apiClient } from './apiClient';
import type { Order, UpdateOrderStatusDto } from '../types/api';

export const ordersService = {
  /** ADMIN: todos. BUSINESS_OWNER: los de su negocio. */
  getOrders: () => apiClient.get<Order[]>('/orders'),

  getBusinessOrders: () => apiClient.get<Order[]>('/orders/business'),

  getOrder: (id: string) => apiClient.get<Order>(`/orders/${id}`),

  /** Respeta el ciclo PENDING → APPROVED → PROCESSING → SHIPPED → DELIVERED (o CANCELLED). */
  updateOrderStatus: (id: string, payload: UpdateOrderStatusDto) =>
    apiClient.patch<Order>(`/orders/${id}/status`, payload),
};
