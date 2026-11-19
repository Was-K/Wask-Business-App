import React, { useState } from 'react';
import { CheckCircle, XCircle, ChevronDown } from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';

export interface Request {
  id: string;
  provider: string;
  product: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
  quantity: number;
}

interface RequestTableProps {
  requests?: Request[];
}

const DEFAULT_REQUESTS: Request[] = [
  {
    id: 'REQ-001',
    provider: 'Licorería Demo Wask',
    product: 'Cerveza Pilsen 630ml',
    date: '2026-11-10',
    status: 'pending',
    quantity: 24,
  },
  {
    id: 'REQ-002',
    provider: 'Licorería El Tambo Peruano',
    product: 'Pisco Quebranta 750ml',
    date: '2026-11-09',
    status: 'approved',
    quantity: 12,
  },
];

export const RequestTable: React.FC<RequestTableProps> = ({
  requests = DEFAULT_REQUESTS,
}) => {
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [localRequests, setLocalRequests] = useState<Request[]>(requests);

  const handleApprove = (id: string) => {
    setLocalRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status: 'approved' as const } : req)),
    );
  };

  const handleReject = (id: string) => {
    setLocalRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status: 'rejected' as const } : req)),
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
        <h2 className="text-base font-semibold text-slate-900">Solicitudes Recientes</h2>
        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
          {localRequests.length} solicitudes registradas
        </p>
      </div>

      <div tabIndex={0} role="region" aria-label="Solicitudes recientes" className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {['ID', 'Proveedor', 'Producto', 'Fecha', 'Cantidad', 'Estado', 'Acciones'].map(
                (h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold text-slate-600 whitespace-nowrap"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {localRequests.map((request) => (
              <React.Fragment key={request.id}>
                <tr className="hover:bg-slate-50">
                  <td className="px-4 py-3.5 text-sm font-mono font-semibold text-slate-800 tabular-nums">
                    {request.id}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-700">{request.provider}</td>
                  <td className="px-4 py-3.5 text-sm text-slate-700">{request.product}</td>
                  <td className="px-4 py-3.5 text-sm text-slate-600 tabular-nums">
                    {new Date(request.date).toLocaleDateString('es-PE')}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-800 tabular-nums">
                    <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-full text-xs font-semibold">
                      {request.quantity}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge
                      label={
                        request.status === 'pending'
                          ? 'Pendiente'
                          : request.status === 'approved'
                          ? 'Aprobado'
                          : 'Rechazado'
                      }
                      tone={
                        request.status === 'approved'
                          ? 'emerald'
                          : request.status === 'rejected'
                          ? 'red'
                          : 'amber'
                      }
                      showDot
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRow(expandedRow === request.id ? null : request.id)
                      }
                      aria-label={`Expandir ${request.id}`}
                      aria-expanded={expandedRow === request.id}
                      className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-900 min-h-[38px] min-w-[38px] inline-flex items-center justify-center"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          expandedRow === request.id ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </td>
                </tr>

                {expandedRow === request.id && (
                  <tr className="bg-slate-50/70">
                    <td colSpan={7} className="px-5 py-4">
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-xs text-slate-600">Proveedor</p>
                            <p className="font-medium text-slate-900">{request.provider}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Producto</p>
                            <p className="font-medium text-slate-900">{request.product}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Cantidad</p>
                            <p className="font-medium text-slate-900 tabular-nums">
                              {request.quantity}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Fecha</p>
                            <p className="font-medium text-slate-900 tabular-nums">
                              {new Date(request.date).toLocaleDateString('es-PE')}
                            </p>
                          </div>
                        </div>

                        {request.status === 'pending' && (
                          <div className="flex flex-wrap gap-3 pt-3 border-t border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleApprove(request.id)}
                              className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-sm font-semibold inline-flex items-center gap-2 min-h-[40px]"
                            >
                              <CheckCircle className="w-4 h-4" aria-hidden="true" />
                              Aprobar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(request.id)}
                              className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 rounded-xl text-sm font-semibold inline-flex items-center gap-2 min-h-[40px]"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                              Rechazar
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
