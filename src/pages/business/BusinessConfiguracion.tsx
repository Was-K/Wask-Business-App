import React, { useCallback, useState } from 'react';
import {
  User,
  Bell,
  Shield,
  Save,
  AlertCircle,
  CheckCircle2,
  Trash2,
  MapPin,
  Clock,
  Smartphone,
  Crosshair,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BusinessLayout } from '../../components/business/BusinessLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { Modal } from '../../components/ui/Modal';
import { useApiResource } from '../../hooks/useApiResource';
import { businessService } from '../../services/businessService';
import { authService, type ChangePasswordPayload } from '../../services/authService';
import { useAuth } from '../../context/useAuth';

interface BizFormState {
  companyName: string;
  address: string;
  phone: string;
  industry: string;
  openTime: string;
  closeTime: string;
  deliveryRadiusKm: string;
  yapeNumber: string;
  plinNumber: string;
  latitude: string;
  longitude: string;
}

const INPUT_CLASS =
  'w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 min-h-[42px]';

const READONLY_CLASS =
  'w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-600 outline-none cursor-not-allowed min-h-[42px]';

const BusinessConfiguracion: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetcher = useCallback(() => businessService.getMyBusiness(), []);
  const { data: business, loading, error, refetch } = useApiResource(fetcher);

  const [bizDraft, setBizDraft] = useState<Partial<BizFormState>>({});
  const fiscal = (business?.fiscalData ?? {}) as Record<string, unknown>;
  const bizForm: BizFormState = {
    companyName: bizDraft.companyName ?? business?.companyName ?? '',
    address: bizDraft.address ?? business?.address ?? '',
    phone: bizDraft.phone ?? business?.phone ?? '',
    industry: bizDraft.industry ?? business?.industry ?? '',
    openTime:
      bizDraft.openTime ?? (typeof fiscal.openTime === 'string' ? fiscal.openTime : '00:00'),
    closeTime:
      bizDraft.closeTime ?? (typeof fiscal.closeTime === 'string' ? fiscal.closeTime : '23:59'),
    deliveryRadiusKm:
      bizDraft.deliveryRadiusKm ??
      (fiscal.deliveryRadiusKm !== undefined ? String(fiscal.deliveryRadiusKm) : '8'),
    yapeNumber:
      bizDraft.yapeNumber ?? (typeof fiscal.yapeNumber === 'string' ? fiscal.yapeNumber : ''),
    plinNumber:
      bizDraft.plinNumber ?? (typeof fiscal.plinNumber === 'string' ? fiscal.plinNumber : ''),
    latitude:
      bizDraft.latitude ??
      (business?.latitude !== undefined && business?.latitude !== null
        ? String(business.latitude)
        : ''),
    longitude:
      bizDraft.longitude ??
      (business?.longitude !== undefined && business?.longitude !== null
        ? String(business.longitude)
        : ''),
  };
  const [locatingGps, setLocatingGps] = useState(false);

  const [pwForm, setPwForm] = useState<ChangePasswordPayload>({
    currentPassword: '',
    nextPassword: '',
  });
  const [pwConfirm, setPwConfirm] = useState('');

  const [bizSaving, setBizSaving] = useState(false);
  const [bizMsg, setBizMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleBizChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setBizDraft((prev) => ({ ...prev, [name]: value }));
  };

  const handleDetectStoreGps = () => {
    if (!navigator.geolocation) {
      setBizMsg({
        type: 'error',
        text: 'Tu navegador no permite detectar la ubicación automáticamente. Puedes escribir tu dirección manualmente.',
      });
      return;
    }
    setLocatingGps(true);
    setBizMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBizDraft((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setBizMsg({
          type: 'success',
          text: 'Ubicación de tu tienda lista — pulsa Guardar negocio',
        });
        setLocatingGps(false);
      },
      () => {
        setBizMsg({
          type: 'error',
          text: 'No pudimos obtener el permiso de ubicación en tu navegador. Actívalo e intenta otra vez.',
        });
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleSaveBiz = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBizMsg(null);

    const openTrimmed = bizForm.openTime.trim();
    const closeTrimmed = bizForm.closeTime.trim();
    if (!/^\d{2}:\d{2}$/.test(openTrimmed) || !/^\d{2}:\d{2}$/.test(closeTrimmed)) {
      setBizMsg({
        type: 'error',
        text: 'Completa la hora de apertura y la hora de cierre de tu tienda.',
      });
      return;
    }

    const yapeDigits = bizForm.yapeNumber.replace(/\D/g, '');
    if (yapeDigits.length > 0 && !/^9\d{8}$/.test(yapeDigits)) {
      setBizMsg({
        type: 'error',
        text: 'El número de Yape debe ser un celular peruano de 9 dígitos empezando en 9 (ej. 999888777).',
      });
      return;
    }

    const plinDigits = bizForm.plinNumber.replace(/\D/g, '');
    if (plinDigits.length > 0 && !/^9\d{8}$/.test(plinDigits)) {
      setBizMsg({
        type: 'error',
        text: 'El número de Plin debe ser un celular peruano de 9 dígitos empezando en 9 (ej. 999888777).',
      });
      return;
    }

    setBizSaving(true);
    try {
      const latNum = bizForm.latitude.trim() ? Number(bizForm.latitude) : undefined;
      const lngNum = bizForm.longitude.trim() ? Number(bizForm.longitude) : undefined;
      const radiusNum = Number(bizForm.deliveryRadiusKm) || 8;
      await businessService.updateMyBusiness({
        companyName: bizForm.companyName,
        address: bizForm.address || undefined,
        phone: bizForm.phone || undefined,
        industry: bizForm.industry || undefined,
        ...(latNum !== undefined && Number.isFinite(latNum) ? { latitude: latNum } : {}),
        ...(lngNum !== undefined && Number.isFinite(lngNum) ? { longitude: lngNum } : {}),
        fiscalData: {
          openTime: openTrimmed,
          closeTime: closeTrimmed,
          deliveryRadiusKm: radiusNum,
          yapeNumber: yapeDigits,
          plinNumber: plinDigits,
        },
      });
      setBizDraft({});
      setBizMsg({
        type: 'success',
        text: 'Datos y horario de tu negocio actualizados correctamente.',
      });
      await refetch();
    } catch (err) {
      setBizMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'No pudimos guardar los cambios.',
      });
    } finally {
      setBizSaving(false);
    }
  };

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
      setPwMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al cambiar contraseña',
      });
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
    <BusinessLayout title="Configuración" subtitle="Administra tu perfil de negocio y seguridad">
      <div className="space-y-6 max-w-3xl">
        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          loadingMessage="Cargando configuración…"
        >
          {/* Business profile */}
          <form onSubmit={handleSaveBiz}>
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
                  <User className="w-4 h-4 text-blue-600" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Perfil del negocio</h2>
                  <p className="text-xs text-slate-600">Información visible en la app de Wask</p>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {bizMsg && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 p-3 rounded-xl text-xs border ${
                      bizMsg.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {bizMsg.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" />
                    )}
                    <span>{bizMsg.text}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="biz-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nombre del negocio
                  </label>
                  <input
                    id="biz-name"
                    name="companyName"
                    value={bizForm.companyName}
                    onChange={handleBizChange}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="biz-ruc" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    RUC o DNI del negocio
                  </label>
                  <input
                    id="biz-ruc"
                    value={business?.businessIdentifier ?? ''}
                    readOnly
                    className={`${READONLY_CLASS} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label htmlFor="biz-addr" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Dirección
                  </label>
                  <input
                    id="biz-addr"
                    name="address"
                    value={bizForm.address}
                    onChange={handleBizChange}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="biz-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Teléfono
                    </label>
                    <input
                      id="biz-phone"
                      name="phone"
                      value={bizForm.phone}
                      onChange={handleBizChange}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-industry" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Tipo de negocio
                    </label>
                    <input
                      id="biz-industry"
                      name="industry"
                      value={bizForm.industry}
                      onChange={handleBizChange}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Pilot Schedule, Coverage Radius, Yape/Plin & Store GPS */}
                <div className="pt-4 border-t border-slate-200 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Clock className="w-4 h-4 text-blue-600" aria-hidden="true" />
                    <span>Horarios, zona de reparto y Yape / Plin</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label htmlFor="biz-open" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Hora de apertura
                      </label>
                      <input
                        id="biz-open"
                        type="time"
                        name="openTime"
                        value={bizForm.openTime}
                        onChange={handleBizChange}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="biz-close" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Hora de cierre
                      </label>
                      <input
                        id="biz-close"
                        type="time"
                        name="closeTime"
                        value={bizForm.closeTime}
                        onChange={handleBizChange}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="biz-radius" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Zona máxima de entrega
                      </label>
                      <select
                        id="biz-radius"
                        name="deliveryRadiusKm"
                        value={bizForm.deliveryRadiusKm}
                        onChange={handleBizChange}
                        className={INPUT_CLASS}
                      >
                        <option value="3">Hasta 3 km</option>
                        <option value="5">Hasta 5 km</option>
                        <option value="8">Hasta 8 km</option>
                        <option value="12">Hasta 12 km</option>
                        <option value="18">Toda Lima (18 km)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="biz-yape" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-violet-600" aria-hidden="true" />
                        <span>Número Yape para cobros</span>
                      </label>
                      <input
                        id="biz-yape"
                        name="yapeNumber"
                        value={bizForm.yapeNumber}
                        onChange={handleBizChange}
                        placeholder="Ej. 999 888 777"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="biz-plin" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-cyan-600" aria-hidden="true" />
                        <span>Número Plin para cobros</span>
                      </label>
                      <input
                        id="biz-plin"
                        name="plinNumber"
                        value={bizForm.plinNumber}
                        onChange={handleBizChange}
                        placeholder="Ej. 999 888 777"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" aria-hidden="true" />
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Ubicación en el mapa (para calcular cercanía al cliente)
                          </p>
                          <p className="text-xs text-slate-600">
                            {bizForm.latitude && bizForm.longitude
                              ? `Ubicación registrada (${bizForm.latitude}, ${bizForm.longitude})`
                              : 'Aún no marcaste la ubicación de tu tienda en el mapa'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={locatingGps}
                        onClick={handleDetectStoreGps}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold min-h-[38px] whitespace-nowrap"
                      >
                        <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{locatingGps ? 'Ubicando…' : 'Usar ubicación GPS'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={bizSaving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl disabled:opacity-50 min-h-[44px]"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>{bizSaving ? 'Guardando…' : 'Guardar negocio'}</span>
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* User info */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
                <Bell className="w-4 h-4 text-blue-600" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Cuenta de usuario</h2>
                <p className="text-xs text-slate-600">Datos del responsable del negocio</p>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nombre</label>
                  <input readOnly value={user?.firstName ?? '—'} className={READONLY_CLASS} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Apellido</label>
                  <input readOnly value={user?.lastName ?? '—'} className={READONLY_CLASS} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Correo electrónico
                </label>
                <input readOnly value={user?.email ?? ''} className={READONLY_CLASS} />
              </div>
            </div>
          </div>

          {/* Change password */}
          <form onSubmit={handleSavePw}>
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-blue-600" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Cambiar contraseña</h2>
                  <p className="text-xs text-slate-600">Mínimo 10 caracteres</p>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {pwMsg && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 p-3 rounded-xl text-xs border ${
                      pwMsg.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {pwMsg.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" />
                    )}
                    <span>{pwMsg.text}</span>
                  </div>
                )}
                <div>
                  <label htmlFor="pw-curr" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Contraseña actual
                  </label>
                  <input
                    id="pw-curr"
                    type="password"
                    value={pwForm.currentPassword}
                    onChange={(e) =>
                      setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
                    }
                    required
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="pw-new" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nueva contraseña
                  </label>
                  <input
                    id="pw-new"
                    type="password"
                    value={pwForm.nextPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, nextPassword: e.target.value }))}
                    required
                    minLength={10}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="pw-conf" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Confirmar nueva contraseña
                  </label>
                  <input
                    id="pw-conf"
                    type="password"
                    value={pwConfirm}
                    onChange={(e) => setPwConfirm(e.target.value)}
                    required
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl disabled:opacity-50 min-h-[44px]"
                  >
                    <Shield className="w-4 h-4" aria-hidden="true" />
                    <span>{pwSaving ? 'Cambiando…' : 'Cambiar contraseña'}</span>
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Danger zone */}
          <div className="bg-red-50/70 border border-red-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-red-200 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-100 border border-red-200 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-700" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-red-900">Zona de peligro</h2>
                <p className="text-xs text-red-700">Acciones permanentes</p>
              </div>
            </div>
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Eliminar mi negocio</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Desactiva tu negocio y cuenta. Todos tus productos dejarán de ser visibles.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-red-100 text-red-700 border border-red-300 rounded-xl font-semibold text-sm min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Eliminar negocio</span>
              </button>
            </div>
          </div>
        </AsyncSection>
      </div>

      <Modal
        open={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteError(null);
        }}
        title="Eliminar negocio"
        subtitle={business?.companyName}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700">
            Tu negocio y cuenta serán desactivados de inmediato. Todos tus productos dejarán de ser visibles.
          </p>
          <p className="text-xs text-slate-600">
            Si deseas volver en el futuro, podrás re-registrarte con el mismo correo o RUC y tu solicitud pasará nuevamente por aprobación.
          </p>
          {deleteError && (
            <p className="text-red-800 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {deleteError}
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteError(null);
              }}
              disabled={deleteLoading}
              className="flex-1 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl font-medium text-sm min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleDeleteBusiness}
              disabled={deleteLoading}
              className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold text-sm disabled:opacity-50 min-h-[44px]"
            >
              {deleteLoading ? 'Eliminando…' : 'Sí, eliminar mi negocio'}
            </button>
          </div>
        </div>
      </Modal>
    </BusinessLayout>
  );
};

export default BusinessConfiguracion;
