import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  AlertCircle,
  CheckCircle2,
  Upload,
  PauseCircle,
  PlayCircle,
  Search,
  Loader2,
  Image as ImageIcon,
  Edit3,
  RotateCcw,
} from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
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
import { inventoryService } from '../../services/inventoryService';
import { ENABLE_MOCKS } from '../../services/env';
import {
  FALLBACK_IMAGE_PRESETS,
  formatCurrencyPEN,
  getProductImageUrl,
  getProductTotalStock,
} from '../../utils/formatters';
import type { ImagePreset, Product, Warehouse } from '../../types/api';

const CATEGORIES = [
  'Cerveza',
  'Vino',
  'Pisco',
  'Ron',
  'Whisky',
  'Vodka',
  'Tequila',
  'Champagne / Espumante',
  'Hielo y Complementos',
  'Otros',
];

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p1',
    sku: 'WSK-001',
    name: 'Pisco Quebranta 500ml',
    category: 'Pisco',
    businessId: 'mock',
    price: 45,
    status: 'DRAFT',
    approvalStatus: 'PENDING',
    totalStock: 12,
  },
  {
    id: 'p2',
    sku: 'WSK-002',
    name: 'Vino Tinto Reserva',
    category: 'Vino',
    businessId: 'mock',
    price: 32,
    status: 'ACTIVE',
    approvalStatus: 'APPROVED',
    totalStock: 24,
  },
];

interface ProductFormState {
  sku: string;
  barcode: string;
  name: string;
  category: string;
  subcategory: string;
  description: string;
  price: string;
  minimumStock: string;
  maximumStock: string;
  warehouseId: string;
  initialStock: string;
  imageUrl: string;
}

const EMPTY_FORM: ProductFormState = {
  sku: '',
  barcode: '',
  name: '',
  category: '',
  subcategory: '',
  description: '',
  price: '',
  minimumStock: '',
  maximumStock: '',
  warehouseId: '',
  initialStock: '',
  imageUrl: '',
};

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 min-h-[42px]';

function generateAutoCode(): string {
  const timePart = Date.now().toString(36).toUpperCase().slice(-5);
  const randPart = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `WSK-${timePart}${randPart}`;
}

const BusinessProductos: React.FC = () => {
  const fetcher = useCallback(() => productsService.getProducts(), []);
  const { data, loading, error, refetch } = useApiResource<Product[]>(fetcher);

  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [presets, setPresets] = useState<ImagePreset[]>(FALLBACK_IMAGE_PRESETS);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!showModal) return;
    let cancelled = false;

    productsService
      .getImagePresets()
      .then((list) => {
        if (!cancelled && Array.isArray(list) && list.length > 0) {
          setPresets(list);
        }
      })
      .catch(() => {
        // Keep FALLBACK_IMAGE_PRESETS cleanly
      });

    inventoryService
      .getWarehouses()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setWarehouses(list);
          if (list.length > 0) {
            setForm((prev) => (prev.warehouseId ? prev : { ...prev, warehouseId: list[0].id }));
          }
        }
      })
      .catch(() => {
        // Ignore if warehouses cannot be loaded
      });

    return () => {
      cancelled = true;
    };
  }, [showModal]);

  const products: Product[] =
    data && data.length > 0 ? data : ENABLE_MOCKS ? MOCK_PRODUCTS : [];

  const filteredProducts = products.filter((p) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const isEmpty = !loading && !error && products.length === 0;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadingImage(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) throw new Error('No se pudo leer el archivo seleccionado.');
        const uploaded = await productsService.uploadImage({
          filename: file.name,
          dataUrl,
          mimeType: file.type || undefined,
        });
        setForm((prev) => ({ ...prev, imageUrl: uploaded.url }));
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'No pudimos subir esa foto. Intenta con otra.',
        );
      } finally {
        setUploadingImage(false);
      }
    };
    reader.onerror = () => {
      setUploadError('No se pudo leer la imagen desde tu dispositivo.');
      setUploadingImage(false);
    };
    reader.readAsDataURL(file);
  };

  const handleToggleAvailability = async (product: Product) => {
    setTogglingId(product.id);
    setActionFeedback(null);
    try {
      const updated = await productsService.toggleAvailability(product.id);
      setActionFeedback({
        type: 'success',
        text: `${product.name} ahora está ${
          updated.status === 'ACTIVE' ? 'Publicado en tienda' : 'Pausado temporalmente'
        }.`,
      });
      await refetch();
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo cambiar la visibilidad del producto.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setSaveError(null);
    setSaveSuccess(null);
    setUploadError(null);
    setForm({
      ...EMPTY_FORM,
      warehouseId: warehouses.length > 0 ? warehouses[0].id : '',
    });
    setShowModal(true);
  };

  const openEditModal = (product: Product) => {
    const primaryInv = product.inventory?.[0];
    setEditingProduct(product);
    setSaveError(null);
    setSaveSuccess(null);
    setUploadError(null);
    setForm({
      sku: product.sku ?? '',
      barcode: product.barcode ?? '',
      name: product.name ?? '',
      category: product.category ?? '',
      subcategory: product.subcategory ?? '',
      description: product.description ?? '',
      price: product.price !== undefined && product.price !== null ? String(product.price) : '',
      minimumStock:
        product.minimumStock !== undefined && product.minimumStock !== null
          ? String(product.minimumStock)
          : '',
      maximumStock:
        product.maximumStock !== undefined && product.maximumStock !== null
          ? String(product.maximumStock)
          : '',
      warehouseId: primaryInv?.warehouseId ?? (warehouses[0]?.id ?? ''),
      initialStock:
        primaryInv !== undefined
          ? String(primaryInv.availableStock)
          : product.totalStock !== undefined
          ? String(product.totalStock)
          : '',
      imageUrl: getProductImageUrl(product) ?? '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);

    try {
      const priceNum = Number(form.price);
      if (!Number.isFinite(priceNum) || priceNum < 0) {
        throw new Error('Ingresa un precio válido en S/.');
      }

      const initialStockNum =
        form.initialStock !== '' ? Number(form.initialStock) : undefined;
      const minStockNum =
        form.minimumStock !== '' ? Number(form.minimumStock) : undefined;
      const maxStockNum =
        form.maximumStock !== '' ? Number(form.maximumStock) : undefined;

      if (editingProduct) {
        await productsService.updateProduct(editingProduct.id, {
          name: form.name,
          category: form.category,
          price: priceNum,
          ...(form.sku.trim() ? { sku: form.sku.trim() } : {}),
          ...(form.description.trim() ? { description: form.description } : {}),
          ...(form.barcode.trim() ? { barcode: form.barcode } : {}),
          ...(form.subcategory.trim() ? { subcategory: form.subcategory } : {}),
          images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
          ...(minStockNum !== undefined && Number.isFinite(minStockNum)
            ? { minimumStock: minStockNum }
            : {}),
          ...(maxStockNum !== undefined && Number.isFinite(maxStockNum)
            ? { maximumStock: maxStockNum }
            : {}),
          ...(form.warehouseId.trim() ? { warehouseId: form.warehouseId.trim() } : {}),
          ...(initialStockNum !== undefined && Number.isFinite(initialStockNum)
            ? { initialStock: initialStockNum }
            : {}),
        });

        setSaveSuccess(
          editingProduct.approvalStatus === 'REJECTED'
            ? 'Producto corregido y enviado nuevamente a revisión.'
            : 'Cambios guardados correctamente.',
        );
      } else {
        const finalCode = form.sku.trim() || generateAutoCode();
        await productsService.createProduct({
          sku: finalCode,
          name: form.name,
          category: form.category,
          price: priceNum,
          ...(form.description.trim() ? { description: form.description } : {}),
          ...(form.barcode.trim() ? { barcode: form.barcode } : {}),
          ...(form.subcategory.trim() ? { subcategory: form.subcategory } : {}),
          ...(form.imageUrl.trim() ? { images: [form.imageUrl.trim()] } : {}),
          ...(minStockNum !== undefined && Number.isFinite(minStockNum)
            ? { minimumStock: minStockNum }
            : {}),
          ...(maxStockNum !== undefined && Number.isFinite(maxStockNum)
            ? { maximumStock: maxStockNum }
            : {}),
          ...(form.warehouseId.trim() ? { warehouseId: form.warehouseId.trim() } : {}),
          ...(initialStockNum !== undefined && Number.isFinite(initialStockNum)
            ? { initialStock: initialStockNum }
            : {}),
        });

        setSaveSuccess(
          'Producto creado y enviado a revisión. Apenas sea aprobado se verá en la app cliente.',
        );
        setForm(EMPTY_FORM);
      }

      await refetch();
      setTimeout(() => {
        setSaveSuccess(null);
        setShowModal(false);
        setEditingProduct(null);
      }, 1000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No pudimos guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'product',
      header: 'Producto',
      render: (p) => (
        <div className="flex items-start gap-3 max-w-[240px]">
          <ProductThumbnail src={getProductImageUrl(p)} alt={p.name} sizeClass="w-11 h-11" />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 leading-snug">{p.name}</p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700">
                {p.category}
              </span>
              <span className="text-[11px] font-mono text-slate-600 tabular-nums truncate max-w-[120px]">
                {p.sku}
              </span>
            </div>
            {p.approvalStatus === 'REJECTED' && (
              <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                <span className="font-semibold">Motivo: </span>
                {p.rejectionReason || 'Necesita corrección antes de publicarse.'}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Precio',
      render: (p) => (
        <span className="font-bold text-slate-900 tabular-nums whitespace-nowrap">
          {formatCurrencyPEN(p.price)}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Cantidad',
      render: (p) => {
        const total = getProductTotalStock(p);
        const breakdown = Array.isArray(p.inventory) ? p.inventory : [];
        return (
          <div className="space-y-1 max-w-[200px]">
            <p className="text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap">
              {total} unidades
            </p>
            {breakdown.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {breakdown.map((inv) => (
                  <span
                    key={inv.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] text-slate-700 tabular-nums max-w-full"
                  >
                    <span className="truncate max-w-[115px]">
                      {inv.warehouse?.name || inv.warehouse?.code || 'Tienda'}:
                    </span>
                    <strong className="text-slate-900">{inv.availableStock}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Estado',
      render: (p) => {
        const approvalMeta = getApprovalBadgeMeta(p.approvalStatus);
        const visMeta = getProductStatusMeta(p.status, p.approvalStatus);
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge label={approvalMeta.label} tone={approvalMeta.tone} showDot />
            <StatusBadge label={visMeta.label} tone={visMeta.tone} />
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (p) => {
        const isApproved = p.approvalStatus === 'APPROVED';
        const isRejected = p.approvalStatus === 'REJECTED';
        const isActive = p.status === 'ACTIVE';
        const busy = togglingId === p.id;
        return (
          <div className="flex flex-col xl:flex-row items-end xl:items-center justify-end gap-1.5">
            {isRejected ? (
              <button
                type="button"
                onClick={() => openEditModal(p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border bg-red-50 hover:bg-red-100 text-red-800 border-red-200 min-h-[38px] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Corregir</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openEditModal(p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border bg-white hover:bg-slate-100 text-slate-800 border-slate-300 min-h-[38px] whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                <span>Editar</span>
              </button>
            )}

            {isApproved && (
              <button
                type="button"
                onClick={() => void handleToggleAvailability(p)}
                disabled={busy}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border min-h-[38px] whitespace-nowrap disabled:opacity-50 ${
                  isActive
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : isActive ? (
                  <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isActive ? 'Pausar' : 'Activar'}</span>
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <BusinessLayout
      title="Productos"
      subtitle="Administra tus bebidas, fotos, precios y cantidades por tienda"
    >
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 rounded-xl w-full sm:w-80 min-h-[44px]">
            <Search className="w-4 h-4 text-slate-500 flex-shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, código o categoría…"
              aria-label="Buscar productos"
              className="w-full bg-transparent border-none outline-none text-sm text-slate-900 placeholder:text-slate-500"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nuevo producto</span>
          </button>
        </div>

        {actionFeedback && (
          <div
            role="status"
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm ${
              actionFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {actionFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" aria-hidden="true" />
            )}
            <span>{actionFeedback.text}</span>
          </div>
        )}

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          isEmpty={isEmpty}
          emptyMessage="Aún no tienes productos. Agrega tu primer producto con foto y cantidad."
          loadingMessage="Cargando productos…"
        >
          {/* Mobile card view (< 768px): zero horizontal scroll, all prices & actions immediately visible */}
          <div className="md:hidden space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-slate-900">Catálogo de tienda</h2>
              <span className="text-xs text-slate-600 tabular-nums">
                {filteredProducts.length} producto{filteredProducts.length !== 1 ? 's' : ''}
              </span>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                Ningún producto coincide con tu búsqueda.
              </div>
            ) : (
              filteredProducts.map((p) => {
                const approvalMeta = getApprovalBadgeMeta(p.approvalStatus);
                const visMeta = getProductStatusMeta(p.status, p.approvalStatus);
                const isApproved = p.approvalStatus === 'APPROVED';
                const isRejected = p.approvalStatus === 'REJECTED';
                const isActive = p.status === 'ACTIVE';
                const busy = togglingId === p.id;
                const total = getProductTotalStock(p);
                const breakdown = Array.isArray(p.inventory) ? p.inventory : [];

                return (
                  <article
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <ProductThumbnail src={getProductImageUrl(p)} alt={p.name} />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                            {p.name}
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {p.category} · <span className="font-mono">{p.sku}</span>
                          </p>
                        </div>
                      </div>
                      <p className="text-base font-bold text-slate-900 tabular-nums whitespace-nowrap flex-shrink-0">
                        {formatCurrencyPEN(p.price)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="text-xs text-slate-700 tabular-nums">
                        <span className="font-bold text-slate-900">{total} unidades</span>
                        {breakdown.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {breakdown.map((inv) => (
                              <span
                                key={inv.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] text-slate-700"
                              >
                                {inv.warehouse?.name || 'Tienda'}:{' '}
                                <strong className="text-slate-900">{inv.availableStock}</strong>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge label={approvalMeta.label} tone={approvalMeta.tone} showDot />
                        <StatusBadge label={visMeta.label} tone={visMeta.tone} />
                      </div>
                    </div>

                    {isRejected && (
                      <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                        <span className="font-semibold">Motivo: </span>
                        {p.rejectionReason || 'Necesita corrección antes de publicarse.'}
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border min-h-[42px] ${
                          isRejected
                            ? 'bg-red-50 hover:bg-red-100 text-red-800 border-red-200'
                            : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                        }`}
                      >
                        {isRejected ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Corregir y reenviar</span>
                          </>
                        ) : (
                          <>
                            <Edit3 className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                            <span>Editar</span>
                          </>
                        )}
                      </button>

                      {isApproved && (
                        <button
                          type="button"
                          onClick={() => void handleToggleAvailability(p)}
                          disabled={busy}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border min-h-[42px] disabled:opacity-50 ${
                            isActive
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : isActive ? (
                            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{isActive ? 'Pausar' : 'Activar'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Desktop & tablet table (>= 768px) */}
          <div className="hidden md:block">
            <DataTable
              title="Catálogo de tienda"
              subtitle={`${filteredProducts.length} producto${filteredProducts.length !== 1 ? 's' : ''}`}
              ariaLabel="Catálogo de productos"
              columns={columns}
              data={filteredProducts}
              rowKey={(p) => p.id}
              emptyMessage="Ningún producto coincide con tu búsqueda."
            />
          </div>
        </AsyncSection>
      </div>

      {/* Unified Create & Edit Product Modal */}
      <Modal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingProduct(null);
        }}
        title={
          editingProduct
            ? editingProduct.approvalStatus === 'REJECTED'
              ? 'Corregir y reenviar producto'
              : 'Editar producto'
            : 'Nuevo producto'
        }
        subtitle={
          editingProduct
            ? 'Actualiza la foto, precio, descripción o cantidad en tienda'
            : 'Agrega foto, precio en soles y cantidad inicial en tu tienda'
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {editingProduct?.approvalStatus === 'REJECTED' && editingProduct.rejectionReason && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">Motivo de observación anterior:</p>
                <p>{editingProduct.rejectionReason}</p>
              </div>
            </div>
          )}

          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" aria-hidden="true" />
              <p>{saveError}</p>
            </div>
          )}

          {saveSuccess && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm"
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600" aria-hidden="true" />
              <p>{saveSuccess}</p>
            </div>
          )}

          {/* Photo upload & ready gallery */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-700">Foto del producto</p>
                <p className="text-xs text-slate-600">
                  Sube una foto desde tu celular o PC, o elige una de nuestras fotos listas.
                </p>
              </div>
              <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-100 cursor-pointer min-h-[40px]">
                {uploadingImage ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
                    <span>Subiendo…</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-blue-600" aria-hidden="true" />
                    <span>Subir foto</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {uploadError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {uploadError}
              </p>
            )}

            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                {form.imageUrl ? (
                  <img
                    src={form.imageUrl}
                    alt="Vista previa del producto"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-slate-400" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-medium text-slate-700">
                  {form.imageUrl ? 'Foto seleccionada' : 'Sin foto seleccionada todavía'}
                </p>
                <p className="text-xs text-slate-600">
                  {form.imageUrl
                    ? 'Así verán tus clientes este producto en la app.'
                    : 'Elige una foto abajo o sube una propia.'}
                </p>
                {form.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                    className="text-xs font-semibold text-red-700 hover:text-red-800"
                  >
                    Quitar foto
                  </button>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 mb-2">
                Fotos listas para usar:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((preset) => {
                  const selected = form.imageUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, imageUrl: preset.url }))}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium min-h-[34px] ${
                        selected
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt=""
                        className="w-4 h-4 rounded object-contain bg-white"
                      />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="prod-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre del producto *
            </label>
            <input
              id="prod-name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Ej. Cerveza Pilsen Callao 630ml"
              required
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prod-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Categoría *
              </label>
              <select
                id="prod-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                className={INPUT_CLASS}
              >
                <option value="">Seleccionar…</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prod-subcat" className="block text-xs font-semibold text-slate-700 mb-1">
                Presentación / Formato (opcional)
              </label>
              <input
                id="prod-subcat"
                name="subcategory"
                value={form.subcategory}
                onChange={handleChange}
                placeholder="Ej. Botella 630ml"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prod-sku" className="block text-xs font-semibold text-slate-700 mb-1">
                Código interno (opcional)
              </label>
              <input
                id="prod-sku"
                name="sku"
                value={form.sku}
                onChange={handleChange}
                placeholder="Si lo dejas vacío se crea solo"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="prod-barcode" className="block text-xs font-semibold text-slate-700 mb-1">
                Código de barras (opcional)
              </label>
              <input
                id="prod-barcode"
                name="barcode"
                value={form.barcode}
                onChange={handleChange}
                placeholder="Opcional"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Descripción (opcional)
            </label>
            <textarea
              id="prod-desc"
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={2}
              placeholder="Ej. Bien helada, ideal para compartir…"
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="prod-price" className="block text-xs font-semibold text-slate-700 mb-1">
                Precio (S/) *
              </label>
              <input
                id="prod-price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="0.00"
                required
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="prod-min" className="block text-xs font-semibold text-slate-700 mb-1">
                Aviso stock bajo
              </label>
              <input
                id="prod-min"
                name="minimumStock"
                type="number"
                min="0"
                value={form.minimumStock}
                onChange={handleChange}
                placeholder="10"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="prod-max" className="block text-xs font-semibold text-slate-700 mb-1">
                Stock máximo
              </label>
              <input
                id="prod-max"
                name="maximumStock"
                type="number"
                min="0"
                value={form.maximumStock}
                onChange={handleChange}
                placeholder="200"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          {/* Store / Warehouse + Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-xl bg-blue-50/60 border border-blue-200">
            <div>
              <label htmlFor="prod-wh" className="block text-xs font-semibold text-slate-700 mb-1">
                Tienda / Sucursal
              </label>
              <select
                id="prod-wh"
                name="warehouseId"
                value={form.warehouseId}
                onChange={handleChange}
                className={INPUT_CLASS}
              >
                <option value="">Tienda principal por defecto</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.code ? `(${w.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prod-init-stock" className="block text-xs font-semibold text-slate-700 mb-1">
                {editingProduct ? 'Cantidad disponible' : 'Cantidad inicial (unidades)'}
              </label>
              <input
                id="prod-init-stock"
                name="initialStock"
                type="number"
                min="0"
                value={form.initialStock}
                onChange={handleChange}
                placeholder="Ej. 24"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setEditingProduct(null);
              }}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-medium text-sm min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50 min-h-[44px]"
            >
              {saving
                ? 'Guardando…'
                : editingProduct
                ? editingProduct.approvalStatus === 'REJECTED'
                  ? 'Corregir y reenviar'
                  : 'Guardar cambios'
                : 'Guardar producto'}
            </button>
          </div>
        </form>
      </Modal>
    </BusinessLayout>
  );
};

export default BusinessProductos;
