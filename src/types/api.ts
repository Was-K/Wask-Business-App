/**
 * Shared API contract types for Wask Business App.
 * Roles: ADMIN | CUSTOMER | BUSINESS_OWNER | DELIVERY
 * CUSTOMER and DELIVERY are blocked at the frontend login; they use mobile/delivery apps.
 */

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
  message?: string;
}

export interface ApiErrorPayload {
  success: false;
  message?: string;
  error?: string;
  statusCode?: number;
  timestamp?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type UserRole = 'ADMIN' | 'CUSTOMER' | 'BUSINESS_OWNER' | 'DELIVERY';

export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DISABLED';

export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type OperationalStatus = 'ACTIVE' | 'PAUSED' | 'SUSPENDED';

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type ProductApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type OrderStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Business {
  id: string;
  companyName: string;
  name?: string;
  businessIdentifier: string;
  fiscalData?: Record<string, unknown> | null;
  address?: string | null;
  phone?: string | null;
  industry?: string | null;
  logo?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  operationalStatus?: OperationalStatus;
  verificationStatus?: VerificationStatus;
  rejectionReason?: string | null;
  users?: User[];
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  uuid?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  businessId?: string | null;
  status?: UserStatus;
  isVerified?: boolean;
  business?: Business | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Warehouse {
  id: string;
  name: string;
  code?: string;
  address?: string;
  region?: string;
  _count?: {
    items?: number;
    inventoryItems?: number;
  };
  itemCount?: number;
  [key: string]: unknown;
}

export interface ProductInventoryBreakdown {
  id: string;
  availableStock: number;
  reservedStock?: number;
  minimumStock?: number;
  warehouseId: string;
  warehouse?: {
    id: string;
    name: string;
    code?: string;
    address?: string;
    region?: string;
  };
}

export interface InventoryItem {
  id: string;
  productId: string;
  warehouseId: string;
  availableStock: number;
  reservedStock?: number;
  minimumStock?: number;
  product?: Product;
  warehouse?: Warehouse;
  [key: string]: unknown;
}

export interface Product {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  category: string;
  subcategory?: string | null;
  images?: string[];
  totalStock?: number;
  businessId: string;
  minimumStock?: number;
  maximumStock?: number | null;
  price: number | string;
  currency?: string;
  status: ProductStatus;
  approvalStatus?: ProductApprovalStatus;
  rejectionReason?: string | null;
  approvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  business?: Business;
  inventory?: ProductInventoryBreakdown[];
}

export interface CreateProductDto {
  sku: string;
  name: string;
  category: string;
  price: number;
  description?: string;
  barcode?: string;
  subcategory?: string;
  images?: string[];
  minimumStock?: number;
  maximumStock?: number;
  status?: ProductStatus;
  businessId?: string;
  warehouseId?: string;
  initialStock?: number;
}

export type UpdateProductDto = Partial<CreateProductDto>;

export interface UploadImageDto {
  filename: string;
  dataUrl: string;
  mimeType?: string;
}

export interface UploadedImageResponse {
  id: string;
  url: string;
  filename: string;
}

export interface ImagePreset {
  id: string;
  label: string;
  url: string;
}

export interface TransferStockDto {
  fromWarehouseId: string;
  toWarehouseId: string;
  productId: string;
  quantity: number;
  reason?: string;
}

export interface CreateBusinessDto {
  companyName: string;
  businessIdentifier: string;
  address?: string;
  phone?: string;
  industry?: string;
  logo?: string;
  latitude?: number;
  longitude?: number;
  operationalStatus?: OperationalStatus;
  fiscalData?: Record<string, unknown>;
}

export type UpdateBusinessDto = Partial<CreateBusinessDto>;

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice?: number;
  totalPrice?: number;
  product?: Product;
}

export interface Order {
  id: string;
  orderNumber?: string;
  customerId: string;
  businessId: string;
  warehouseId?: string | null;
  deliveryUserId?: string | null;
  items: OrderItem[];
  status: OrderStatus;
  paymentMethod?: string;
  subtotal?: number | string;
  deliveryFee?: number | string;
  taxTotal?: number | string;
  grandTotal?: number | string;
  currency?: string;
  notes?: string;
  deliveryAddress?: string;
  customer?: User;
  business?: Business;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateOrderDto {
  businessId: string;
  items: Array<{ productId: string; quantity: number }>;
  notes?: string;
  deliveryAddress?: string;
  warehouseId?: string;
  paymentMethod?: string;
}

export interface UpdateOrderStatusDto {
  status: OrderStatus;
  message?: string;
}

export interface DashboardSummary {
  totalOrders?: number;
  completedOrders?: number;
  pendingOrders?: number;
  totalProducts?: number;
  lowStockItems?: number;
  totalRevenue?: number;
  productsPendingApproval?: number;
  averageTicket?: number;
  averageMonthlyRevenue?: number;
  growthRate?: number;
  grossMargin?: number;
  retentionRate?: number;
  [key: string]: unknown;
}

export interface AdminOverview {
  totalUsers?: number;
  totalCustomers?: number;
  totalBusinesses?: number;
  pendingBusinesses?: number;
  pendingProducts?: number;
  pendingApprovals?: number;
  totalOrders?: number;
  completedOrders?: number;
  totalRevenue?: number;
  averageMonthlyRevenue?: number;
  growthRate?: number;
  grossMargin?: number;
  retentionRate?: number;
  [key: string]: unknown;
}

export interface OrderMonthlyMetric {
  month: string;
  revenue: number;
  orders: number;
  averageTicket: number;
}

export interface OrderTopProductMetric {
  name: string;
  units: number;
  revenue: number;
}

export interface OrderAnalyticsResponse {
  byStatus?:
    | Record<string, number>
    | Array<{
        status: string;
        count?: number;
        _count?: number | { _all?: number };
        total?: number;
      }>;
  monthly?: OrderMonthlyMetric[];
  topProducts?: OrderTopProductMetric[];
  [key: string]: unknown;
}

export interface StockMovementDto {
  inventoryItemId: string;
  type: 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT' | 'RESERVATION' | 'RELEASE';
  quantity: number;
  reason?: string;
}

export interface Notification {
  id: string;
  title: string;
  body?: string;
  read?: boolean;
  createdAt?: string;
  [key: string]: unknown;
}

export interface AppSettings {
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Deprecated — kept temporarily to avoid breaking imports that haven't been
// migrated yet. Do not use in new code. Use Business instead.
// ---------------------------------------------------------------------------

/** @deprecated Use Business instead */
export interface Supplier {
  id: string;
  supplierName: string;
  businessIdentifier: string;
  companyData?: Record<string, unknown>;
  certifications?: Record<string, unknown>;
  operationalRegions?: Record<string, unknown>;
  verified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** @deprecated Use CreateBusinessDto instead */
export interface CreateSupplierDto {
  supplierName: string;
  businessIdentifier: string;
  companyData?: Record<string, unknown>;
  certifications?: Record<string, unknown>;
  operationalRegions?: Record<string, unknown>;
}

/** @deprecated */
export type UpdateSupplierDto = Partial<CreateSupplierDto>;

export type InventoryMovement = StockMovementDto & {
  id?: string;
  warehouseId?: string;
  productId?: string;
};
