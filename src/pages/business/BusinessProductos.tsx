import React, { useCallback, useMemo, useState } from 'react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { useApiResource } from '../../hooks/useApiResource';
import { productsService } from '../../services/productsService';
import { AlertCircle, Archive, ImageIcon, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { CreateProductDto, Product } from '../../types/api';

const CATEGORIES = [
  'Cerveza', 'Vino', 'Pisco', 'Ron', 'Whisky', 'Vodka', 'Tequila', 'Gin',
  'Champagne / Espumante', 'Licores', 'Snacks', 'Hielo y mixers', 'Otros',
];

/** Estado del formulario: todo como texto para no pelear con inputs vacíos. */
interface ProductForm {
  sku: string;
  name: string;
  category: string;
  price: string;
  brand: string;
  description: string;
  volumeMl: string;
  alcoholPercentage: string;
  imageUrl: string;
  barcode: string;
}

const EMPTY_FORM: ProductForm = {
  sku: '', name: '', category: '', price: '', brand: '', description: '',
  volumeMl: '', alcoholPercentage: '', imageUrl: '', barcode: '',
};

function firstImage(p: Product): string {
  return p.images?.[0] ?? '';
}

function toForm(p: Product): ProductForm {
  return {
    sku: p.sku,
    name: p.name,
    category: p.category,
    price: String(Number(p.price)),
    brand: p.brand ?? '',
    description: p.description ?? '',
    volumeMl: p.volumeMl ? String(p.volumeMl) : '',
    alcoholPercentage: p.alcoholPercentage ? String(Number(p.alcoholPercentage)) : '',
    imageUrl: firstImage(p),
    barcode: p.barcode ?? '',
  };
}

/** Solo los campos del DTO del backend, sin vacíos (forbidNonWhitelisted). */
function toPayload(f: ProductForm): CreateProductDto {
  const opt = (v: string) => (v.trim() ? v.trim() : undefined);
  const num = (v: string) => (v.trim() ? Number(v) : undefined);
  return {
    sku: f.sku.trim(),
    name: f.name.trim(),
    category: f.category,
    price: Number(f.price),
    brand: opt(f.brand),
    description: opt(f.description),
    barcode: opt(f.barcode),
    volumeMl: num(f.volumeMl),
    alcoholPercentage: num(f.alcoholPercentage),
    images: f.imageUrl.trim() ? [f.imageUrl.trim()] : undefined,
  };
}

/** Solo lo que cambió: cada campo visible editado devuelve el producto a revisión. */
function changedFields(original: Product, form: ProductForm): Partial<CreateProductDto> {
  const before = toPayload(toForm(original));
  const after = toPayload(form);
  const diff: Partial<CreateProductDto> = {};
  for (const key of Object.keys(after) as (keyof CreateProductDto)[]) {
    if (JSON.stringify(after[key]) !== JSON.stringify(before[key])) {
      (diff as Record<string, unknown>)[key] = after[key];
    }
  }
  return diff;
}

function approvalBadge(p: Product): { label: string; cls: string } {
  if (p.status === 'ARCHIVED') return { label: 'Archivado', cls: 'bg-white/[0.06] text-white/50 border-white/10' };
  switch (p.approvalStatus) {
    case 'APPROVED':
      return { label: 'Publicado', cls: 'bg-green-500/15 text-green-400 border-green-500/25' };
    case 'REJECTED':
      return { label: 'Rechazado', cls: 'bg-red-500/15 text-red-400 border-red-500/25' };
    default:
      return { label: 'En revisión', cls: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/25' };
  }
}

const inputClass =
  'w-full px-3 py-2.5 rounded-xl bg-white/[0.06] border border-white/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50';

const BusinessProductos: React.FC = () => {
  const fetcher = useCallback(() => productsService.getProducts(), []);
  const { data, loading, error, refetch } = useApiResource<Product[]>(fetcher);

  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  const products = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data ?? [];
    return q ? list.filter((p) => `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q)) : list;
  }, [data, query]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setSaveError(null);
    setEditing('new');
  };

  const openEdit = (p: Product) => {
    setForm(toForm(p));
    setSaveError(null);
    setEditing(p);
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    try {
      if (editing === 'new') {
        await productsService.createProduct(toPayload(form));
        setNotice('Producto enviado a revisión. Lo verás publicado cuando el administrador lo apruebe.');
      } else if (editing) {
        const changes = changedFields(editing, form);
        if (Object.keys(changes).length === 0) {
          setEditing(null);
          return;
        }
        const updated = await productsService.updateProduct(editing.id, changes);
        setNotice(
          updated.approvalStatus === 'PENDING'
            ? 'Cambios guardados. El producto volvió a revisión porque modificaste datos visibles (nombre, precio, foto…).'
            : 'Cambios guardados.',
        );
      }
      setEditing(null);
      await refetch({ silent: true });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Error al guardar el producto');
    } finally {
      setSaving(false);
    }
  };

  const archive = async (p: Product) => {
    try {
      await productsService.archiveProduct(p.id);
      setNotice(`"${p.name}" archivado: ya no se muestra a los clientes.`);
      await refetch({ silent: true });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'No se pudo archivar');
    }
  };

  const remove = async () => {
    if (!confirmDelete) return;
    try {
      await productsService.deleteProduct(confirmDelete.id);
      setNotice(`"${confirmDelete.name}" eliminado.`);
      setConfirmDelete(null);
      await refetch({ silent: true });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'No se pudo eliminar');
      setConfirmDelete(null);
    }
  };

  return (
    <BusinessLayout title="Productos" subtitle="Tu catálogo en la app WAS-K">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative sm:w-80">
            <Search className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre, SKU o categoría"
              className={`${inputClass} pl-9`}
            />
          </div>
          <button
            onClick={openCreate}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-500/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            Nuevo producto
          </button>
        </div>

        {notice && (
          <div className="flex items-start justify-between gap-3 p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">
            {notice}
            <button onClick={() => setNotice(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          isEmpty={!loading && !error && products.length === 0}
          emptyMessage={query ? 'Ningún producto coincide con la búsqueda.' : 'Aún no tienes productos. Agrega el primero: el admin lo revisa y queda visible en la app.'}
          loadingMessage="Cargando productos…"
        >
          <div className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                    {['Producto', 'Categoría', 'Precio', 'Estado', 'Acciones'].map((col) => (
                      <th key={col} className="px-5 py-3.5 text-left text-[11px] font-semibold text-white/40 uppercase tracking-wider">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const badge = approvalBadge(p);
                    const img = firstImage(p);
                    return (
                      <tr key={p.id} className="hover:bg-white/[0.03] transition-all border-b border-white/[0.05] last:border-b-0">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-lg bg-white/[0.06] overflow-hidden flex items-center justify-center flex-shrink-0">
                              {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="w-4 h-4 text-white/25" />}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-white/85">{p.name}</p>
                              <p className="text-xs font-mono text-white/35">{p.sku}</p>
                              {p.approvalStatus === 'REJECTED' && p.rejectionReason && (
                                <p className="text-xs text-red-400/80 mt-0.5">Motivo: {p.rejectionReason}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-white/50">{p.category}</td>
                        <td className="px-5 py-4 text-sm font-semibold text-white/85">
                          S/ {Number(p.price).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex gap-1">
                            <button title="Editar" onClick={() => openEdit(p)} className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-all">
                              <Pencil className="w-4 h-4" />
                            </button>
                            {p.status !== 'ARCHIVED' && (
                              <button title="Archivar (ocultar)" onClick={() => archive(p)} className="p-2 rounded-lg text-white/50 hover:text-amber-300 hover:bg-amber-500/10 transition-all">
                                <Archive className="w-4 h-4" />
                              </button>
                            )}
                            <button title="Eliminar" onClick={() => setConfirmDelete(p)} className="p-2 rounded-lg text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-all">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </AsyncSection>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-white/20 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h3 className="text-base font-semibold text-white">{editing === 'new' ? 'Nuevo producto' : 'Editar producto'}</h3>
              <button onClick={() => setEditing(null)} className="text-white/40 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={onSubmit} className="p-6 space-y-4">
              {saveError && (
                <div className="flex items-start gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <p className="text-xs">{saveError}</p>
                </div>
              )}
              {editing !== 'new' && editing.approvalStatus === 'APPROVED' && (
                <p className="text-xs text-amber-300/80 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                  Si cambias nombre, precio, foto u otros datos visibles, el producto vuelve a revisión y se oculta hasta que el admin lo apruebe.
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1">SKU / código interno *</label>
                  <input name="sku" value={form.sku} onChange={onChange} required className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1">Marca</label>
                  <input name="brand" value={form.brand} onChange={onChange} placeholder="Cusqueña" className={inputClass} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1">Nombre del producto *</label>
                <input name="name" value={form.name} onChange={onChange} required placeholder="Cerveza Cusqueña Dorada six pack" className={inputClass} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1">Categoría *</label>
                  <select name="category" value={form.category} onChange={onChange} required className={`${inputClass} appearance-none`}>
                    <option value="" className="bg-gray-900">Seleccionar…</option>
                    {CATEGORIES.map((c) => <option key={c} value={c} className="bg-gray-900">{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1">Precio (S/) *</label>
                  <input name="price" type="number" min="0.1" step="0.01" value={form.price} onChange={onChange} required className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1">Volumen (ml)</label>
                  <input name="volumeMl" type="number" min="0" step="1" value={form.volumeMl} onChange={onChange} placeholder="750" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1">Grado alcohólico (%)</label>
                  <input name="alcoholPercentage" type="number" min="0" max="100" step="0.1" value={form.alcoholPercentage} onChange={onChange} placeholder="40" className={inputClass} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1">Foto (URL de imagen)</label>
                <div className="flex gap-3">
                  <input name="imageUrl" type="url" value={form.imageUrl} onChange={onChange} placeholder="https://…" className={inputClass} />
                  <div className="w-11 h-11 rounded-lg bg-white/[0.06] overflow-hidden flex-shrink-0">
                    {form.imageUrl && <img src={form.imageUrl} alt="" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1">Descripción</label>
                <textarea name="description" value={form.description} onChange={onChange} rows={2} className={`${inputClass} resize-none`} />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1">Código de barras</label>
                <input name="barcode" value={form.barcode} onChange={onChange} className={inputClass} />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="flex-1 py-2.5 rounded-xl border border-white/20 text-white/70 hover:text-white transition-all text-sm">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm transition-all disabled:opacity-50">
                  {saving ? 'Guardando…' : editing === 'new' ? 'Enviar a revisión' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0f0f0f] border border-white/10 rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-white font-bold text-lg">¿Eliminar "{confirmDelete.name}"?</h3>
            <p className="text-white/50 text-sm mt-2 mb-6">Dejará de mostrarse en la app. Si solo quieres ocultarlo un tiempo, usa Archivar.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 py-2.5 rounded-xl bg-white/10 text-white text-sm">Cancelar</button>
              <button onClick={remove} className="flex-1 py-2.5 rounded-xl bg-red-500/80 hover:bg-red-500 text-white font-semibold text-sm">Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </BusinessLayout>
  );
};

export default BusinessProductos;
