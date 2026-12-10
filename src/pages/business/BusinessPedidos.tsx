import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { useApiResource, usePolling } from '../../hooks/useApiResource';
import { ordersService } from '../../services/ordersService';
import { BellRing, Bike, Check, PackageCheck, Truck, X } from 'lucide-react';
import type { Order, OrderStatus } from '../../types/api';
import { OrderStatusBadge } from '../../components/orders/OrderStatusBadge';
import { OrderDetailDrawer } from '../../components/orders/OrderDetailDrawer';
import {
  ACTIVE_STATUSES,
  formatMoney,
  itemCount,
  minutesSince,
  paymentLabel,
  personName,
} from '../../components/orders/orderFormat';

type Filter = 'active' | 'delivered' | 'cancelled' | 'all';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'active', label: 'En curso' },
  { key: 'delivered', label: 'Entregados' },
  { key: 'cancelled', label: 'Cancelados' },
  { key: 'all', label: 'Todos' },
];

/** Pitido corto para avisar un pedido nuevo (sin archivos de audio). */
function beep(): void {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // El navegador puede bloquear audio sin interacción previa.
  }
}

const btn = {
  primary: 'px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50',
  success: 'px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-semibold transition-all disabled:opacity-50',
  violet: 'px-3 py-1.5 bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 border border-violet-500/30 rounded-lg text-xs font-semibold transition-all disabled:opacity-50',
  danger: 'px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/25 rounded-lg text-xs font-semibold transition-all disabled:opacity-50',
};

const BusinessPedidos: React.FC = () => {
  const fetcher = useCallback(() => ordersService.getBusinessOrders(), []);
  const { data, loading, error, refetch } = useApiResource<Order[]>(fetcher);
  usePolling(refetch, 20_000);

  const [filter, setFilter] = useState<Filter>('active');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const orders = useMemo(() => data ?? [], [data]);
  const pending = orders.filter((o) => o.status === 'PENDING');
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  // Aviso sonoro y en la pestaña cuando entra un pedido nuevo.
  const knownPending = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.filter((o) => o.status === 'PENDING').map((o) => o.id));
    if (knownPending.current && [...ids].some((id) => !knownPending.current!.has(id))) beep();
    knownPending.current = ids;
    document.title = ids.size > 0 ? `(${ids.size}) Pedidos nuevos · Wask` : 'Wask Business';
    return () => {
      document.title = 'Wask Business';
    };
  }, [data]);

  const visible = orders.filter((o) => {
    if (filter === 'active') return ACTIVE_STATUSES.includes(o.status);
    if (filter === 'delivered') return o.status === 'DELIVERED';
    if (filter === 'cancelled') return o.status === 'CANCELLED';
    return true;
  });

  const changeStatus = async (order: Order, status: OrderStatus, message?: string) => {
    setBusyId(order.id);
    setActionError(null);
    try {
      await ordersService.updateOrderStatus(order.id, message ? { status, message } : { status });
      await refetch({ silent: true });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo actualizar el pedido');
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejecting) return;
    const reason = rejectReason.trim() || 'La tienda no puede atender el pedido';
    await changeStatus(rejecting, 'CANCELLED', reason);
    setRejecting(null);
    setRejectReason('');
  };

  /** Botones según el estado. Con repartidor asignado, él marca recogido/entregado. */
  const renderActions = (order: Order) => {
    const busy = busyId === order.id;
    const reject = (
      <button key="reject" disabled={busy} onClick={() => setRejecting(order)} className={btn.danger}>
        <X className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />
        {order.status === 'PENDING' ? 'Rechazar' : 'Cancelar'}
      </button>
    );
    switch (order.status) {
      case 'PENDING':
        return [
          <button key="ok" disabled={busy} onClick={() => changeStatus(order, 'APPROVED')} className={btn.primary}>
            <Check className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />Aceptar
          </button>,
          reject,
        ];
      case 'APPROVED':
        return [
          <button key="ready" disabled={busy} onClick={() => changeStatus(order, 'PROCESSING')} className={btn.success}>
            <PackageCheck className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />Listo para recoger
          </button>,
          reject,
        ];
      case 'PROCESSING':
        return [
          ...(order.deliveryUser
            ? []
            : [
                <button key="own" disabled={busy} onClick={() => changeStatus(order, 'SHIPPED', 'Enviado con repartidor de la tienda')} className={btn.violet}>
                  <Truck className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />Enviar con mi repartidor
                </button>,
              ]),
          reject,
        ];
      case 'SHIPPED':
        return order.deliveryUser
          ? []
          : [
              <button key="done" disabled={busy} onClick={() => changeStatus(order, 'DELIVERED')} className={btn.success}>
                <Check className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />Marcar entregado
              </button>,
            ];
      default:
        return [];
    }
  };

  const counts = {
    pending: pending.length,
    preparing: orders.filter((o) => o.status === 'APPROVED' || o.status === 'PROCESSING').length,
    onTheWay: orders.filter((o) => o.status === 'SHIPPED').length,
    delivered: orders.filter((o) => o.status === 'DELIVERED').length,
  };

  return (
    <BusinessLayout title="Pedidos" subtitle="Acepta, prepara y despacha los pedidos de la app">
      <div className="space-y-6">
        {pending.length > 0 && (
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
            <BellRing className="w-5 h-5 animate-pulse" />
            <p className="text-sm font-medium flex-1">
              Tienes {pending.length} pedido{pending.length > 1 ? 's' : ''} nuevo{pending.length > 1 ? 's' : ''} esperando
              respuesta. El cliente puede cancelar mientras no lo aceptes.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Nuevos', value: counts.pending, color: 'text-amber-400' },
            { label: 'En preparación', value: counts.preparing, color: 'text-blue-400' },
            { label: 'En camino', value: counts.onTheWay, color: 'text-violet-400' },
            { label: 'Entregados', value: counts.delivered, color: 'text-emerald-400' },
          ].map((s) => (
            <div key={s.label} className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-5">
              <p className="text-xs text-white/40 mb-1">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {actionError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex justify-between">
            {actionError}
            <button onClick={() => setActionError(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filter === f.key ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'text-white/50 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <AsyncSection
          loading={loading}
          error={error && orders.length === 0 ? error : null}
          onRetry={refetch}
          isEmpty={!loading && visible.length === 0}
          emptyMessage={filter === 'active' ? 'No hay pedidos en curso. Los nuevos aparecerán aquí automáticamente.' : 'No hay pedidos en esta vista.'}
          loadingMessage="Cargando pedidos…"
        >
          <div className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                    {['Pedido', 'Cliente', 'Ítems', 'Total', 'Repartidor', 'Estado', 'Acciones'].map((col) => (
                      <th key={col} className="px-5 py-3.5 text-left text-[11px] font-semibold text-white/40 uppercase tracking-wider">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedId(order.id)}
                      className={`cursor-pointer hover:bg-white/[0.03] transition-all border-b border-white/[0.05] last:border-b-0 ${
                        order.status === 'PENDING' ? 'bg-amber-500/[0.04]' : ''
                      }`}
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-mono text-blue-400/80 whitespace-nowrap">{order.orderNumber ?? order.id.slice(0, 8)}</p>
                        <p className="text-xs text-white/35">hace {minutesSince(order.createdAt)} min</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-white/80">{personName(order.customer)}</p>
                        <p className="text-xs text-white/35 max-w-[220px] truncate">{order.deliveryAddress ?? ''}</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-white/50">{itemCount(order)}</td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-white/85 whitespace-nowrap">{formatMoney(order.grandTotal)}</p>
                        <p className="text-xs text-white/35">{paymentLabel(order.paymentMethod)}</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-white/60">
                        {order.deliveryUser ? (
                          <span className="inline-flex items-center gap-1.5"><Bike className="w-3.5 h-3.5 text-blue-400" />{personName(order.deliveryUser)}</span>
                        ) : (
                          <span className="text-white/30">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4"><OrderStatusBadge status={order.status} /></td>
                      <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-2 flex-wrap">{renderActions(order)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </AsyncSection>
      </div>

      {selected && (
        <OrderDetailDrawer
          order={selected}
          onClose={() => setSelectedId(null)}
          actions={renderActions(selected).length ? renderActions(selected) : undefined}
        />
      )}

      {rejecting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0f0f0f] border border-white/10 rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-white font-bold text-lg">
              {rejecting.status === 'PENDING' ? 'Rechazar' : 'Cancelar'} pedido {rejecting.orderNumber}
            </h3>
            <p className="text-white/50 text-sm mt-1 mb-4">El cliente verá este motivo en la app.</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {['Sin stock de un producto', 'Tienda por cerrar', 'Fuera de zona de reparto'].map((r) => (
                <button key={r} onClick={() => setRejectReason(r)} className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white/70">
                  {r}
                </button>
              ))}
            </div>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={2}
              maxLength={300}
              placeholder="Motivo"
              className="w-full px-3 py-2.5 rounded-xl bg-white/[0.06] border border-white/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40 resize-none"
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => { setRejecting(null); setRejectReason(''); }} className="flex-1 py-2.5 rounded-xl border border-white/20 text-white/70 text-sm">
                Volver
              </button>
              <button onClick={confirmReject} disabled={busyId === rejecting.id} className="flex-1 py-2.5 rounded-xl bg-red-500/80 hover:bg-red-500 text-white font-semibold text-sm disabled:opacity-50">
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </BusinessLayout>
  );
};

export default BusinessPedidos;
