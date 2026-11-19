import React, { useCallback, useMemo, useState } from 'react';
import {
  Warehouse as WarehouseIcon,
  Search,
  Filter,
  Plus,
  ArrowLeftRight,
  SlidersHorizontal,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { Modal } from '../../components/ui/Modal';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';
import { RealtimeAlertBanner } from '../../components/ui/RealtimeAlertBanner';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { BadgeTone } from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { useRealtimeEvents } from '../../hooks/useRealtimeEvents';
import { inventoryService } from '../../services/inventoryService';
import { productsService } from '../../services/productsService';
import { ENABLE_MOCKS } from '../../services/env';
import { getProductImageUrl } from '../../utils/formatters';
import type { InventoryItem, Product, Warehouse } from '../../types/api';

const MOCK_INVENTORY: InventoryItem[] = [
  {
    id: 'i1',
    productId: 'p1',
    warehouseId: 'w1',
    availableStock: 145,
    reservedStock: 5,
    minimumStock: 20,
    product: {
      id: 'p1',
      sku: 'WSK-001',
      name: 'Pisco Quebranta 500ml',
      category: 'Pisco',
      businessId: 'mock',
      price: 45,
      status: 'ACTIVE',
    },
    warehouse: { id: 'w1', name: 'Tienda principal', code: 'ALM-001' },
  },
];

function stockStatus(item: InventoryItem): { label: string; tone: BadgeTone } {
  if (item.availableStock <= 0) return { label: 'Agotado', tone: 'red' };
  if (item.minimumStock && item.availableStock <= item.minimumStock) {
    return { label: 'Stock bajo', tone: 'amber' };
  }
  return { label: 'Disponible', tone: 'emerald' };
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 min-h-[42px]';

const BusinessInventario: React.FC = () => {
  const fetcher = useCallback(async () => {
    const [invRes, whRes, prodRes] = await Promise.allSettled([
      inventoryService.getMyInventory(),
      inventoryService.getWarehouses(),
      productsService.getProducts({ pageSize: 100 }),
    ]);

    if (invRes.status === 'rejected' && whRes.status === 'rejected') {
      throw invRes.reason instanceof Error
        ? invRes.reason
        : new Error('No se pudo cargar el inventario');
    }

    return {
      inventory: invRes.status === 'fulfilled' ? invRes.value : [],
      warehouses: whRes.status === 'fulfilled' ? whRes.value : [],
      products: prodRes.status === 'fulfilled' ? prodRes.value : [],
    };
  }, []);

  const { data, loading, error, refetch } = useApiResource(fetcher);

  const { connected, lastEvent, dismissLastEvent } = useRealtimeEvents({
    onStockEvent: () => {
      void refetch();
    },
    onOrderEvent: () => {
      void refetch();
    },
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Modal 1: Create Store / Branch
  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [warehouseForm, setWarehouseForm] = useState({
    name: '',
    code: '',
    address: '',
    region: 'Lima',
  });
  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [warehouseError, setWarehouseError] = useState<string | null>(null);

  // Modal 2: Adjust Stock
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    productId: '',
    warehouseId: '',
    availableStock: '',
    minimumStock: '',
  });
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Modal 3: Move Stock Between Stores
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState({
    fromWarehouseId: '',
    toWarehouseId: '',
    productId: '',
    quantity: '1',
    reason: '',
  });
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);

  const inventory: InventoryItem[] = useMemo(() => {
    const raw = data?.inventory ?? [];
    if (raw.length > 0) return raw;
    return ENABLE_MOCKS ? MOCK_INVENTORY : [];
  }, [data]);

  const warehouses: Warehouse[] = useMemo(() => {
    const list = data?.warehouses ?? [];
    if (list.length > 0) return list;
    const map = new Map<string, Warehouse>();
    for (const item of inventory) {
      if (item.warehouse && !map.has(item.warehouseId)) {
        map.set(item.warehouseId, item.warehouse);
      }
    }
    return Array.from(map.values());
  }, [data, inventory]);

  const products: Product[] = useMemo(() => data?.products ?? [], [data]);

  const productImagesById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      const url = getProductImageUrl(p);
      if (url) map.set(p.id, url);
    }
    return map;
  }, [products]);

  const countByWarehouse = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of inventory) {
      counts.set(item.warehouseId, (counts.get(item.warehouseId) ?? 0) + 1);
    }
    return counts;
  }, [inventory]);

  const filtered = useMemo(() => {
    return inventory.filter((item) => {
      if (selectedWarehouseId !== 'ALL' && item.warehouseId !== selectedWarehouseId) {
        return false;
      }
      const name = item.product?.name ?? '';
      const sku = item.product?.sku ?? '';
      const matchesSearch =
        name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sku.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;
      if (statusFilter === 'Todos') return true;
      return stockStatus(item).label === statusFilter;
    });
  }, [inventory, selectedWarehouseId, searchTerm, statusFilter]);

  const totalUnits = useMemo(
    () => filtered.reduce((acc, item) => acc + (Number(item.availableStock) || 0), 0),
    [filtered],
  );

  const sourceAvailableForTransfer = useMemo(() => {
    if (!transferForm.fromWarehouseId || !transferForm.productId) return null;
    const found = inventory.find(
      (i) =>
        i.warehouseId === transferForm.fromWarehouseId &&
        i.productId === transferForm.productId,
    );
    return found ? found.availableStock : 0;
  }, [inventory, transferForm.fromWarehouseId, transferForm.productId]);

  const openAssignModal = (prefill?: InventoryItem) => {
    setAssignError(null);
    setAssignForm({
      productId: prefill?.productId ?? products[0]?.id ?? '',
      warehouseId:
        prefill?.warehouseId ??
        (selectedWarehouseId !== 'ALL' ? selectedWarehouseId : warehouses[0]?.id ?? ''),
      availableStock: prefill ? String(prefill.availableStock) : '0',
      minimumStock:
        prefill?.minimumStock !== undefined && prefill?.minimumStock !== null
          ? String(prefill.minimumStock)
          : '10',
    });
    setShowAssignModal(true);
  };

  const openTransferModal = () => {
    setTransferError(null);
    const firstWh = warehouses[0]?.id ?? '';
    const secondWh = warehouses[1]?.id ?? '';
    setTransferForm({
      fromWarehouseId: firstWh,
      toWarehouseId: secondWh,
      productId:
        inventory.find((i) => i.warehouseId === firstWh)?.productId ?? products[0]?.id ?? '',
      quantity: '1',
      reason: '',
    });
    setShowTransferModal(true);
  };

  const handleCreateWarehouse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setWarehouseError(null);
    setWarehouseLoading(true);
    try {
      const code =
        warehouseForm.code.trim() ||
        `SUC-${Date.now().toString(36).toUpperCase().slice(-4)}`;
      await inventoryService.createWarehouse({
        name: warehouseForm.name,
        code,
        address: warehouseForm.address || undefined,
        region: warehouseForm.region || undefined,
      });
      setShowWarehouseModal(false);
      setWarehouseForm({ name: '', code: '', address: '', region: 'Lima' });
      setFeedback({ type: 'success', text: 'Tienda / sucursal creada correctamente.' });
      await refetch();
    } catch (err) {
      setWarehouseError(err instanceof Error ? err.message : 'No pudimos crear la sucursal.');
    } finally {
      setWarehouseLoading(false);
    }
  };

  const handleAssignStock = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAssignError(null);
    setAssignLoading(true);
    try {
      if (!assignForm.productId || !assignForm.warehouseId) {
        throw new Error('Elige un producto y una tienda.');
      }
      await inventoryService.upsertInventoryItem({
        productId: assignForm.productId,
        warehouseId: assignForm.warehouseId,
        availableStock: Number(assignForm.availableStock),
        ...(assignForm.minimumStock !== ''
          ? { minimumStock: Number(assignForm.minimumStock) }
          : {}),
      });
      setShowAssignModal(false);
      setFeedback({ type: 'success', text: 'Cantidad actualizada correctamente en la tienda.' });
      await refetch();
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : 'No pudimos guardar el stock.');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleTransferStock = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTransferError(null);

    if (!transferForm.fromWarehouseId || !transferForm.toWarehouseId) {
      setTransferError('Elige la tienda de origen y la de destino.');
      return;
    }
    if (transferForm.fromWarehouseId === transferForm.toWarehouseId) {
      setTransferError('La tienda de origen y la de destino deben ser diferentes.');
      return;
    }
    if (!transferForm.productId) {
      setTransferError('Elige qué producto deseas mover.');
      return;
    }
    const qty = Math.trunc(Number(transferForm.quantity));
    if (!Number.isFinite(qty) || qty < 1) {
      setTransferError('La cantidad debe ser al menos 1 unidad.');
      return;
    }

    setTransferLoading(true);
    try {
      await inventoryService.transferStock({
        fromWarehouseId: transferForm.fromWarehouseId,
        toWarehouseId: transferForm.toWarehouseId,
        productId: transferForm.productId,
        quantity: qty,
        ...(transferForm.reason.trim() ? { reason: transferForm.reason.trim() } : {}),
      });
      setShowTransferModal(false);
      setFeedback({
        type: 'success',
        text: `Se movieron ${qty} unidad(es) entre tus tiendas correctamente.`,
      });
      await refetch();
    } catch (err) {
      setTransferError(
        err instanceof Error ? err.message : 'No se pudo mover el stock entre tiendas.',
      );
    } finally {
      setTransferLoading(false);
    }
  };

  const columns: DataTableColumn<InventoryItem>[] = [
    {
      key: 'product',
      header: 'Producto',
      render: (item) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <ProductThumbnail
            src={getProductImageUrl(item.product) ?? productImagesById.get(item.productId) ?? null}
            alt={item.product?.name ?? 'Producto'}
            sizeClass="w-10 h-10"
          />
          <div>
            <p className="font-semibold text-slate-900">{item.product?.name ?? '—'}</p>
            <p className="text-xs font-mono text-slate-600 tabular-nums">
              {item.product?.sku ?? '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'warehouse',
      header: 'Tienda / Sucursal',
      render: (item) => (
        <div>
          <p className="font-medium text-slate-800">{item.warehouse?.name ?? '—'}</p>
          {item.warehouse?.code && (
            <p className="text-xs text-slate-600">{item.warehouse.code}</p>
          )}
        </div>
      ),
    },
    {
      key: 'available',
      header: 'Disponible',
      render: (item) => (
        <span className="font-bold text-slate-900 tabular-nums">
          {item.availableStock} unidades
        </span>
      ),
    },
    {
      key: 'reserved',
      header: 'En pedidos',
      render: (item) => (
        <span className="text-slate-600 tabular-nums">{item.reservedStock ?? 0}</span>
      ),
    },
    {
      key: 'minimum',
      header: 'Stock mínimo',
      render: (item) => (
        <span className="text-slate-600 tabular-nums">{item.minimumStock ?? '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (item) => {
        const s = stockStatus(item);
        return <StatusBadge label={s.label} tone={s.tone} showDot />;
      },
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (item) => (
        <button
          type="button"
          onClick={() => openAssignModal(item)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold min-h-[38px]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ajustar</span>
        </button>
      ),
    },
  ];

  const isEmpty = !loading && !error && inventory.length === 0;

  return (
    <BusinessLayout
      title="Inventario"
      subtitle="Controla las cantidades por tienda y mueve productos entre sucursales"
    >
      <div className="space-y-5">
        <RealtimeAlertBanner
          event={lastEvent}
          connected={connected}
          onRefresh={() => void refetch()}
          onDismiss={dismissLastEvent}
        />

        {feedback && (
          <div
            role="status"
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Action Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 rounded-xl min-h-[44px] w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-500 flex-shrink-0" aria-hidden="true" />
              <input
                type="text"
                placeholder="Buscar por producto o código…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Buscar en inventario"
                className="w-full bg-transparent border-none outline-none text-sm text-slate-900 placeholder:text-slate-500"
              />
            </div>

            <div className="relative">
              <Filter
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por estado de stock"
                className="pl-9 pr-8 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 min-h-[44px]"
              >
                <option value="Todos">Todos los estados</option>
                <option value="Disponible">Disponible</option>
                <option value="Stock bajo">Stock bajo</option>
                <option value="Agotado">Agotado</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openAssignModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold rounded-xl min-h-[44px]"
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-600" aria-hidden="true" />
              <span>Ajustar cantidad</span>
            </button>

            <button
              type="button"
              onClick={openTransferModal}
              disabled={warehouses.length < 2}
              title={
                warehouses.length < 2
                  ? 'Necesitas al menos 2 tiendas para mover productos'
                  : undefined
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold rounded-xl min-h-[44px] disabled:opacity-50"
            >
              <ArrowLeftRight className="w-4 h-4 text-blue-600" aria-hidden="true" />
              <span>Mover entre tiendas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWarehouseError(null);
                setShowWarehouseModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl min-h-[44px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nueva tienda / sucursal</span>
            </button>
          </div>
        </div>

        {/* Store Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filtro por tienda"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedWarehouseId === 'ALL'}
            onClick={() => setSelectedWarehouseId('ALL')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border min-h-[40px] ${
              selectedWarehouseId === 'ALL'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>Todas las tiendas</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                selectedWarehouseId === 'ALL'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {inventory.length}
            </span>
          </button>

          {warehouses.map((w) => {
            const count = countByWarehouse.get(w.id) ?? w._count?.items ?? w.itemCount ?? 0;
            const active = selectedWarehouseId === w.id;
            return (
              <button
                key={w.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedWarehouseId(w.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border min-h-[40px] ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <WarehouseIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{w.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                    active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Productos en vista', value: filtered.length, color: 'text-slate-900' },
            { label: 'Total de unidades', value: totalUnits, color: 'text-blue-700' },
            {
              label: 'Stock bajo',
              value: filtered.filter((i) => stockStatus(i).label === 'Stock bajo').length,
              color: 'text-amber-700',
            },
            {
              label: 'Agotados',
              value: filtered.filter((i) => stockStatus(i).label === 'Agotado').length,
              color: 'text-red-700',
            },
          ].map((card, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm"
            >
              <p className="text-xs font-medium text-slate-600 mb-1">{card.label}</p>
              <p className={`text-2xl font-bold tabular-nums ${card.color}`}>{card.value}</p>
            </div>
          ))}
        </div>

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          isEmpty={isEmpty}
          emptyMessage="Todavía no hay existencias registradas. Crea una tienda y agrega tus productos."
          loadingMessage="Cargando inventario…"
        >
          <DataTable
            title="Existencias por tienda"
            subtitle={`${filtered.length} registro${filtered.length !== 1 ? 's' : ''}`}
            ariaLabel="Tabla de existencias por tienda"
            columns={columns}
            data={filtered}
            rowKey={(item) => item.id}
            emptyMessage="No hay productos en esta tienda con los filtros elegidos."
          />
        </AsyncSection>
      </div>

      {/* Modal 1: Create Store */}
      <Modal
        open={showWarehouseModal}
        onClose={() => setShowWarehouseModal(false)}
        title="Nueva tienda / sucursal"
        subtitle="Registra un nuevo punto de venta o depósito de tu negocio"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateWarehouse} className="space-y-4">
          {warehouseError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" aria-hidden="true" />
              <p>{warehouseError}</p>
            </div>
          )}

          <div>
            <label htmlFor="wh-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre de la tienda o sucursal *
            </label>
            <input
              id="wh-name"
              value={warehouseForm.name}
              onChange={(e) => setWarehouseForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Ej. Sucursal Miraflores"
              required
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="wh-code" className="block text-xs font-semibold text-slate-700 mb-1">
              Código corto (opcional)
            </label>
            <input
              id="wh-code"
              value={warehouseForm.code}
              onChange={(e) => setWarehouseForm((p) => ({ ...p, code: e.target.value }))}
              placeholder="Ej. SUC-02 (se crea solo si lo dejas vacío)"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="wh-address" className="block text-xs font-semibold text-slate-700 mb-1">
              Dirección
            </label>
            <input
              id="wh-address"
              value={warehouseForm.address}
              onChange={(e) => setWarehouseForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="Ej. Av. Larco 420, Miraflores"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="wh-region" className="block text-xs font-semibold text-slate-700 mb-1">
              Ciudad / Distrito
            </label>
            <input
              id="wh-region"
              value={warehouseForm.region}
              onChange={(e) => setWarehouseForm((p) => ({ ...p, region: e.target.value }))}
              placeholder="Lima"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowWarehouseModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={warehouseLoading}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50 min-h-[44px]"
            >
              {warehouseLoading ? 'Creando…' : 'Crear tienda'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Adjust Stock */}
      <Modal
        open={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title="Ajustar cantidad en tienda"
        subtitle="Elige un producto, selecciona la tienda y actualiza las unidades"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAssignStock} className="space-y-4">
          {assignError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" aria-hidden="true" />
              <p>{assignError}</p>
            </div>
          )}

          <div>
            <label htmlFor="assign-product" className="block text-xs font-semibold text-slate-700 mb-1">
              Producto *
            </label>
            <select
              id="assign-product"
              value={assignForm.productId}
              onChange={(e) => setAssignForm((p) => ({ ...p, productId: e.target.value }))}
              required
              className={INPUT_CLASS}
            >
              <option value="">Elegir producto…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-wh" className="block text-xs font-semibold text-slate-700 mb-1">
              Tienda / Sucursal *
            </label>
            <select
              id="assign-wh"
              value={assignForm.warehouseId}
              onChange={(e) => setAssignForm((p) => ({ ...p, warehouseId: e.target.value }))}
              required
              className={INPUT_CLASS}
            >
              <option value="">Elegir tienda…</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="assign-stock" className="block text-xs font-semibold text-slate-700 mb-1">
                Cantidad disponible *
              </label>
              <input
                id="assign-stock"
                type="number"
                min="0"
                required
                value={assignForm.availableStock}
                onChange={(e) => setAssignForm((p) => ({ ...p, availableStock: e.target.value }))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="assign-min" className="block text-xs font-semibold text-slate-700 mb-1">
                Aviso stock bajo
              </label>
              <input
                id="assign-min"
                type="number"
                min="0"
                value={assignForm.minimumStock}
                onChange={(e) => setAssignForm((p) => ({ ...p, minimumStock: e.target.value }))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAssignModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={assignLoading}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50 min-h-[44px]"
            >
              {assignLoading ? 'Guardando…' : 'Guardar cantidad'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Move Stock Between Stores */}
      <Modal
        open={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title="Mover entre tiendas"
        subtitle="Pasa mercadería de una tienda a otra quedando registrado"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleTransferStock} className="space-y-4">
          {transferError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" aria-hidden="true" />
              <p>{transferError}</p>
            </div>
          )}

          <div>
            <label htmlFor="tr-from" className="block text-xs font-semibold text-slate-700 mb-1">
              Tienda de origen *
            </label>
            <select
              id="tr-from"
              value={transferForm.fromWarehouseId}
              onChange={(e) =>
                setTransferForm((p) => ({ ...p, fromWarehouseId: e.target.value }))
              }
              required
              className={INPUT_CLASS}
            >
              <option value="">Elegir tienda de origen…</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tr-to" className="block text-xs font-semibold text-slate-700 mb-1">
              Tienda de destino *
            </label>
            <select
              id="tr-to"
              value={transferForm.toWarehouseId}
              onChange={(e) =>
                setTransferForm((p) => ({ ...p, toWarehouseId: e.target.value }))
              }
              required
              className={INPUT_CLASS}
            >
              <option value="">Elegir tienda de destino…</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tr-product" className="block text-xs font-semibold text-slate-700 mb-1">
              Producto a mover *
            </label>
            <select
              id="tr-product"
              value={transferForm.productId}
              onChange={(e) => setTransferForm((p) => ({ ...p, productId: e.target.value }))}
              required
              className={INPUT_CLASS}
            >
              <option value="">Elegir producto…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {sourceAvailableForTransfer !== null && (
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                Disponible en origen: <strong>{sourceAvailableForTransfer} unidades</strong>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="tr-qty" className="block text-xs font-semibold text-slate-700 mb-1">
              Cantidad *
            </label>
            <input
              id="tr-qty"
              type="number"
              min="1"
              required
              value={transferForm.quantity}
              onChange={(e) => setTransferForm((p) => ({ ...p, quantity: e.target.value }))}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="tr-reason" className="block text-xs font-semibold text-slate-700 mb-1">
              Motivo o nota (opcional)
            </label>
            <input
              id="tr-reason"
              value={transferForm.reason}
              onChange={(e) => setTransferForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Ej. Reposición fin de semana sucursal Lince"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowTransferModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={transferLoading}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50 min-h-[44px]"
            >
              {transferLoading ? 'Moviendo…' : 'Confirmar movimiento'}
            </button>
          </div>
        </form>
      </Modal>
    </BusinessLayout>
  );
};

export default BusinessInventario;
