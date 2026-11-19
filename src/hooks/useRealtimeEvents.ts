import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL } from '../services/env';
import { getAccessToken } from '../services/tokenStorage';

export interface RealtimeEventItem {
  id: string;
  event: string;
  kind: 'order' | 'stock';
  message: string;
  payload: unknown;
  receivedAt: string;
}

export interface UseRealtimeEventsOptions {
  enabled?: boolean;
  onOrderEvent?: (event: string, payload: unknown) => void;
  onStockEvent?: (event: string, payload: unknown) => void;
}

function getRealtimeUrl(): string {
  try {
    const parsed = new URL(API_BASE_URL);
    return `${parsed.origin}/realtime`;
  } catch {
    return 'http://localhost:3000/realtime';
  }
}

function formatEventMessage(eventName: string, payload: unknown): string {
  const data = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const orderNumber =
    typeof data.orderNumber === 'string'
      ? data.orderNumber
      : typeof data.id === 'string'
      ? data.id.slice(0, 8)
      : '';
  const status = typeof data.status === 'string' ? data.status : '';

  if (eventName === 'orders:created' || eventName === 'order:created') {
    return orderNumber
      ? `Nuevo pedido recibido (${orderNumber})`
      : 'Nuevo pedido recibido en tiempo real';
  }
  if (eventName.startsWith('orders:')) {
    return orderNumber
      ? `Pedido ${orderNumber} actualizado${status ? ` (${status})` : ''}`
      : 'Actualización de pedido recibida';
  }
  if (eventName.startsWith('stock:') || eventName.startsWith('catalog:')) {
    return 'Stock o catálogo actualizado';
  }
  return 'Novedad en tu tienda';
}

export function useRealtimeEvents(options: UseRealtimeEventsOptions = {}) {
  const { enabled = true, onOrderEvent, onStockEvent } = options;
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<RealtimeEventItem | null>(null);

  const onOrderRef = useRef(onOrderEvent);
  const onStockRef = useRef(onStockEvent);

  useEffect(() => {
    onOrderRef.current = onOrderEvent;
  }, [onOrderEvent]);

  useEffect(() => {
    onStockRef.current = onStockEvent;
  }, [onStockEvent]);

  const dismissLastEvent = useCallback(() => {
    setLastEvent(null);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const token = getAccessToken();
    if (!token) return;

    const socket: Socket = io(getRealtimeUrl(), {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2500,
      timeout: 5000,
      auth: { token },
    });

    const handleIncoming = (eventName: string, payload: unknown) => {
      const isOrder = eventName.startsWith('orders:') || eventName.startsWith('order:');
      const isStock = eventName.startsWith('stock:') || eventName.startsWith('catalog:');
      if (!isOrder && !isStock) return;

      const item: RealtimeEventItem = {
        id: `${eventName}-${Date.now()}`,
        event: eventName,
        kind: isOrder ? 'order' : 'stock',
        message: formatEventMessage(eventName, payload),
        payload,
        receivedAt: new Date().toISOString(),
      };

      setLastEvent(item);
      if (isOrder) {
        onOrderRef.current?.(eventName, payload);
      } else {
        onStockRef.current?.(eventName, payload);
      }
    };

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('dashboard:subscribe', { scope: 'business' });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', () => {
      setConnected(false);
    });

    socket.onAny((eventName: string, payload: unknown) => {
      handleIncoming(eventName, payload);
    });

    return () => {
      socket.offAny();
      socket.disconnect();
      setConnected(false);
    };
  }, [enabled]);

  return {
    connected,
    lastEvent,
    dismissLastEvent,
  };
}
