import { apiClient } from './apiClient';
import type {
  CreateProductDto,
  ImagePreset,
  Product,
  ProductApprovalStatus,
  ProductStatus,
  UpdateProductDto,
  UploadedImageResponse,
  UploadImageDto,
} from '../types/api';

export interface ProductsQuery {
  q?: string;
  category?: string;
  status?: ProductStatus;
  approvalStatus?: ProductApprovalStatus;
  businessId?: string;
  page?: number;
  pageSize?: number;
  [key: string]: string | number | boolean | undefined | null;
}

/**
 * Strictly keep only DTO-whitelisted keys and omit blank optional strings
 * so backend ValidationPipe (forbidNonWhitelisted + @IsUUID) never rejects payloads.
 */
function buildCreateProductPayload(dto: CreateProductDto): CreateProductDto {
  const payload: CreateProductDto = {
    sku: dto.sku.trim(),
    name: dto.name.trim(),
    category: dto.category.trim(),
    price: Number(dto.price),
  };

  if (dto.description?.trim()) payload.description = dto.description.trim();
  if (dto.barcode?.trim()) payload.barcode = dto.barcode.trim();
  if (dto.subcategory?.trim()) payload.subcategory = dto.subcategory.trim();
  if (Array.isArray(dto.images) && dto.images.length > 0) {
    const cleanImages = dto.images.filter((url) => typeof url === 'string' && url.trim().length > 0);
    if (cleanImages.length > 0) payload.images = cleanImages;
  }
  if (typeof dto.minimumStock === 'number' && Number.isFinite(dto.minimumStock)) {
    payload.minimumStock = Math.max(0, Math.trunc(dto.minimumStock));
  }
  if (typeof dto.maximumStock === 'number' && Number.isFinite(dto.maximumStock)) {
    payload.maximumStock = Math.max(0, Math.trunc(dto.maximumStock));
  }
  if (dto.warehouseId?.trim()) payload.warehouseId = dto.warehouseId.trim();
  if (typeof dto.initialStock === 'number' && Number.isFinite(dto.initialStock) && dto.initialStock >= 0) {
    payload.initialStock = Math.trunc(dto.initialStock);
  }

  return payload;
}

/**
 * Strict whitelist builder for UpdateProductDto.
 * Omits empty strings, undefined, NaN and non-whitelisted properties.
 */
export function buildUpdateProductPayload(dto: UpdateProductDto): UpdateProductDto {
  const payload: UpdateProductDto = {};

  if (dto.sku?.trim()) payload.sku = dto.sku.trim();
  if (dto.name?.trim()) payload.name = dto.name.trim();
  if (dto.category?.trim()) payload.category = dto.category.trim();
  if (typeof dto.price === 'number' && Number.isFinite(dto.price) && dto.price >= 0) {
    payload.price = Number(dto.price);
  }
  if (dto.description !== undefined) {
    const trimmed = dto.description.trim();
    if (trimmed) payload.description = trimmed;
  }
  if (dto.barcode?.trim()) payload.barcode = dto.barcode.trim();
  if (dto.subcategory?.trim()) payload.subcategory = dto.subcategory.trim();
  if (Array.isArray(dto.images)) {
    const cleanImages = dto.images.filter((url) => typeof url === 'string' && url.trim().length > 0);
    payload.images = cleanImages;
  }
  if (typeof dto.minimumStock === 'number' && Number.isFinite(dto.minimumStock) && dto.minimumStock >= 0) {
    payload.minimumStock = Math.trunc(dto.minimumStock);
  }
  if (typeof dto.maximumStock === 'number' && Number.isFinite(dto.maximumStock) && dto.maximumStock >= 0) {
    payload.maximumStock = Math.trunc(dto.maximumStock);
  }
  if (dto.warehouseId?.trim()) payload.warehouseId = dto.warehouseId.trim();
  if (typeof dto.initialStock === 'number' && Number.isFinite(dto.initialStock) && dto.initialStock >= 0) {
    payload.initialStock = Math.trunc(dto.initialStock);
  }
  if (dto.status) payload.status = dto.status;

  return payload;
}

export const productsService = {
  getProducts: (query?: ProductsQuery) =>
    apiClient.get<Product[]>('/products', { query }),

  getPendingProducts: () =>
    apiClient.get<Product[]>('/products/pending-approval'),

  getProduct: (id: string) => apiClient.get<Product>(`/products/${id}`),

  createProduct: (payload: CreateProductDto) =>
    apiClient.post<Product>('/products', buildCreateProductPayload(payload)),

  updateProduct: (id: string, payload: UpdateProductDto) =>
    apiClient.patch<Product>(`/products/${id}`, buildUpdateProductPayload(payload)),

  toggleAvailability: (id: string) =>
    apiClient.post<Product>(`/products/${id}/toggle-availability`, {}),

  approveProduct: (id: string) =>
    apiClient.post<Product>(`/products/${id}/approve`, {}),

  rejectProduct: (id: string, reason: string) =>
    apiClient.post<Product>(`/products/${id}/reject`, { reason }),

  archiveProduct: (id: string) =>
    apiClient.post<Product>(`/products/${id}/archive`, {}),

  deleteProduct: (id: string) =>
    apiClient.delete<{ deleted: boolean }>(`/products/${id}`),

  uploadImage: (payload: UploadImageDto) => {
    const cleanPayload: UploadImageDto = {
      filename: payload.filename,
      dataUrl: payload.dataUrl,
      ...(payload.mimeType ? { mimeType: payload.mimeType } : {}),
    };
    return apiClient.post<UploadedImageResponse>('/uploads', cleanPayload);
  },

  getImagePresets: () => apiClient.get<ImagePreset[]>('/uploads/presets'),
};
