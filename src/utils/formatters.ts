import type {
  ImagePreset,
  OrderAnalyticsResponse,
  OrderMonthlyMetric,
  OrderTopProductMetric,
  Product,
} from '../types/api';
import { API_BASE_URL } from '../services/env';

function getApiOrigin(): string {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export const FALLBACK_IMAGE_PRESETS: ImagePreset[] = [
  { id: 'pilsen-630', label: 'Pilsen 630ml', url: `${getApiOrigin()}/uploads/pilsen-630.png` },
  { id: 'cristal-1l', label: 'Cristal 1L', url: `${getApiOrigin()}/uploads/cristal-1l.png` },
  { id: 'cusquena-trigo', label: 'Cusqueña Trigo', url: `${getApiOrigin()}/uploads/cusquena-trigo.png` },
  { id: 'pisco-quebranta', label: 'Pisco Quebranta', url: `${getApiOrigin()}/uploads/pisco-quebranta.png` },
  { id: 'vino-tinto', label: 'Vino Tinto', url: `${getApiOrigin()}/uploads/vino-tinto.png` },
  { id: 'whisky-red', label: 'Whisky', url: `${getApiOrigin()}/uploads/whisky-red.png` },
  { id: 'ron-cartavio', label: 'Ron Cartavio', url: `${getApiOrigin()}/uploads/ron-cartavio.png` },
  { id: 'hielo-3kg', label: 'Hielo 3kg', url: `${getApiOrigin()}/uploads/hielo-3kg.png` },
  { id: 'store-miraflores', label: 'Tienda Miraflores', url: `${getApiOrigin()}/uploads/store-miraflores.png` },
  { id: 'store-sanisidro', label: 'Tienda San Isidro', url: `${getApiOrigin()}/uploads/store-sanisidro.png` },
];

export function formatCurrencyPEN(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return `S/ ${num.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDatePE(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getProductImageUrl(product?: Pick<Product, 'images'> | null): string | null {
  if (!product || !product.images) return null;
  if (Array.isArray(product.images)) {
    const first = product.images.find(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    );
    return first ?? null;
  }
  if (typeof product.images === 'string' && (product.images as string).trim().length > 0) {
    return product.images as string;
  }
  return null;
}

export function getProductTotalStock(product?: Product | null): number {
  if (!product) return 0;
  if (typeof product.totalStock === 'number' && Number.isFinite(product.totalStock)) {
    return product.totalStock;
  }
  if (Array.isArray(product.inventory)) {
    return product.inventory.reduce((acc, item) => acc + (Number(item.availableStock) || 0), 0);
  }
  return 0;
}

export interface NormalizedOrderAnalytics {
  byStatus: Array<{ status: string; count: number }>;
  monthly: OrderMonthlyMetric[];
  topProducts: OrderTopProductMetric[];
}

export function normalizeOrderAnalytics(raw: unknown): NormalizedOrderAnalytics {
  if (!raw) {
    return { byStatus: [], monthly: [], topProducts: [] };
  }

  // Legacy array shape: e.g. [{ status: 'PENDING', count: 3 }] or [{ month, revenue, ... }]
  if (Array.isArray(raw)) {
    const byStatus: Array<{ status: string; count: number }> = [];
    const monthly: OrderMonthlyMetric[] = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.status === 'string') {
        const count =
          typeof rec.count === 'number'
            ? rec.count
            : typeof rec._count === 'number'
            ? rec._count
            : Number(rec.total ?? 0);
        byStatus.push({ status: rec.status, count: Number.isFinite(count) ? count : 0 });
      } else if (typeof rec.month === 'string') {
        monthly.push({
          month: rec.month,
          revenue: Number(rec.revenue ?? 0),
          orders: Number(rec.orders ?? 0),
          averageTicket: Number(rec.averageTicket ?? 0),
        });
      }
    }
    return { byStatus, monthly, topProducts: [] };
  }

  if (typeof raw === 'object') {
    const obj = raw as OrderAnalyticsResponse;
    let byStatus: Array<{ status: string; count: number }> = [];

    if (Array.isArray(obj.byStatus)) {
      byStatus = obj.byStatus
        .filter((s) => !!s && typeof s === 'object' && typeof s.status === 'string')
        .map((s) => {
          const countObj =
            s._count && typeof s._count === 'object'
              ? (s._count as { _all?: number })
              : null;
          const rawCount =
            typeof s.count === 'number'
              ? s.count
              : typeof s._count === 'number'
              ? s._count
              : typeof countObj?._all === 'number'
              ? countObj._all
              : Number(s.total ?? 0);
          return {
            status: s.status,
            count: Number.isFinite(rawCount) ? rawCount : 0,
          };
        });
    } else if (obj.byStatus && typeof obj.byStatus === 'object') {
      byStatus = Object.entries(obj.byStatus).map(([status, count]) => ({
        status,
        count: Number(count ?? 0),
      }));
    }

    const monthly: OrderMonthlyMetric[] = Array.isArray(obj.monthly)
      ? obj.monthly.map((m) => ({
          month: String(m.month ?? ''),
          revenue: Number(m.revenue ?? 0),
          orders: Number(m.orders ?? 0),
          averageTicket: Number(m.averageTicket ?? 0),
        }))
      : [];

    const topProducts: OrderTopProductMetric[] = Array.isArray(obj.topProducts)
      ? obj.topProducts.map((p) => ({
          name: String(p.name ?? 'Producto'),
          units: Number(p.units ?? 0),
          revenue: Number(p.revenue ?? 0),
        }))
      : [];

    return { byStatus, monthly, topProducts };
  }

  return { byStatus: [], monthly: [], topProducts: [] };
}
