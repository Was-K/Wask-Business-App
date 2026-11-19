import React, { useCallback, useState } from 'react';
import {
  Trash2,
  RotateCcw,
  Eye,
  Building2,
  MapPin,
  Phone,
  Mail,
  User,
  Calendar,
  Hash,
  Globe,
  Briefcase,
  AlertTriangle,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  getOperationalMeta,
  getVerificationMeta,
} from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { businessService } from '../../services/businessService';
import { ENABLE_MOCKS } from '../../services/env';
import type { Business } from '../../types/api';

const MOCK_BUSINESSES: Business[] = [
  {
    id: '1',
    companyName: 'Licorería El Pisco Sour',
    businessIdentifier: 'RUC-20100001',
    industry: 'Licorería',
    address: 'Miraflores, Lima',
    phone: '+51 987 000 001',
    verificationStatus: 'VERIFIED',
    operationalStatus: 'ACTIVE',
    createdAt: new Date().toISOString(),
  },
];

type ConfirmAction = { type: 'delete' | 'restore'; business: Business } | null;

function roleLabel(role: string) {
  switch (role) {
    case 'BUSINESS_OWNER':
      return 'Propietario';
    case 'ADMIN':
      return 'Admin';
    case 'CUSTOMER':
      return 'Cliente';
    case 'DELIVERY':
      return 'Repartidor';
    default:
      return role;
  }
}

const Row: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}> = ({ icon, label, value, mono }) => (
  <div className="flex items-start gap-2.5">
    <span className="text-slate-500 mt-0.5 flex-shrink-0">{icon}</span>
    <div className="min-w-0">
      <p className="text-xs text-slate-600">{label}</p>
      <p className={`text-sm text-slate-900 break-all ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  </div>
);

const DetailModal: React.FC<{
  businessId: string;
  snapshot: Business;
  onClose: () => void;
}> = ({ businessId, snapshot, onClose }) => {
  const fetcher = useCallback(() => businessService.getBusinessById(businessId), [businessId]);
  const { data, loading, error } = useApiResource<Business>(fetcher);

  const b: Business = data ?? snapshot;
  const vMeta = getVerificationMeta(b.verificationStatus);
  const opMeta = getOperationalMeta(b.operationalStatus);

  return (
    <Modal
      open
      onClose={onClose}
      title={b.companyName}
      subtitle={`Identificador: ${b.businessIdentifier}`}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge label={vMeta.label} tone={vMeta.tone} showDot />
          {opMeta && <StatusBadge label={opMeta.label} tone={opMeta.tone} />}
        </div>

        {loading && (
          <p className="text-xs text-slate-600">Cargando detalles completos…</p>
        )}
        {error && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            No se pudieron cargar todos los detalles. Mostrando datos disponibles.
          </p>
        )}

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-600">Información del negocio</h3>
          {b.industry && (
            <Row icon={<Briefcase className="w-4 h-4" />} label="Industria" value={b.industry} />
          )}
          {b.address && (
            <Row icon={<MapPin className="w-4 h-4" />} label="Dirección" value={b.address} />
          )}
          {b.phone && (
            <Row icon={<Phone className="w-4 h-4" />} label="Teléfono" value={b.phone} />
          )}
          {b.latitude != null && b.longitude != null && (
            <Row
              icon={<Globe className="w-4 h-4" />}
              label="Coordenadas"
              value={`${b.latitude}, ${b.longitude}`}
              mono
            />
          )}
          {b.rejectionReason && (
            <div className="flex gap-2.5 p-3 bg-red-50 border border-red-200 rounded-xl">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-red-800 font-semibold">Motivo de rechazo</p>
                <p className="text-sm text-red-700">{b.rejectionReason}</p>
              </div>
            </div>
          )}
        </section>

        {b.users && b.users.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-600">
              Usuarios ({b.users.length})
            </h3>
            {b.users.map((u) => (
              <div
                key={u.id}
                className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 flex-shrink-0 text-xs font-bold">
                  {u.firstName?.[0]?.toUpperCase() ?? u.email[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  {(u.firstName || u.lastName) && (
                    <p className="text-sm text-slate-900 font-medium truncate">
                      {[u.firstName, u.lastName].filter(Boolean).join(' ')}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 truncate flex items-center gap-1">
                    <Mail className="w-3 h-3 flex-shrink-0" />
                    {u.email}
                  </p>
                </div>
                <StatusBadge label={roleLabel(u.role)} tone="slate" />
              </div>
            ))}
          </section>
        )}

        {b.fiscalData && Object.keys(b.fiscalData).length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-600">Datos fiscales</h3>
            {Object.entries(b.fiscalData).map(([key, val]) => (
              <Row
                key={key}
                icon={<Hash className="w-4 h-4" />}
                label={key}
                value={typeof val === 'object' ? JSON.stringify(val) : String(val ?? '—')}
                mono
              />
            ))}
          </section>
        )}

        <section className="space-y-2 pt-2 border-t border-slate-200">
          {b.createdAt && (
            <Row
              icon={<Calendar className="w-4 h-4" />}
              label="Registrado"
              value={new Date(b.createdAt).toLocaleString('es-PE', {
                dateStyle: 'long',
                timeStyle: 'short',
              })}
            />
          )}
          <Row icon={<User className="w-4 h-4" />} label="ID" value={b.id} mono />
        </section>
      </div>
    </Modal>
  );
};

const Proveedores: React.FC = () => {
  const [showDeleted, setShowDeleted] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [detailBusiness, setDetailBusiness] = useState<Business | null>(null);

  const fetcher = useCallback(
    () => businessService.getBusinesses(showDeleted ? { deleted: 'true' } : undefined),
    [showDeleted],
  );
  const { data, loading, error, refetch } = useApiResource<Business[]>(fetcher);

  const businesses: Business[] =
    data && data.length > 0 ? data : ENABLE_MOCKS && !showDeleted ? MOCK_BUSINESSES : [];

  const isEmpty = !loading && !error && businesses.length === 0;

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    setActionError(null);
    try {
      if (confirmAction.type === 'delete') {
        await businessService.deleteBusinessAsAdmin(confirmAction.business.id);
      } else {
        await businessService.restoreBusiness(confirmAction.business.id);
      }
      setConfirmAction(null);
      await refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Ocurrió un error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout
      title="Negocios registrados"
      subtitle="Licorerías, bodegas y tiendas activas en la plataforma"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDeleted(false)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border min-h-[40px] ${
                !showDeleted
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Activos
            </button>
            <button
              type="button"
              onClick={() => setShowDeleted(true)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border min-h-[40px] ${
                showDeleted
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Eliminados
            </button>
          </div>
          <span className="text-sm text-slate-600 tabular-nums">
            {businesses.length} negocio{businesses.length !== 1 ? 's' : ''}
          </span>
        </div>

        <AsyncSection
          loading={loading}
          error={error}
          onRetry={refetch}
          isEmpty={isEmpty}
          emptyMessage={
            showDeleted
              ? 'No hay negocios eliminados.'
              : 'No hay negocios registrados todavía.'
          }
          loadingMessage="Cargando negocios…"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {businesses.map((b) => {
              const vMeta = getVerificationMeta(b.verificationStatus);
              return (
                <div
                  key={b.id}
                  className={`bg-white border rounded-2xl p-5 shadow-sm flex flex-col ${
                    showDeleted ? 'border-red-200 bg-red-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900 truncate">
                        {b.companyName}
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                        {b.businessIdentifier}
                      </p>
                    </div>
                    {showDeleted ? (
                      <StatusBadge label="Eliminado" tone="red" />
                    ) : (
                      <StatusBadge label={vMeta.label} tone={vMeta.tone} showDot />
                    )}
                  </div>

                  <div className="space-y-1.5 mb-4 pb-4 border-b border-slate-200 text-sm text-slate-700 flex-1">
                    {b.industry && (
                      <p className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        <span>{b.industry}</span>
                      </p>
                    )}
                    {b.address && (
                      <p className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        <span className="truncate">{b.address}</span>
                      </p>
                    )}
                    {b.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        <span>{b.phone}</span>
                      </p>
                    )}
                    {b.users?.[0]?.email && (
                      <p className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        <span className="truncate">{b.users[0].email}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailBusiness(b)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl font-medium text-sm min-h-[40px]"
                    >
                      <Eye className="w-4 h-4 text-slate-600" aria-hidden="true" />
                      <span>Ver detalles</span>
                    </button>
                    {!showDeleted ? (
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'delete', business: b })}
                        aria-label={`Eliminar ${b.companyName}`}
                        className="inline-flex items-center justify-center px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl min-h-[40px]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'restore', business: b })}
                        aria-label={`Restaurar ${b.companyName}`}
                        className="inline-flex items-center justify-center px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl min-h-[40px]"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </AsyncSection>
      </div>

      {detailBusiness && (
        <DetailModal
          businessId={detailBusiness.id}
          snapshot={detailBusiness}
          onClose={() => setDetailBusiness(null)}
        />
      )}

      <Modal
        open={!!confirmAction}
        onClose={() => {
          setConfirmAction(null);
          setActionError(null);
        }}
        title={confirmAction?.type === 'delete' ? 'Eliminar negocio' : 'Restaurar negocio'}
        subtitle={confirmAction?.business.companyName}
        maxWidthClass="max-w-md"
      >
        {confirmAction && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              {confirmAction.type === 'delete'
                ? 'Esto desactivará el negocio y todos sus usuarios. Sus productos dejarán de ser visibles. Podrás restaurarlo desde la pestaña "Eliminados".'
                : 'El negocio y sus usuarios volverán al estado PENDIENTE y deberán ser re-aprobados por un administrador.'}
            </p>

            {actionError && (
              <p className="text-red-800 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {actionError}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmAction(null);
                  setActionError(null);
                }}
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl font-medium text-sm min-h-[44px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={actionLoading}
                className={`flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm text-white disabled:opacity-50 min-h-[44px] ${
                  confirmAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {actionLoading
                  ? 'Procesando…'
                  : confirmAction.type === 'delete'
                  ? 'Sí, eliminar'
                  : 'Sí, restaurar'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
};

export default Proveedores;
