import { apiClient } from './apiClient';
import type {
  InventoryItem,
  StockMovementDto,
  TransferStockDto,
  Warehouse,
} from '../types/api';

export interface CreateWarehouseDto {
  name: string;
  code: string;
  address?: string;
  region?: string;
}

export interface UpsertInventoryItemDto {
  productId: string;
  warehouseId: string;
  availableStock: number;
  minimumStock?: number;
}

export const inventoryService = {
  getMyInventory: () => apiClient.get<InventoryItem[]>('/inventory/my-inventory'),

  getLowStock: () => apiClient.get<InventoryItem[]>('/inventory/low-stock'),

  getWarehouses: (businessId?: string) =>
    apiClient.get<Warehouse[]>(
      '/inventory/warehouses',
      businessId ? { query: { businessId } } : undefined,
    ),

  createWarehouse: (payload: CreateWarehouseDto) => {
    const cleanPayload: CreateWarehouseDto = {
      name: payload.name.trim(),
      code: payload.code.trim(),
      ...(payload.address?.trim() ? { address: payload.address.trim() } : {}),
      ...(payload.region?.trim() ? { region: payload.region.trim() } : {}),
    };
    return apiClient.post<Warehouse>('/inventory/warehouses', cleanPayload);
  },

  upsertInventoryItem: (payload: UpsertInventoryItemDto) => {
    const cleanPayload: UpsertInventoryItemDto = {
      productId: payload.productId,
      warehouseId: payload.warehouseId,
      availableStock: Math.max(0, Math.trunc(Number(payload.availableStock))),
      ...(typeof payload.minimumStock === 'number' && Number.isFinite(payload.minimumStock)
        ? { minimumStock: Math.max(0, Math.trunc(payload.minimumStock)) }
        : {}),
    };
    return apiClient.post<InventoryItem>('/inventory/items', cleanPayload);
  },

  transferStock: (payload: TransferStockDto) => {
    const cleanPayload: TransferStockDto = {
      fromWarehouseId: payload.fromWarehouseId,
      toWarehouseId: payload.toWarehouseId,
      productId: payload.productId,
      quantity: Math.max(1, Math.trunc(Number(payload.quantity))),
      ...(payload.reason?.trim() ? { reason: payload.reason.trim() } : {}),
    };
    return apiClient.post<unknown>('/inventory/transfer', cleanPayload);
  },

  createMovement: (payload: StockMovementDto) =>
    apiClient.post<StockMovementDto>('/inventory/movements', payload),
};
