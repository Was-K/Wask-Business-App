import type { Order, OrderPerson, OrderStatus, PaymentMethod } from '../../types/api';

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Nuevo',
  APPROVED: 'Preparando',
  PROCESSING: 'Listo para recoger',
  SHIPPED: 'En camino',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

export const ACTIVE_STATUSES: OrderStatus[] = ['PENDING', 'APPROVED', 'PROCESSING', 'SHIPPED'];

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  YAPE: 'Yape',
  PLIN: 'Plin',
  CARD_ON_DELIVERY: 'Tarjeta (POS)',
};

export function paymentLabel(method?: PaymentMethod | null): string {
  return method ? PAYMENT_LABELS[method] ?? method : 'Efectivo';
}

export function formatMoney(value: number | string | undefined | null): string {
  if (value === undefined || value === null || value === '') return '—';
  return `S/ ${Number(value).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function personName(person?: OrderPerson | null): string {
  if (!person) return '—';
  return `${person.firstName ?? ''} ${person.lastName ?? ''}`.trim() || person.email || '—';
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function minutesSince(iso?: string): number {
  if (!iso) return 0;
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
}

export function itemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}
