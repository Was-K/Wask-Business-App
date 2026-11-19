import React, { useCallback, useMemo, useState } from 'react';
import {
  Eye,
  Search,
  AlertCircle,
  CheckCircle2,
  MapPin,
  CreditCard,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { Modal } from '../../components/ui/Modal';
import { RealtimeAlertBanner } from '../../components/ui/RealtimeAlertBanner';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getOrderStatusMeta } from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { useRealtimeEvents } from '../../hooks/useRealtimeEvents';
import { ordersService } from '../../services/ordersService';
import { ENABLE_MOCKS } from '../../services/env';
import { formatCurrencyPEN, formatDatePE } from '../../utils/formatters';
import type { Order, OrderStatus } from '../../types/api';

const MOCK_ORDERS: Order[] = [
  {
    id: 'ord-1',
    orderNumber: 'PED-001',
    customerId: 'c1',
    businessId: 'b1',
    items: [],
    status: 'PENDING',
    grandTotal: 320,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ord-2',
    orderNumber: 'PED-002',
    customerId: 'c2',
    businessId: 'b1',
    items: [],
    status: 'PROCESSING',
    grandTotal: 89,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ord-3',
    orderNumber: 'PED-003',
    customerId: 'c3',
    businessId: 'b1',
    items: [],
    status: 'DELIVERED',
    grandTotal: 450,
    createdAt: new Date().toISOString(),
  },
];

const STATUS_FILTERS: Array<{ label: string; value: OrderStatus | 'ALL' }> = [
  { label: 'Todos', value: 'ALL' },
  { label: 'Pendientes', value: 'PENDING' },
  { label: 'En preparación', value: 'PROCESSING' },
  { label: 'En camino', value: 'SHIPPED' },
  { label: 'Entregados', value: 'DELIVERED' },
  { label: 'Cancelados', value: 'CANCELLED' },
];

const BusinessPedidos: React.FC = () => {
  const fetcher = useCallback(() => ordersService.getBusinessOrders(), []);
  const { data, loading, error, refetch } = useApiResource<Order[]>(fetcher);

  const { connected, lastEvent, dismissLastEvent } = useRealtimeEvents({
    onOrderEvent: () => {
      void refetch();
    },
  });

  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const orders: Order[] = useMemo(() => {
    if (data && data.length > 0) return data;
    return ENABLE_MOCKS ? MOCK_ORDERS : [];
  }, [data]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && order.status !== statusFilter) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      const orderNum = (order.orderNumber ?? order.id).toLowerCase();
      const customerName = order.customer
        ? `${order.customer.firstName ?? ''} ${order.customer.lastName ?? ''} ${order.customer.email}`.toLowerCase()
        : order.customerId.toLowerCase();
      return orderNum.includes(q) || customerName.includes(q);
    });
  }, [orders, statusFilter, searchTerm]);

  const pending = orders.filter((o) => o.status === 'PENDING').length;
  const processing = orders.filter((o) => o.status === 'PROCESSING' || o.status === 'APPROVED').length;
  const shipped = orders.filter((o) => o.status === 'SHIPPED').length;
  const delivered = orders.filter((o) => o.status === 'DELIVERED').length;

  const isEmpty = !loading && !error && orders.length === 0;

  const handleUpdateStatus = async (id: string, status: OrderStatus) => {
    setUpdatingOrderId(id);
    setActionError(null);
    try {
      const updated = await ordersService.updateOrderStatus(id, { status });
      if (selectedOrder?.id === id) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: updated.status } : null));
      }
      await refetch();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo actualizar el estado del pedido.',
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const getCustomerDisplay = (order: Order): string => {
    if (order.customer) {
      const full = `${order.customer.firstName ?? ''} ${order.customer.lastName ?? ''}`.trim();
      return full || order.customer.email;
    }
    return `Cliente ${order.customerId.slice(0, 8)}`;
  };

  const handleCopyCourierSummary = async (order: Order) => {
    const opMatch = order.notes?.match(/\[Pago Op:\s*([^\]]+)\]/i)?.[1];
    const receiptMatch = order.notes?.match(/\[Comprobante:\s*([^\]]+)\]/i)?.[1];
    const itemsLines =
      (order.items ?? []).length > 0
        ? order.items
            .map(
              (item) =>
                `- ${item.quantity}x ${item.product?.name ?? `Producto ${item.productId.slice(0, 8)}`}`,
            )
            .join('\n')
        : '- Ver detalle en tienda';

    const lines = [
      `*Pedido WASK ${order.orderNumber ?? order.id.slice(0, 8)}*`,
      `Cliente: ${getCustomerDisplay(order)}${order.customer?.phone ? ` (${order.customer.phone})` : ''}`,
      `Dirección: ${order.deliveryAddress || 'Recojo o dirección por confirmar'}`,
      `Pago: ${order.paymentMethod || 'Efectivo contra entrega'}${opMatch ? ` (Op: ${opMatch})` : ''}`,
      ...(receiptMatch ? [`Comprobante: ${receiptMatch}`] : []),
      `Productos:\n${itemsLines}`,
      `Total a cobrar/entregar: ${formatCurrencyPEN(order.grandTotal)}`,
    ];

    const summaryText = lines.join('\n');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = summaryText;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setActionError('No pudimos copiar el resumen al portapapeles.');
    }
  };

  const columns: DataTableColumn<Order>[] = [
    {
      key: 'orderNumber',
      header: 'Pedido',
      render: (order) => (
        <div>
          <p className="font-mono font-semibold text-blue-700 tabular-nums">
            {order.orderNumber ?? order.id.slice(0, 8)}
          </p>
          <p className="text-xs text-slate-600 tabular-nums">{formatDatePE(order.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Cliente',
      render: (order) => (
        <div className="min-w-[140px]">
          <p className="font-medium text-slate-900">{getCustomerDisplay(order)}</p>
          {order.deliveryAddress && (
            <p className="text-xs text-slate-600 truncate max-w-[200px]">
              {order.deliveryAddress}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Productos',
      render: (order) => (
        <span className="font-medium text-slate-800 tabular-nums">
          {order.items?.length ?? 0}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      render: (order) => (
        <span className="font-bold text-slate-900 tabular-nums whitespace-nowrap">
          {formatCurrencyPEN(order.grandTotal)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (order) => {
        const meta = getOrderStatusMeta(order.status);
        return <StatusBadge label={meta.label} tone={meta.tone} showDot />;
      },
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (order) => {
        const busy = updatingOrderId === order.id;
        return (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {(order.status === 'PENDING' || order.status === 'APPROVED') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleUpdateStatus(order.id, 'PROCESSING')}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold min-h-[40px] whitespace-nowrap disabled:opacity-50"
              >
                {busy ? 'Actualizando…' : 'Procesar'}
              </button>
            )}
            {order.status === 'PROCESSING' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleUpdateStatus(order.id, 'SHIPPED')}
                className="px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-semibold min-h-[40px] whitespace-nowrap disabled:opacity-50"
              >
                {busy ? 'Actualizando…' : 'Enviar'}
              </button>
            )}
            {order.status === 'SHIPPED' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleUpdateStatus(order.id, 'DELIVERED')}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold min-h-[40px] whitespace-nowrap disabled:opacity-50"
              >
                {busy ? 'Actualizando…' : 'Entregado'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedOrder(order)}
              aria-label={`Ver detalle del pedido ${order.orderNumber ?? order.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-semibold min-h-[40px]"
            >
              <Eye className="w-4 h-4 text-slate-600" aria-hidden="true" />
              <span>Detalle</span>
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <BusinessLayout title="Pedidos" subtitle="Gestión táctil y en tiempo real de pedidos recibidos">
      <div className="space-y-5">
        <RealtimeAlertBanner
          event={lastEvent}
          connected={connected}
          onRefresh={() => void refetch()}
          onDismiss={dismissLastEvent}
        />

        {actionError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
          >
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Pendientes', value: pending, color: 'text-amber-700' },
            { label: 'En preparación', value: processing, color: 'text-blue-700' },
            { label: 'En camino', value: shipped, color: 'text-violet-700' },
            { label: 'Entregados', value: delivered, color: 'text-emerald-700' },
          ].map((item, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm"
            >
              <p className="text-xs font-medium text-slate-600 mb-1">{item.label}</p>
              <p className={`text-2xl font-bold tabular-nums ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </div>

        {/* Search + Status Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 rounded-xl w-full md:w-72 min-h-[44px]">
            <Search className="w-4 h-4 text-slate-500 flex-shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por código o cliente…"
              aria-label="Buscar pedidos"
              className="w-full bg-transparent border-none outline-none text-sm text-slate-900 placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setStatusFilter(f.value)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border min-h-[40px] ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          isEmpty={isEmpty}
          emptyMessage="No has recibido pedidos aún. Los clientes pueden pedirte desde la app móvil."
          loadingMessage="Cargando pedidos…"
        >
          <DataTable
            title="Pedidos recientes"
            subtitle={`${filteredOrders.length} pedido${filteredOrders.length !== 1 ? 's' : ''} · ${
              connected ? 'Conectado en vivo' : 'Actualización manual'
            }`}
            ariaLabel="Tabla de pedidos recientes"
            columns={columns}
            data={filteredOrders}
            rowKey={(o) => o.id}
            emptyMessage="No hay pedidos en este estado."
          />
        </AsyncSection>
      </div>

      {/* Order Details Modal */}
      <Modal
        open={!!selectedOrder}
        onClose={() => {
          setSelectedOrder(null);
          setCopiedSummary(false);
        }}
        title={`Pedido ${selectedOrder?.orderNumber ?? selectedOrder?.id.slice(0, 8) ?? ''}`}
        subtitle={
          selectedOrder
            ? `${getCustomerDisplay(selectedOrder)} · ${formatDatePE(selectedOrder.createdAt)}`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {selectedOrder && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="space-y-1">
                <p className="text-xs text-slate-600">Estado actual</p>
                <StatusBadge
                  label={getOrderStatusMeta(selectedOrder.status).label}
                  tone={getOrderStatusMeta(selectedOrder.status).tone}
                  showDot
                />
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-600">Total del pedido</p>
                <p className="text-xl font-bold text-slate-900 tabular-nums">
                  {formatCurrencyPEN(selectedOrder.grandTotal)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  Dirección de entrega
                </p>
                <p className="text-slate-900">
                  {selectedOrder.deliveryAddress || 'Recojo o dirección no especificada'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mb-1">
                  <CreditCard className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  Método de pago
                </p>
                <p className="text-slate-900">
                  {selectedOrder.paymentMethod || 'Efectivo / Pago contra entrega'}
                </p>
              </div>
            </div>

            {selectedOrder.notes && (
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm space-y-2">
                <p className="text-xs font-semibold text-slate-600">Notas, pago y comprobante</p>
                <p className="text-slate-800">{selectedOrder.notes}</p>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.notes.includes('[LOYALTY_FREE_DELIVERY]') && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delivery Gratis (10 pedidos)
                    </span>
                  )}
                  {selectedOrder.notes.match(/\[Pago Op:\s*([^\]]+)\]/i)?.[1] && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-900 text-xs font-semibold">
                      N° Op. Pago: {selectedOrder.notes.match(/\[Pago Op:\s*([^\]]+)\]/i)?.[1]}
                    </span>
                  )}
                  {selectedOrder.notes.match(/\[Comprobante:\s*([^\]]+)\]/i)?.[1] && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold">
                      Comprobante: {selectedOrder.notes.match(/\[Comprobante:\s*([^\]]+)\]/i)?.[1]}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Productos incluidos ({selectedOrder.items?.length ?? 0})
              </h3>
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                {(selectedOrder.items ?? []).length === 0 ? (
                  <p className="p-4 text-sm text-slate-600 text-center">
                    Sin detalle de productos registrado.
                  </p>
                ) : (
                  selectedOrder.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-sm bg-white"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {item.product?.name ?? `Producto ${item.productId.slice(0, 8)}`}
                        </p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          Cantidad: {item.quantity}
                          {item.unitPrice !== undefined
                            ? ` × ${formatCurrencyPEN(item.unitPrice)}`
                            : ''}
                        </p>
                      </div>
                      <p className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {item.totalPrice !== undefined
                          ? formatCurrencyPEN(item.totalPrice)
                          : item.unitPrice !== undefined
                          ? formatCurrencyPEN(Number(item.unitPrice) * item.quantity)
                          : '—'}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void handleCopyCourierSummary(selectedOrder)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold min-h-[44px] ${
                  copiedSummary
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                }`}
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span>Resumen copiado para WhatsApp</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-600" aria-hidden="true" />
                    <span>Copiar resumen para repartidor</span>
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {selectedOrder.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={updatingOrderId === selectedOrder.id}
                    onClick={() => void handleUpdateStatus(selectedOrder.id, 'CANCELLED')}
                    className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-sm font-semibold min-h-[44px]"
                  >
                    Cancelar pedido
                  </button>
                )}
                {(selectedOrder.status === 'PENDING' || selectedOrder.status === 'APPROVED') && (
                  <button
                    type="button"
                    disabled={updatingOrderId === selectedOrder.id}
                    onClick={() => void handleUpdateStatus(selectedOrder.id, 'PROCESSING')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold min-h-[44px]"
                  >
                    {updatingOrderId === selectedOrder.id && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    Pasar a En preparación
                  </button>
                )}
                {selectedOrder.status === 'PROCESSING' && (
                  <button
                    type="button"
                    disabled={updatingOrderId === selectedOrder.id}
                    onClick={() => void handleUpdateStatus(selectedOrder.id, 'SHIPPED')}
                    className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold min-h-[44px]"
                  >
                    Despachar pedido
                  </button>
                )}
                {selectedOrder.status === 'SHIPPED' && (
                  <button
                    type="button"
                    disabled={updatingOrderId === selectedOrder.id}
                    onClick={() => void handleUpdateStatus(selectedOrder.id, 'DELIVERED')}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold min-h-[44px]"
                  >
                    Marcar como Entregado
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </BusinessLayout>
  );
};

export default BusinessPedidos;
