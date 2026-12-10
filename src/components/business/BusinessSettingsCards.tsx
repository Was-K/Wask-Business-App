import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Power, Save, User } from 'lucide-react';
import { businessService } from '../../services/businessService';
import type { Business } from '../../types/api';

type Msg = { type: 'success' | 'error'; text: string } | null;

const Feedback: React.FC<{ msg: Msg }> = ({ msg }) =>
  msg ? (
    <div
      className={`flex items-start gap-2 p-3 rounded-xl text-xs border ${
        msg.type === 'success'
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          : 'bg-red-500/10 border-red-500/30 text-red-300'
      }`}
    >
      {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
      {msg.text}
    </div>
  ) : null;

const inputClass =
  'w-full px-4 py-2.5 bg-white/[0.06] border border-white/[0.1] rounded-xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/30 transition-all';

/** Abrir / cerrar la tienda: cerrada, no aparece en la app ni recibe pedidos. */
export const StoreStatusCard: React.FC<{ business: Business; onChanged: () => void }> = ({ business, onChanged }) => {
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const isOpen = business.operationalStatus === 'ACTIVE';
  const suspended = business.operationalStatus === 'SUSPENDED';

  const toggle = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await businessService.updateMyBusiness({ operationalStatus: isOpen ? 'PAUSED' : 'ACTIVE' });
      onChanged();
    } catch (err) {
      setMsg({ type: 'error', text: err instanceof Error ? err.message : 'No se pudo cambiar el estado' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-6 mb-6">
      <div className="flex items-center gap-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isOpen ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/[0.06] text-white/40'}`}>
          <Power className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-white">
            {suspended ? 'Tienda suspendida' : isOpen ? 'Tienda abierta' : 'Tienda cerrada'}
          </h3>
          <p className="text-xs text-white/40">
            {suspended
              ? 'Un administrador suspendió tu tienda. Contacta a soporte WAS-K.'
              : isOpen
                ? 'Los clientes ven tus productos y pueden pedirte.'
                : 'Tu tienda no aparece en la app. Ábrela cuando estés listo para atender.'}
          </p>
        </div>
        {!suspended && (
          <button
            onClick={toggle}
            disabled={saving}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 ${
              isOpen
                ? 'bg-white/[0.06] hover:bg-white/[0.12] text-white/80 border border-white/10'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25'
            }`}
          >
            {saving ? 'Guardando…' : isOpen ? 'Cerrar tienda' : 'Abrir tienda'}
          </button>
        )}
      </div>
      {msg && <div className="mt-4"><Feedback msg={msg} /></div>}
    </div>
  );
};

/** Datos visibles en el marketplace. Usar `key={business.id}` para reiniciarlo si cambia el negocio. */
export const BusinessProfileForm: React.FC<{ business: Business; onSaved: () => void }> = ({ business, onSaved }) => {
  const [form, setForm] = useState({
    companyName: business.companyName ?? '',
    address: business.address ?? '',
    phone: business.phone ?? '',
    industry: business.industry ?? '',
    logo: business.logo ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await businessService.updateMyBusiness({
        companyName: form.companyName.trim(),
        address: form.address.trim() || undefined,
        phone: form.phone.trim() || undefined,
        industry: form.industry.trim() || undefined,
        logo: form.logo.trim() || undefined,
      });
      setMsg({ type: 'success', text: 'Perfil del negocio actualizado.' });
      onSaved();
    } catch (err) {
      setMsg({ type: 'error', text: err instanceof Error ? err.message : 'Error al guardar' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit}>
      <div className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-white/[0.06] flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-500/12 border border-blue-500/15 flex items-center justify-center">
            <User className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Perfil del negocio</h3>
            <p className="text-xs text-white/35">Lo que ven los clientes y repartidores en la app</p>
          </div>
        </div>
        <div className="p-6 space-y-4">
          <Feedback msg={msg} />
          <div className="flex gap-4 items-start">
            <div className="w-16 h-16 rounded-xl bg-white/[0.06] border border-white/10 overflow-hidden flex-shrink-0">
              {form.logo && <img src={form.logo} alt="" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />}
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-white/50 mb-2">Logo (URL de imagen)</label>
              <input name="logo" value={form.logo} onChange={onChange} placeholder="https://…" className={inputClass} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-white/50 mb-2">Nombre del negocio</label>
            <input name="companyName" value={form.companyName} onChange={onChange} required className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-medium text-white/50 mb-2">Identificador (RUC / DNI)</label>
            <input
              value={business.businessIdentifier ?? ''}
              readOnly
              className="w-full px-4 py-2.5 bg-white/[0.03] border border-white/[0.06] rounded-xl text-sm text-white/40 outline-none cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-white/50 mb-2">Dirección de recojo</label>
            <input name="address" value={form.address} onChange={onChange} placeholder="Av. … , distrito" className={inputClass} />
            <p className="text-[11px] text-white/30 mt-1">Los repartidores usan esta dirección para recoger los pedidos.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-white/50 mb-2">Teléfono</label>
              <input name="phone" value={form.phone} onChange={onChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/50 mb-2">Rubro</label>
              <input name="industry" value={form.industry} onChange={onChange} className={inputClass} />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando…' : 'Guardar negocio'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
