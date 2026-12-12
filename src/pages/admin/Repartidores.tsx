import React, { useCallback, useState } from 'react';
import { AlertCircle, Bike, CheckCircle2, Copy, Eye, EyeOff, Phone, Plus, RefreshCw, ShieldOff, UserCheck, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { useApiResource } from '../../hooks/useApiResource';
import { usersService } from '../../services/usersService';
import type { CreateDeliveryUserDto, DeliveryUser, UserStatus } from '../../types/api';

const STATUS: Record<UserStatus, { label: string; cls: string }> = {
  PENDING: { label: 'Por aprobar', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/25' },
  ACTIVE: { label: 'Activo', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' },
  SUSPENDED: { label: 'Suspendido', cls: 'bg-red-500/15 text-red-400 border-red-500/25' },
  DISABLED: { label: 'Deshabilitado', cls: 'bg-white/[0.06] text-white/50 border-white/10' },
};

const EMPTY: CreateDeliveryUserDto = { firstName: '', lastName: '', email: '', phone: '', password: '' };

const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';

function generateStrongPassword(length = 14): string {
  const values = new Uint32Array(length);
  window.crypto.getRandomValues(values);
  return Array.from(values, (v) => PASSWORD_CHARS[v % PASSWORD_CHARS.length]).join('');
}

const inputClass =
  'w-full px-3 py-2.5 rounded-xl bg-white/[0.06] border border-white/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/30';

const Repartidores: React.FC = () => {
  const fetcher = useCallback(() => usersService.getDeliveryUsers(), []);
  const { data, loading, error, refetch } = useApiResource<DeliveryUser[]>(fetcher);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateDeliveryUserDto>(EMPTY);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);

  const riders = data ?? [];
  const pending = riders.filter((r) => r.status === 'PENDING');
  const others = riders.filter((r) => r.status !== 'PENDING');

  const setStatus = async (rider: DeliveryUser, status: UserStatus) => {
    setBusyId(rider.id);
    setNotice(null);
    try {
      await usersService.setStatus(rider.id, status);
      setNotice({
        ok: true,
        text:
          status === 'ACTIVE'
            ? `${rider.firstName} ya puede iniciar sesión en la app como repartidor.`
            : `${rider.firstName} fue suspendido y se cerraron sus sesiones.`,
      });
      await refetch({ silent: true });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'No se pudo actualizar' });
    } finally {
      setBusyId(null);
    }
  };

  const create = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      await usersService.createDeliveryUser({ ...form, email: form.email.trim().toLowerCase() });
      setNotice({ ok: true, text: `Repartidor creado. Comparte con ${form.firstName} su correo y contraseña.` });
      setForm(EMPTY);
      setShowPassword(false);
      setCopiedPassword(false);
      setShowCreate(false);
      await refetch({ silent: true });
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'No se pudo crear');
    } finally {
      setCreating(false);
    }
  };

  const renderRow = (r: DeliveryUser) => {
    const st = STATUS[r.status ?? 'PENDING'];
    const busy = busyId === r.id;
    return (
      <tr key={r.id} className="border-b border-white/[0.05] last:border-b-0 hover:bg-white/[0.03]">
        <td className="px-5 py-4">
          <p className="text-sm font-medium text-white/90">{`${r.firstName ?? ''} ${r.lastName ?? ''}`.trim()}</p>
          <p className="text-xs text-white/40">{r.email}</p>
        </td>
        <td className="px-5 py-4 text-sm text-white/70">
          {r.phone ? (
            <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1.5 hover:text-white"><Phone className="w-3.5 h-3.5" />{r.phone}</a>
          ) : '—'}
        </td>
        <td className="px-5 py-4 text-sm text-white/70">
          {r.deliveredOrders ?? 0} entregados
          {(r.activeOrders ?? 0) > 0 && <span className="text-blue-400"> · {r.activeOrders} en curso</span>}
        </td>
        <td className="px-5 py-4 text-xs text-white/40">
          {r.createdAt ? new Date(r.createdAt).toLocaleDateString('es-PE') : '—'}
        </td>
        <td className="px-5 py-4">
          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${st.cls}`}>{st.label}</span>
        </td>
        <td className="px-5 py-4">
          <div className="flex gap-2">
            {r.status !== 'ACTIVE' && (
              <button
                disabled={busy}
                onClick={() => setStatus(r, 'ACTIVE')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-semibold disabled:opacity-50"
              >
                <UserCheck className="w-3.5 h-3.5" />
                {r.status === 'PENDING' ? 'Aprobar' : 'Reactivar'}
              </button>
            )}
            {r.status === 'ACTIVE' && (
              <button
                disabled={busy}
                onClick={() => setStatus(r, 'SUSPENDED')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/25 rounded-lg text-xs font-semibold disabled:opacity-50"
              >
                <ShieldOff className="w-3.5 h-3.5" />Suspender
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const table = (rows: DeliveryUser[]) => (
    <div className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/[0.06] bg-white/[0.02]">
              {['Repartidor', 'Celular', 'Entregas', 'Registro', 'Estado', 'Acciones'].map((c) => (
                <th key={c} className="px-5 py-3.5 text-left text-[11px] font-semibold text-white/40 uppercase tracking-wider">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>{rows.map(renderRow)}</tbody>
        </table>
      </div>
    </div>
  );

  return (
    <AdminLayout title="Repartidores" subtitle="Aprueba, crea y gestiona a los repartidores de la app">
      <div className="space-y-6">
        <div className="flex justify-between items-center gap-4">
          <p className="text-sm text-white/50 max-w-2xl">
            Los repartidores se registran desde la app móvil y quedan pendientes hasta que los apruebes. Verifica su
            identidad antes de activarlos.
          </p>
          <button
            onClick={() => {
              setForm(EMPTY);
              setShowPassword(false);
              setCopiedPassword(false);
              setShowCreate(true);
              setCreateError(null);
            }}
            className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 bg-white text-black hover:bg-white/90 text-sm font-semibold rounded-xl transition-all"
          >
            <Plus className="w-4 h-4" />Nuevo repartidor
          </button>
        </div>

        {notice && (
          <div className={`flex items-start justify-between gap-3 p-3 rounded-xl text-sm border ${notice.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
            <span className="flex items-center gap-2">
              {notice.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {notice.text}
            </span>
            <button onClick={() => setNotice(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          isEmpty={!loading && !error && riders.length === 0}
          emptyMessage="Aún no hay repartidores. Créalos aquí o pídeles que se registren desde la app."
          loadingMessage="Cargando repartidores…"
        >
          <div className="space-y-6">
            {pending.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-amber-300 mb-3 flex items-center gap-2">
                  <Bike className="w-4 h-4" />Solicitudes por aprobar ({pending.length})
                </h3>
                {table(pending)}
              </div>
            )}
            {others.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-white/70 mb-3">Equipo ({others.length})</h3>
                {table(others)}
              </div>
            )}
          </div>
        </AsyncSection>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form onSubmit={create} className="bg-[#0f0f0f] border border-white/10 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-white font-bold text-lg">Nuevo repartidor</h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setShowPassword(false);
                  setCopiedPassword(false);
                }}
                className="text-white/40 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {createError && <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">{createError}</p>}
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Nombre" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className={inputClass} />
              <input required placeholder="Apellido" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className={inputClass} />
            </div>
            <input required type="email" placeholder="Correo" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
            <input required placeholder="Celular" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
            <div className="space-y-2">
              <div className="relative">
                <input
                  required
                  minLength={10}
                  maxLength={128}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Contraseña inicial (mín. 10)"
                  value={form.password}
                  onChange={(e) => {
                    setCopiedPassword(false);
                    setForm({ ...form, password: e.target.value });
                  }}
                  className={`${inputClass} pr-10 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, password: generateStrongPassword() }));
                    setCopiedPassword(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-white/80 transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Generar segura
                </button>
                <button
                  type="button"
                  disabled={!form.password}
                  onClick={async () => {
                    if (!form.password) return;
                    try {
                      await navigator.clipboard.writeText(form.password);
                      setCopiedPassword(true);
                      window.setTimeout(() => setCopiedPassword(false), 2000);
                    } catch {
                      // Clipboard puede requerir foco/HTTPS en algunos navegadores.
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-white/80 transition-all disabled:opacity-40"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedPassword ? 'Copiada' : 'Copiar'}
                </button>
              </div>
            </div>
            <p className="text-xs text-white/40">La cuenta queda activa de inmediato. El repartidor ingresa en la app WAS-K con este correo y contraseña.</p>
            <button type="submit" disabled={creating} className="w-full py-2.5 rounded-xl bg-white text-black font-semibold text-sm disabled:opacity-50">
              {creating ? 'Creando…' : 'Crear repartidor'}
            </button>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};

export default Repartidores;
