import React, { useCallback, useState } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { Modal } from '../../components/ui/Modal';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  getApprovalBadgeMeta,
  getProductStatusMeta,
} from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { productsService } from '../../services/productsService';
import { ENABLE_MOCKS } from '../../services/env';
import {
  formatCurrencyPEN,
  getProductImageUrl,
  getProductTotalStock,
} from '../../utils/formatters';
import type { Product, ProductApprovalStatus } from '../../types/api';

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'PROD-001',
    sku: 'SKU-001',
    name: 'Pisco Quebranta 500ml',
    category: 'Pisco',
    businessId: 'mock-biz',
    price: 45,
    status: 'DRAFT',
    approvalStatus: 'PENDING',
    totalStock: 14,
  },
];

const FILTER_OPTIONS: Array<{ label: string; value: ProductApprovalStatus | 'ALL' }> = [
  { label: 'Todos', value: 'ALL' },
  { label: 'Pendientes', value: 'PENDING' },
  { label: 'Aprobados', value: 'APPROVED' },
  { label: 'Rechazados', value: 'REJECTED' },
];

const Productos: React.FC = () => {
  const [filter, setFilter] = useState<ProductApprovalStatus | 'ALL'>('ALL');
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetcher = useCallback(
    () =>
      filter === 'PENDING'
        ? productsService.getPendingProducts()
        : productsService.getProducts(
            filter !== 'ALL' ? { approvalStatus: filter } : undefined,
          ),
    [filter],
  );

  const { data, loading, error, refetch } = useApiResource<Product[]>(fetcher);

  const products: Product[] =
    data && data.length > 0 ? data : ENABLE_MOCKS ? MOCK_PRODUCTS : [];

  const isEmpty = !loading && !error && products.length === 0;

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    try {
      await productsService.approveProduct(id);
      await refetch();
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectTarget) return;
    setActionLoading(true);
    try {
      await productsService.rejectProduct(
        rejectTarget,
        rejectReason || 'No cumple los requisitos del marketplace.',
      );
      setRejectTarget(null);
      setRejectReason('');
      await refetch();
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await productsService.deleteProduct(deleteTarget.id);
      setDeleteTarget(null);
      await refetch();
    } finally {
      setActionLoading(false);
    }
  };

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'product',
      header: 'Producto',
      render: (product) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          <ProductThumbnail src={getProductImageUrl(product)} alt={product.name} />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">{product.name}</p>
            <p className="text-xs font-mono text-slate-600 tabular-nums">{product.sku}</p>
            {product.rejectionReason && (
              <p className="text-xs text-red-700 mt-0.5 max-w-[200px] truncate">
                {product.rejectionReason}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Categoría',
      render: (product) => <span className="text-slate-700">{product.category}</span>,
    },
    {
      key: 'price',
      header: 'Precio',
      render: (product) => (
        <span className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
          {formatCurrencyPEN(product.price)}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      render: (product) => (
        <span className="font-medium text-slate-800 tabular-nums">
          {getProductTotalStock(product)} uds
        </span>
      ),
    },
    {
      key: 'business',
      header: 'Negocio',
      render: (product) => (
        <span className="text-slate-700">
          {product.business?.companyName ?? product.business?.name ?? product.businessId.slice(0, 8)}
        </span>
      ),
    },
    {
      key: 'approval',
      header: 'Aprobación',
      render: (product) => {
        const meta = getApprovalBadgeMeta(product.approvalStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} showDot />;
      },
    },
    {
      key: 'status',
      header: 'Estado',
      render: (product) => {
        const meta = getProductStatusMeta(product.status, product.approvalStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (product) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {product.approvalStatus !== 'APPROVED' && (
            <button
              type="button"
              onClick={() => void handleApprove(product.id)}
              disabled={actionLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold min-h-[38px] disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Aprobar</span>
            </button>
          )}
          {product.approvalStatus !== 'REJECTED' && (
            <button
              type="button"
              onClick={() => setRejectTarget(product.id)}
              disabled={actionLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold min-h-[38px] disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rechazar</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setDeleteTarget(product)}
            disabled={actionLoading}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 rounded-xl text-xs font-semibold min-h-[38px] disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Eliminar</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Catálogo de Productos"
      subtitle="Revisa fotografías, precios y aprueba los productos de los comercios"
    >
      <div className="space-y-5">
        <div className="flex gap-2 flex-wrap">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border min-h-[40px] ${
                filter === opt.value
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          isEmpty={isEmpty}
          emptyMessage="No hay productos en esta categoría."
          loadingMessage="Cargando productos…"
        >
          <DataTable
            title="Productos registrados"
            subtitle={`${products.length} producto${products.length !== 1 ? 's' : ''}`}
            ariaLabel="Catálogo global de productos"
            columns={columns}
            data={products}
            rowKey={(p) => p.id}
          />
        </AsyncSection>
      </div>

      {/* Delete Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar producto"
        subtitle={deleteTarget?.name}
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              ¿Eliminar <strong>{deleteTarget.name}</strong>? El producto dejará de mostrarse en el catálogo de clientes de inmediato.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium min-h-[44px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50 min-h-[44px]"
              >
                {actionLoading ? 'Eliminando…' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={!!rejectTarget}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason('');
        }}
        title="Rechazar producto"
        subtitle="El comercio verá este motivo para corregir su ficha"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-700" aria-hidden="true" />
            <p>Indica claramente qué debe corregir el negocio (precio, SKU o fotografía).</p>
          </div>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Motivo del rechazo (opcional)"
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600 resize-none"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason('');
              }}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleRejectConfirm}
              disabled={actionLoading}
              className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50 min-h-[44px]"
            >
              {actionLoading ? 'Rechazando…' : 'Confirmar rechazo'}
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
};

export default Productos;
