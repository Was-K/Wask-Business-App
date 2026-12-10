import React from 'react';
import { Bike, MapPin, Phone, StickyNote, Store, User, Wallet, X } from 'lucide-react';
import type { Order } from '../../types/api';
import { OrderStatusBadge } from './OrderStatusBadge';
import { ORDER_STATUS_LABEL, formatDateTime, formatMoney, paymentLabel, personName } from './orderFormat';

interface OrderDetailDrawerProps {
  order: Order;
  onClose: () => void;
  /** Botones de acción (dependen de quién mira: tienda o admin). */
  actions?: React.ReactNode;
  showBusiness?: boolean;
}

const Row: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
  <div className="flex gap-3">
    <div className="w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-white/50 flex-shrink-0">{icon}</div>
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wider text-white/35 font-semibold">{label}</p>
      <div className="text-sm text-white/85 break-words">{children}</div>
    </div>
  </div>
);

export const OrderDetailDrawer: React.FC<OrderDetailDrawerProps> = ({ order, onClose, actions, showBusiness }) => {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <aside
        className="h-full w-full max-w-md bg-[#0c0d10] border-l border-white/10 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-white/40 font-mono">#{order.orderNumber ?? order.id.slice(0, 8)}</p>
            <h3 className="text-lg font-bold text-white mt-1">{formatMoney(order.grandTotal)}</h3>
            <div className="mt-2">
              <OrderStatusBadge status={order.status} />
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {showBusiness && (
            <Row icon={<Store className="w-4 h-4" />} label="Tienda">
              {order.business?.companyName ?? '—'}
            </Row>
          )}
          <Row icon={<User className="w-4 h-4" />} label="Cliente">
            {personName(order.customer)}
            {order.customer?.phone && (
              <a href={`tel:${order.customer.phone}`} className="flex items-center gap-1 text-blue-400 hover:underline text-xs mt-0.5">
                <Phone className="w-3 h-3" /> {order.customer.phone}
              </a>
            )}
          </Row>
          <Row icon={<MapPin className="w-4 h-4" />} label="Dirección de entrega">
            {order.deliveryAddress ?? '—'}
          </Row>
          {order.notes && (
            <Row icon={<StickyNote className="w-4 h-4" />} label="Nota del cliente">
              <span className="text-amber-300">{order.notes}</span>
            </Row>
          )}
          <Row icon={<Wallet className="w-4 h-4" />} label="Pago contra entrega">
            {paymentLabel(order.paymentMethod)}
          </Row>
          <Row icon={<Bike className="w-4 h-4" />} label="Repartidor">
            {order.deliveryUser ? (
              <>
                {personName(order.deliveryUser)}
                {order.deliveryUser.phone && (
                  <a href={`tel:${order.deliveryUser.phone}`} className="flex items-center gap-1 text-blue-400 hover:underline text-xs mt-0.5">
                    <Phone className="w-3 h-3" /> {order.deliveryUser.phone}
                  </a>
                )}
              </>
            ) : (
              <span className="text-white/40">
                {order.status === 'PENDING' ? 'Se asigna cuando aceptes el pedido' : 'Buscando repartidor…'}
              </span>
            )}
          </Row>

          <div className="border-t border-white/[0.06] pt-5">
            <p className="text-[11px] uppercase tracking-wider text-white/35 font-semibold mb-3">Productos</p>
            <div className="space-y-2">
              {order.items.map((item, i) => (
                <div key={item.id ?? i} className="flex items-center gap-3 text-sm">
                  <span className="font-bold text-white w-8">{item.quantity}×</span>
                  <span className="flex-1 text-white/80">{item.product?.name ?? item.productId.slice(0, 8)}</span>
                  <span className="text-white/60">{formatMoney(item.total)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-white/50"><span>Subtotal</span><span>{formatMoney(order.subtotal)}</span></div>
              <div className="flex justify-between text-white/50">
                <span>Delivery</span>
                <span>{Number(order.deliveryFee ?? 0) === 0 ? 'Gratis' : formatMoney(order.deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-white font-bold pt-1.5 border-t border-white/[0.06]">
                <span>Total</span><span>{formatMoney(order.grandTotal)}</span>
              </div>
            </div>
          </div>

          {order.events && order.events.length > 0 && (
            <div className="border-t border-white/[0.06] pt-5">
              <p className="text-[11px] uppercase tracking-wider text-white/35 font-semibold mb-3">Historial</p>
              <ol className="space-y-3">
                {order.events.map((ev) => (
                  <li key={ev.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-blue-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-white/85">{ev.message || ORDER_STATUS_LABEL[ev.status]}</p>
                      <p className="text-xs text-white/35">{formatDateTime(ev.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {actions && <div className="px-6 py-4 border-t border-white/[0.08] flex flex-wrap gap-2">{actions}</div>}
      </aside>
    </div>
  );
};
