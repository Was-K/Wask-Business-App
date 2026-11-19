import React from 'react';
import { Download, Printer } from 'lucide-react';
import { Modal } from './Modal';
import {
  computeIgvBreakdown,
  downloadPrintableHtmlSheet,
  type PrintableReportPayload,
} from '../../utils/reportExport';
import { formatCurrencyPEN } from '../../utils/formatters';

interface PrintReportModalProps {
  report: PrintableReportPayload | null;
  onClose: () => void;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({ report, onClose }) => {
  if (!report) return null;

  const breakdown =
    typeof report.totalAmount === 'number'
      ? computeIgvBreakdown(report.totalAmount)
      : null;

  return (
    <Modal
      open={!!report}
      onClose={onClose}
      title={report.title}
      subtitle={`Vista de impresión PDF · ${report.companyName}`}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        <div className="no-print flex flex-wrap items-center justify-end gap-2.5 pb-3 border-b border-slate-200">
          <button
            type="button"
            onClick={() => downloadPrintableHtmlSheet(report)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 min-h-[42px]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Descargar hoja resumen (.html)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold min-h-[42px]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Imprimir / Guardar PDF
          </button>
        </div>

        <div id="wask-print-report" className="space-y-5 text-slate-900">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
            <div>
              <span className="text-slate-600">Empresa: </span>
              <span className="font-semibold text-slate-900">{report.companyName}</span>
            </div>
            <div>
              <span className="text-slate-600">RUC / Identificador: </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">{report.ruc}</span>
            </div>
            <div>
              <span className="text-slate-600">Tipo de reporte: </span>
              <span className="font-semibold text-slate-900">{report.kind}</span>
            </div>
            <div>
              <span className="text-slate-600">Fecha de emisión: </span>
              <span className="font-semibold text-slate-900 tabular-nums">{report.generatedAt}</span>
            </div>
          </div>

          {report.kpis.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {report.kpis.map((kpi, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white"
                >
                  <p className="text-xs text-slate-600">{kpi.label}</p>
                  <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">{kpi.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {report.headers.map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-xs font-semibold text-slate-600 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={report.headers.length}
                      className="px-4 py-8 text-center text-slate-600"
                    >
                      Sin registros para este reporte.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-2.5 text-slate-800 tabular-nums">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {breakdown && (
            <div className="sm:ml-auto sm:max-w-xs p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-600">Base imponible (sin IGV)</span>
                <span className="font-medium text-slate-900">
                  {formatCurrencyPEN(report.subtotalAmount ?? breakdown.subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">IGV (18%)</span>
                <span className="font-medium text-slate-900">
                  {formatCurrencyPEN(report.igvAmount ?? breakdown.igv)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-bold">
                <span>Total (S/)</span>
                <span>{formatCurrencyPEN(report.totalAmount)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
