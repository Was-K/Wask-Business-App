import React, { useCallback, useState } from 'react';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { useApiResource } from '../../hooks/useApiResource';
import { businessService } from '../../services/businessService';
import { authService, type ChangePasswordPayload } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { AsyncSection } from '../../components/AsyncSection';
import { useNavigate } from 'react-router-dom';
import { Bell, Shield, AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { BusinessProfileForm, StoreStatusCard } from '../../components/business/BusinessSettingsCards';

const BusinessConfiguracion: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetcher = useCallback(() => businessService.getMyBusiness(), []);
  const { data: business, loading, error, refetch } = useApiResource(fetcher);

  // Password form
  const [pwForm, setPwForm] = useState<ChangePasswordPayload>({
    currentPassword: '',
    nextPassword: '',
  });
  const [pwConfirm, setPwConfirm] = useState('');

  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSavePw = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.nextPassword !== pwConfirm) {
      setPwMsg({ type: 'error', text: 'Las contraseñas nuevas no coinciden.' });
      return;
    }
    if (pwForm.nextPassword.length < 10) {
      setPwMsg({ type: 'error', text: 'La contraseña debe tener al menos 10 caracteres.' });
      return;
    }
    setPwSaving(true);
    try {
      await authService.changePassword(pwForm);
      setPwMsg({ type: 'success', text: 'Contraseña actualizada correctamente.' });
      setPwForm({ currentPassword: '', nextPassword: '' });
      setPwConfirm('');
    } catch (err) {
      setPwMsg({ type: 'error', text: err instanceof Error ? err.message : 'Error al cambiar contraseña' });
    } finally {
      setPwSaving(false);
    }
  };

  const handleDeleteBusiness = async () => {
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await businessService.deleteMyBusiness();
      await logout();
      navigate('/');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Error al eliminar el negocio');
      setDeleteLoading(false);
    }
  };

  return (
    <BusinessLayout title="Configuración" subtitle="Administra tu perfil y preferencias">
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0f0f0f] border border-white/10 rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg">Eliminar negocio</h3>
                <p className="text-white/50 text-sm">{business?.companyName}</p>
              </div>
            </div>
            <p className="text-white/70 text-sm mb-2">
              Tu negocio y cuenta serán desactivados de inmediato. Todos tus productos dejarán de ser visibles.
            </p>
            <p className="text-white/50 text-xs mb-6">
              Si deseas volver en el futuro, podrás re-registrarte con el mismo email o RUC y tu solicitud pasará nuevamente por aprobación.
            </p>
            {deleteError && (
              <p className="text-red-400 text-sm mb-4 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {deleteError}
              </p>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => { setShowDeleteModal(false); setDeleteError(null); }}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-lg font-medium text-sm transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteBusiness}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg font-medium text-sm transition-all disabled:opacity-50"
              >
                {deleteLoading ? 'Eliminando…' : 'Sí, eliminar mi negocio'}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="space-y-6 max-w-3xl">
        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          loadingMessage="Cargando configuración…"
        >
          {business && (
            <>
              <StoreStatusCard business={business} onChanged={() => refetch({ silent: true })} />
              <BusinessProfileForm key={business.id} business={business} onSaved={() => refetch({ silent: true })} />
            </>
          )}

          {/* User info (read-only email) */}
          <div className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-white/[0.06] flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-500/12 border border-blue-500/15 flex items-center justify-center">
                <Bell className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Cuenta de usuario</h3>
                <p className="text-xs text-white/35">Datos del responsable del negocio</p>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-2">Nombre</label>
                  <input
                    readOnly
                    value={user?.firstName ?? '—'}
                    className="w-full px-4 py-2.5 bg-white/[0.03] border border-white/[0.06] rounded-xl text-sm text-white/60 outline-none cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-2">Apellido</label>
                  <input
                    readOnly
                    value={user?.lastName ?? '—'}
                    className="w-full px-4 py-2.5 bg-white/[0.03] border border-white/[0.06] rounded-xl text-sm text-white/60 outline-none cursor-not-allowed"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-white/50 mb-2">Correo electrónico</label>
                <input
                  readOnly
                  value={user?.email ?? ''}
                  className="w-full px-4 py-2.5 bg-white/[0.03] border border-white/[0.06] rounded-xl text-sm text-white/40 outline-none cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Change password */}
          <form onSubmit={handleSavePw}>
            <div className="bg-black/35 backdrop-blur-2xl border border-white/[0.08] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.06] flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-500/12 border border-blue-500/15 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Cambiar contraseña</h3>
                  <p className="text-xs text-white/35">Mínimo 10 caracteres</p>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {pwMsg && (
                  <div className={`flex items-start gap-2 p-3 rounded-xl text-xs border ${
                    pwMsg.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                  }`}>
                    {pwMsg.type === 'success'
                      ? <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      : <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                    {pwMsg.text}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-2">Contraseña actual</label>
                  <input
                    type="password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                    required
                    className="w-full px-4 py-2.5 bg-white/[0.06] border border-white/[0.1] rounded-xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-2">Nueva contraseña</label>
                  <input
                    type="password"
                    value={pwForm.nextPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, nextPassword: e.target.value }))}
                    required
                    minLength={10}
                    className="w-full px-4 py-2.5 bg-white/[0.06] border border-white/[0.1] rounded-xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-2">Confirmar nueva contraseña</label>
                  <input
                    type="password"
                    value={pwConfirm}
                    onChange={(e) => setPwConfirm(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 bg-white/[0.06] border border-white/[0.1] rounded-xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="flex items-center gap-2 px-6 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
                  >
                    <Shield className="w-4 h-4" />
                    {pwSaving ? 'Cambiando…' : 'Cambiar contraseña'}
                  </button>
                </div>
              </div>
            </div>
          </form>
          {/* Danger zone */}
          <div className="bg-red-950/20 border border-red-500/20 rounded-2xl overflow-hidden mt-6">
            <div className="px-6 py-4 border-b border-red-500/10 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-500/12 border border-red-500/20 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-red-300">Zona de peligro</h3>
                <p className="text-xs text-red-400/60">Acciones irreversibles</p>
              </div>
            </div>
            <div className="p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white/80">Eliminar mi negocio</p>
                <p className="text-xs text-white/40 mt-0.5">
                  Desactiva tu negocio y cuenta. Puedes volver a registrarte en el futuro.
                </p>
              </div>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/40 rounded-xl font-medium text-sm transition-all"
              >
                <Trash2 className="w-4 h-4" />
                Eliminar negocio
              </button>
            </div>
          </div>
        </AsyncSection>
      </div>
    </BusinessLayout>
  );
};

export default BusinessConfiguracion;
