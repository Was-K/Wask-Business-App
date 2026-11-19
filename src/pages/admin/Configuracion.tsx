import React, { useCallback, useState } from 'react';
import {
  Save,
  Lock,
  Bell,
  Palette,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { useApiResource } from '../../hooks/useApiResource';
import { settingsService } from '../../services/settingsService';
import { authService } from '../../services/authService';
import { APP_NAME } from '../../services/env';
import type { AppSettings } from '../../types/api';

interface SettingsForm {
  companyName: string;
  email: string;
  phone: string;
  language: string;
  notifications: boolean;
  twoFactor: boolean;
  theme: string;
}

function pickString(obj: AppSettings | null, key: string, fallback: string): string {
  if (!obj) return fallback;
  const v = obj[key];
  return typeof v === 'string' ? v : fallback;
}

const INPUT_CLASS =
  'w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 min-h-[42px]';

const Configuracion: React.FC = () => {
  const fetcher = useCallback(() => settingsService.getSettings(), []);
  const { data: remoteSettings, loading, error, refetch } = useApiResource<AppSettings>(fetcher);

  const [settingsDraft, setSettingsDraft] = useState<Partial<SettingsForm>>({});
  const settings: SettingsForm = {
    companyName:
      settingsDraft.companyName ?? pickString(remoteSettings, 'companyName', APP_NAME),
    email: settingsDraft.email ?? pickString(remoteSettings, 'email', ''),
    phone: settingsDraft.phone ?? pickString(remoteSettings, 'phone', ''),
    language: settingsDraft.language ?? pickString(remoteSettings, 'language', 'es'),
    notifications: settingsDraft.notifications ?? true,
    twoFactor: settingsDraft.twoFactor ?? false,
    theme: settingsDraft.theme ?? 'light',
  };

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const handleChangePassword = async () => {
    setPasswordFeedback(null);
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

  const handleSave = () => {
    setSaveNotice(
      'La actualización global de configuración del sistema aún requiere el endpoint PATCH /settings en el servidor.',
    );
  };

  return (
    <AdminLayout title="Configuración" subtitle="Administra la configuración general de la plataforma">
      <div className="max-w-3xl space-y-6">
        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          loadingMessage="Cargando configuración…"
        >
          {/* Company Settings */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
                <Palette className="w-4 h-4 text-blue-600" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Configuración de Empresa</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="cfg-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nombre de la Empresa
                </label>
                <input
                  id="cfg-name"
                  type="text"
                  value={settings.companyName}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, companyName: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="cfg-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Administrativo
                </label>
                <input
                  id="cfg-email"
                  type="email"
                  value={settings.email}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="cfg-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Teléfono de Contacto
                </label>
                <input
                  id="cfg-phone"
                  type="tel"
                  value={settings.phone}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="cfg-lang" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Idioma
                </label>
                <select
                  id="cfg-lang"
                  value={settings.language}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, language: e.target.value }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                  <option value="pt">Português</option>
                </select>
              </div>
            </div>
          </div>
        </AsyncSection>

        {/* Security Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
              <Lock className="w-4 h-4 text-blue-600" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Seguridad</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Autenticación de Dos Factores
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Requiere verificación adicional al iniciar sesión
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.twoFactor}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, twoFactor: e.target.checked }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all" />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setShowPasswordModal((s) => !s)}
              className="w-full px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-semibold text-sm rounded-xl min-h-[44px]"
            >
              {showPasswordModal ? 'Ocultar cambio de contraseña' : 'Cambiar Contraseña'}
            </button>

            {showPasswordModal && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3.5">
                <input
                  type="password"
                  placeholder="Contraseña actual"
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                  className={INPUT_CLASS}
                />
                <input
                  type="password"
                  placeholder="Nueva contraseña"
                  value={passwordForm.next}
                  onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                  className={INPUT_CLASS}
                />
                <input
                  type="password"
                  placeholder="Confirmar nueva contraseña"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  className={INPUT_CLASS}
                />
                {passwordFeedback && (
                  <div
                    role="status"
                    className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg border ${
                      passwordFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {passwordFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    )}
                    <span>{passwordFeedback.text}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleChangePassword}
                  disabled={savingPassword}
                  className="w-full px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl disabled:opacity-50 min-h-[44px]"
                >
                  {savingPassword ? 'Guardando…' : 'Confirmar cambio'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
              <Bell className="w-4 h-4 text-blue-600" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Notificaciones</h2>
          </div>
          <div className="space-y-3">
            {[
              {
                label: 'Notificaciones por Email',
                desc: 'Recibe alertas importantes por correo electrónico',
              },
              {
                label: 'Notificaciones del Sistema',
                desc: 'Recibe notificaciones en tiempo real en el dashboard',
              },
              {
                label: 'Reportes Semanales',
                desc: 'Recibe un resumen semanal de actividades',
              },
            ].map((notif, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{notif.label}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{notif.desc}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    defaultChecked={idx === 0 || idx === 1}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all" />
                </label>
              </div>
            ))}
          </div>
        </div>

        {saveNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-sm"
          >
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-blue-600" aria-hidden="true" />
            <span>{saveNotice}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl min-h-[44px]"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Guardar Cambios</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsDraft({});
              setSaveNotice(null);
            }}
            className="px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-sm rounded-xl min-h-[44px]"
          >
            Restablecer
          </button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Configuracion;
