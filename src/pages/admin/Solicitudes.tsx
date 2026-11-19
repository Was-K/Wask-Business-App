import React, { useCallback, useState } from 'react';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AsyncSection } from '../../components/AsyncSection';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getVerificationMeta } from '../../utils/statusMeta';
import { useApiResource } from '../../hooks/useApiResource';
import { businessService } from '../../services/businessService';
import { ENABLE_MOCKS } from '../../services/env';
import { formatDatePE } from '../../utils/formatters';
import type { Business } from '../../types/api';

const MOCK_BUSINESSES: Business[] = [
  {
    id: 'mock-1',
    companyName: 'Licorería Los Andes',
    businessIdentifier: 'RUC-20100001',
    industry: 'Licorería',
    address: 'Av. Arequipa 123',
    phone: '+51 987 654 321',
    verificationStatus: 'PENDING',
    createdAt: new Date().toISOString(),
  },
];

const Solicitudes: React.FC = () => {
  const fetcher = useCallback(() => businessService.getBusinesses(), []);
  const { data, loading, error, refetch } = useApiResource<Business[]>(fetcher);

  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const businesses: Business[] =
    data && data.length > 0 ? data : ENABLE_MOCKS ? MOCK_BUSINESSES : [];

  const isEmpty = !loading && !error && businesses.length === 0;

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    try {
      await businessService.approveBusiness(id);
      await refetch();
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectTarget) return;
    setActionLoading(true);
    try {
      await businessService.rejectBusiness(
        rejectTarget,
        rejectReason || 'Rechazado por el administrador',
      );
      setRejectTarget(null);
      setRejectReason('');
      await refetch();
    } finally {
      setActionLoading(false);
    }
  };

  const columns: DataTableColumn<Business>[] = [
    {
      key: 'company',
      header: 'Negocio',
      render: (b) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-slate-900">{b.companyName}</p>
          {b.users?.[0]?.email && (
            <p className="text-xs text-slate-600 mt-0.5">{b.users[0].email}</p>
          )}
        </div>
      ),
    },
    {
      key: 'ruc',
      header: 'Identificador',
      render: (b) => (
        <span className="font-mono text-xs text-slate-700 tabular-nums">
          {b.businessIdentifier}
        </span>
      ),
    },
    {
      key: 'industry',
      header: 'Rubro',
      render: (b) => <span className="text-slate-700">{b.industry ?? '—'}</span>,
    },
    {
      key: 'address',
      header: 'Dirección',
      render: (b) => (
        <span className="text-slate-600 max-w-[190px] block truncate">
          {b.address ?? '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (b) => {
        const meta = getVerificationMeta(b.verificationStatus);
        return (
          <div>
            <StatusBadge label={meta.label} tone={meta.tone} showDot />
            {b.verificationStatus === 'REJECTED' && b.rejectionReason && (
              <p className="text-xs text-red-700 mt-1 max-w-[160px] truncate">
                {b.rejectionReason}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'date',
      header: 'Registrado',
      render: (b) => (
        <span className="text-xs text-slate-600 tabular-nums">
          {formatDatePE(b.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (b) => (
        <div className="flex items-center justify-end gap-2">
          {b.verificationStatus !== 'VERIFIED' && (
            <button
              type="button"
              onClick={() => void handleApprove(b.id)}
              disabled={actionLoading}
              className="inline-flex items-center gap-1 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold min-h-[38px] disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Aprobar</span>
            </button>
          )}
          {b.verificationStatus !== 'REJECTED' && (
            <button
              type="button"
              onClick={() => setRejectTarget(b.id)}
              disabled={actionLoading}
              className="inline-flex items-center gap-1 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 rounded-xl text-xs font-semibold min-h-[38px] disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rechazar</span>
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Solicitudes de Negocios"
      subtitle="Aprueba o rechaza registros de licorerías y bodegas"
    >
      <AsyncSection
        loading={loading}
        error={error}
        onRetry={refetch}
        isEmpty={isEmpty}
        emptyMessage="No hay solicitudes registradas."
        loadingMessage="Cargando solicitudes…"
      >
        <DataTable
          title="Solicitudes de negocios"
          subtitle={`${businesses.length} registrada${businesses.length !== 1 ? 's' : ''}`}
          ariaLabel="Solicitudes de negocios"
          columns={columns}
          data={businesses}
          rowKey={(b) => b.id}
        />
      </AsyncSection>

      <Modal
        open={!!rejectTarget}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason('');
        }}
        title="Rechazar solicitud"
        subtitle="Indica el motivo del rechazo para el propietario"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" aria-hidden="true" />
            <p>El comercio recibirá este motivo y no podrá iniciar sesión hasta corregir su registro.</p>
          </div>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Motivo del rechazo (opcional)"
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600 resize-none"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason('');
              }}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium min-h-[44px]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleRejectConfirm}
              disabled={actionLoading}
              className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50 min-h-[44px]"
            >
              {actionLoading ? 'Rechazando…' : 'Confirmar rechazo'}
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
};

export default Solicitudes;
