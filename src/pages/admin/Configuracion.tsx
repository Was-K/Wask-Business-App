import React, { useCallback, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, Save, ShieldCheck, User as UserIcon } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { useAuth, type User } from '../../context/AuthContext';
import { useApiResource } from '../../hooks/useApiResource';
import { authService } from '../../services/authService';
import { settingsService } from '../../services/settingsService';
import { usersService } from '../../services/usersService';
import type { AppSettings } from '../../types/api';

const inputClass =
  'w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/35 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all';

interface FeatureEntry {
  key: string;
  label: string;
  description: string;
}

const FEATURE_META: FeatureEntry[] = [
  { key: 'mfa', label: 'Autenticación multifactor (MFA)', description: 'Soporte de verificación adicional' },
  { key: 'refreshRotation', label: 'Rotación de refresh tokens', description: 'Invalidación automática de tokens usados' },
  { key: 'audit', label: 'Registro de auditoría', description: 'Trazabilidad de acciones administrativas y pedidos' },
  { key: 'realtime', label: 'Eventos en tiempo real', description: 'Gateway WebSocket para alertas operativas' },
];

function formatFeatureBadge(val: unknown): { label: string; cls: string } {
  if (val === true) return { label: 'Activo', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
  if (val === 'optional') return { label: 'Opcional', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
  return { label: 'Inactivo', cls: 'bg-white/[0.06] text-white/50 border-white/15' };
}

const AdminProfileForm: React.FC<{ user: User; onSaved: () => Promise<User | null> }> = ({ user, onSaved }) => {
  const [form, setForm] = useState({
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
    phone: user.phone ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await usersService.updateMe({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || undefined,
      });
      await onSaved();
      setFeedback({ type: 'success', text: 'Perfil actualizado correctamente.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'No se pudo guardar el perfil' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-2xl p-8">
      <div className="flex items-center gap-3 mb-6">
        <UserIcon className="w-6 h-6 text-white" />
        <div>
          <h2 className="text-xl font-bold text-white">Perfil del Administrador</h2>
          <p className="text-xs text-white/45">Datos de tu cuenta activa en la plataforma</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">Nombre</label>
            <input
              type="text"
              required
              maxLength={60}
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">Apellido</label>
            <input
              type="text"
              required
              maxLength={60}
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-white/70 mb-2">Correo Administrativo</label>
          <input
            type="email"
            readOnly
            value={user.email}
            className="w-full px-4 py-3 bg-white/[0.04] border border-white/10 rounded-lg text-white/45 cursor-not-allowed outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white/70 mb-2">Teléfono</label>
          <input
            type="tel"
            maxLength={20}
            placeholder="Ej: 987654321"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className={inputClass}
          />
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 text-sm p-3 rounded-xl border ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {feedback.text}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-white text-black font-semibold rounded-xl hover:bg-gray-100 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Guardando…' : 'Guardar perfil'}
          </button>
        </div>
      </div>
    </form>
  );
};

const Configuracion: React.FC = () => {
  const { user, loadCurrentUser } = useAuth();
  const fetcher = useCallback(() => settingsService.getSettings(), []);
  const { data: remoteSettings, loading, error, refetch } = useApiResource<AppSettings>(fetcher);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const features =
    remoteSettings && typeof remoteSettings.features === 'object' && remoteSettings.features !== null
      ? (remoteSettings.features as Record<string, unknown>)
      : {};

  const handleChangePassword = async () => {
    setPasswordFeedback(null);
    if (passwordForm.next.length < 10) {
      setPasswordFeedback({ type: 'error', text: 'La nueva contraseña debe tener al menos 10 caracteres' });
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordFeedback({ type: 'error', text: 'Las contraseñas no coinciden' });
      return;
    }
    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordForm.current,
        nextPassword: passwordForm.next,
      });
      setPasswordFeedback({ type: 'success', text: 'Contraseña actualizada correctamente' });
      setPasswordForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo cambiar la contraseña',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AdminLayout title="Configuración" subtitle="Perfil administrativo y estado de seguridad de la API">
      <div className="max-w-4xl space-y-6">
        {user && <AdminProfileForm key={user.id} user={user} onSaved={loadCurrentUser} />}

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          loadingMessage="Cargando estado del sistema…"
        >
          <div className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <ShieldCheck className="w-6 h-6 text-white" />
              <div>
                <h2 className="text-xl font-bold text-white">Estado del Sistema</h2>
                <p className="text-xs text-white/45">Capacidades reportadas en vivo por GET /settings</p>
              </div>
            </div>
            <div className="space-y-3">
              {FEATURE_META.map((feat) => {
                const badge = formatFeatureBadge(features[feat.key]);
                return (
                  <div
                    key={feat.key}
                    className="flex items-center justify-between gap-4 p-4 bg-white/5 rounded-xl border border-white/10"
                  >
                    <div>
                      <p className="font-medium text-white text-sm">{feat.label}</p>
                      <p className="text-xs text-white/50 mt-0.5">{feat.description}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </AsyncSection>

        <div className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Lock className="w-6 h-6 text-white" />
            <h2 className="text-xl font-bold text-white">Seguridad</h2>
          </div>
          <div className="space-y-4">
            <button
              onClick={() => setShowPasswordModal((s) => !s)}
              className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition-all duration-300"
            >
              {showPasswordModal ? 'Ocultar' : 'Cambiar Contraseña'}
            </button>

            {showPasswordModal && (
              <div className="bg-black/40 border border-white/10 rounded-xl p-6 space-y-4">
                <input
                  type="password"
                  placeholder="Contraseña actual"
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="password"
                  placeholder="Nueva contraseña (mín. 10 caracteres)"
                  value={passwordForm.next}
                  onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="password"
                  placeholder="Confirmar nueva contraseña"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  className={inputClass}
                />
                {passwordFeedback && (
                  <div
                    className={`flex items-center gap-2 text-sm ${
                      passwordFeedback.type === 'success' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {passwordFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <AlertCircle className="w-4 h-4" />
                    )}
                    {passwordFeedback.text}
                  </div>
                )}
                <button
                  onClick={handleChangePassword}
                  disabled={savingPassword}
                  className="w-full px-6 py-3 bg-white text-black font-semibold rounded-xl hover:bg-gray-100 transition-all disabled:opacity-50"
                >
                  {savingPassword ? 'Guardando…' : 'Confirmar cambio'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Configuracion;
