import { formatCurrencyPEN } from './formatters';

export type ReportKind = 'Ventas' | 'Inventario' | 'Pedidos';

export interface ReportKpiSummary {
  label: string;
  value: string;
}

export interface PrintableReportPayload {
  title: string;
  kind: ReportKind;
  companyName: string;
  ruc: string;
  generatedAt: string;
  kpis: ReportKpiSummary[];
  headers: string[];
  rows: Array<Array<string | number>>;
  subtotalAmount?: number;
  igvAmount?: number;
  totalAmount?: number;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function computeIgvBreakdown(total: number): {
  subtotal: number;
  igv: number;
  total: number;
} {
  const safeTotal = Number.isFinite(total) ? total : 0;
  const subtotal = Number((safeTotal / 1.18).toFixed(2));
  const igv = Number((safeTotal - subtotal).toFixed(2));
  return { subtotal, igv, total: Number(safeTotal.toFixed(2)) };
}

export function downloadExcelCsv(report: PrintableReportPayload): string {
  const lines: string[] = [];

  lines.push(['WASK BUSINESS — REPORTE OPERATIVO', report.title].map(escapeCsvCell).join(';'));
  lines.push(['Tipo de reporte', report.kind].map(escapeCsvCell).join(';'));
  lines.push(['Empresa / Razón Social', report.companyName].map(escapeCsvCell).join(';'));
  lines.push(['RUC / Identificador', report.ruc].map(escapeCsvCell).join(';'));
  lines.push(['Fecha de emisión', report.generatedAt].map(escapeCsvCell).join(';'));
  lines.push(['Moneda', 'Soles (PEN - S/)'].map(escapeCsvCell).join(';'));
  lines.push(['IGV Referencial', '18%'].map(escapeCsvCell).join(';'));
  lines.push('');

  if (report.kpis.length > 0) {
    lines.push(['Indicador', 'Valor'].map(escapeCsvCell).join(';'));
    for (const kpi of report.kpis) {
      lines.push([kpi.label, kpi.value].map(escapeCsvCell).join(';'));
    }
    lines.push('');
  }

  lines.push(report.headers.map(escapeCsvCell).join(';'));
  for (const row of report.rows) {
    lines.push(row.map(escapeCsvCell).join(';'));
  }

  if (typeof report.totalAmount === 'number') {
    const breakdown = computeIgvBreakdown(report.totalAmount);
    const subtotal = report.subtotalAmount ?? breakdown.subtotal;
    const igv = report.igvAmount ?? breakdown.igv;
    lines.push('');
    lines.push(['Base Imponible (sin IGV)', formatCurrencyPEN(subtotal)].map(escapeCsvCell).join(';'));
    lines.push(['IGV (18%)', formatCurrencyPEN(igv)].map(escapeCsvCell).join(';'));
    lines.push(['Total General (S/)', formatCurrencyPEN(report.totalAmount)].map(escapeCsvCell).join(';'));
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateSlug = new Date().toISOString().slice(0, 10);
  const filename = `wask-reporte-${report.kind.toLowerCase()}-${dateSlug}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}

export function downloadPrintableHtmlSheet(report: PrintableReportPayload): string {
  const escapeHtml = (input: string | number) =>
    String(input ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const kpiCards = report.kpis
    .map(
      (k) =>
        `<div class="kpi"><div class="kpi-label">${escapeHtml(k.label)}</div><div class="kpi-value">${escapeHtml(k.value)}</div></div>`,
    )
    .join('');

  const tableHead = report.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const tableRows = report.rows
    .map(
      (r) =>
        `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`,
    )
    .join('');

  const totalsBlock =
    typeof report.totalAmount === 'number'
      ? (() => {
          const breakdown = computeIgvBreakdown(report.totalAmount);
          const sub = report.subtotalAmount ?? breakdown.subtotal;
          const igv = report.igvAmount ?? breakdown.igv;
          return `
            <div class="totals">
              <div><span>Base Imponible (sin IGV):</span> <strong>${escapeHtml(formatCurrencyPEN(sub))}</strong></div>
              <div><span>IGV (18%):</span> <strong>${escapeHtml(formatCurrencyPEN(igv))}</strong></div>
              <div class="grand"><span>Total General (S/):</span> <strong>${escapeHtml(formatCurrencyPEN(report.totalAmount))}</strong></div>
            </div>`;
        })()
      : '';

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(report.title)} — Wask Business</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 32px; background: #fff; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { font-size: 13px; color: #475569; margin-bottom: 20px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; padding: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; }
  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 20px; }
  .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #fff; }
  .kpi-label { font-size: 11px; color: #475569; margin-bottom: 4px; }
  .kpi-value { font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
  th { background: #f8fafc; color: #334155; text-align: left; padding: 10px 12px; border-bottom: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; }
  td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-variant-numeric: tabular-nums; }
  .totals { margin-left: auto; max-width: 320px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; font-size: 13px; display: grid; gap: 6px; }
  .totals > div { display: flex; justify-content: space-between; }
  .totals .grand { border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 15px; }
  @media print { body { margin: 12px; } }
</style>
</head>
<body>
  <h1>${escapeHtml(report.title)}</h1>
  <div class="meta">
    <div><strong>Empresa:</strong> ${escapeHtml(report.companyName)}</div>
    <div><strong>RUC / ID:</strong> ${escapeHtml(report.ruc)}</div>
    <div><strong>Tipo:</strong> ${escapeHtml(report.kind)}</div>
    <div><strong>Emisión:</strong> ${escapeHtml(report.generatedAt)}</div>
  </div>
  ${kpiCards ? `<div class="kpis">${kpiCards}</div>` : ''}
  <table>
    <thead><tr>${tableHead}</tr></thead>
    <tbody>${tableRows || '<tr><td colspan="10">Sin registros en este período</td></tr>'}</tbody>
  </table>
  ${totalsBlock}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateSlug = new Date().toISOString().slice(0, 10);
  const filename = `wask-reporte-${report.kind.toLowerCase()}-${dateSlug}.html`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}
