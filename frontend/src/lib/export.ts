// ─────────────────────────────────────────────────────────────────────────────
// Export utilities — CSV, Excel, PDF-print
// ─────────────────────────────────────────────────────────────────────────────
import * as XLSX from 'xlsx';

export type ExportRow = Record<string, string | number>;

/** Download as CSV (UTF-8 BOM for Arabic) */
export function exportCSV(rows: ExportRow[], filename: string) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, filename + '.csv');
}

/** Download as Excel (.xlsx) via SheetJS */
export function exportExcel(
  rows: ExportRow[],
  filename: string,
  sheetName = 'البيانات'
) {
  if (!rows.length) return;
  const ws = XLSX.utils.json_to_sheet(rows);
  // Auto column widths
  const colWidths = Object.keys(rows[0]).map((key) => ({
    wch: Math.max(
      key.length + 2,
      ...rows.map((r) => String(r[key] ?? '').length + 2)
    ),
  }));
  ws['!cols'] = colWidths;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename + '.xlsx');
}

/** Open a new window, render a styled Arabic table, and trigger print dialog */
export function printTableReport(opts: {
  title: string;
  subtitle?: string;
  dateRange: string;
  headers: string[];
  rows: (string | number)[][];
  summaryRows?: { label: string; value: string }[];
}) {
  const { title, subtitle = '', dateRange, headers, rows, summaryRows = [] } = opts;

  const theadHtml = `<tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr>`;
  const tbodyHtml = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
    .join('');
  const summaryHtml = summaryRows
    .map(
      (s) =>
        `<tr class="summary-row">
          <td colspan="${Math.max(headers.length - 1, 1)}" style="text-align:left;font-weight:normal;color:#6b7280">${s.label}</td>
          <td style="font-weight:800;font-size:15px;color:#0ea5e9">${s.value}</td>
        </tr>`
    )
    .join('');

  const win = window.open('', '_blank', 'width=1000,height=750');
  if (!win) return;

  win.document.write(`<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', Tahoma, 'Arial Unicode MS', Arial, sans-serif;
      padding: 32px 40px;
      color: #1e293b;
      background: #fff;
      font-size: 13px;
    }
    .header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      border-bottom: 3px solid #0ea5e9;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .header h1 { font-size: 22px; font-weight: 800; color: #0f172a; }
    .header .brand { font-size: 20px; font-weight: 900; color: #0ea5e9; }
    .meta { font-size: 12px; color: #64748b; margin-top: 5px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th {
      background: #f1f5f9;
      text-align: right;
      padding: 9px 12px;
      font-weight: 700;
      border: 1px solid #e2e8f0;
      color: #0f172a;
      font-size: 12px;
    }
    td {
      text-align: right;
      padding: 8px 12px;
      border: 1px solid #e2e8f0;
      color: #1e293b;
    }
    tr:nth-child(even) td { background: #f8fafc; }
    .summary-row td { background: #f0f9ff !important; border-top: 2px solid #bae6fd; }
    .footer {
      margin-top: 28px;
      font-size: 11px;
      color: #94a3b8;
      text-align: center;
      border-top: 1px solid #e2e8f0;
      padding-top: 12px;
    }
    @media print {
      body { padding: 12px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${title}</h1>
      ${subtitle ? `<p class="meta">${subtitle}</p>` : ''}
      <p class="meta">
        📅 الفترة: <strong>${dateRange}</strong>
        &nbsp;&nbsp;|&nbsp;&nbsp;
        🖨️ طُبع في: <strong>${new Date().toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}</strong>
      </p>
    </div>
    <div class="brand">SUBRIVE</div>
  </div>
  <table>
    <thead>${theadHtml}</thead>
    <tbody>
      ${tbodyHtml}
      ${summaryHtml}
    </tbody>
  </table>
  <div class="footer">
    تم إنشاء هذا التقرير تلقائياً بواسطة منصة SUBRIVE لإدارة الأندية الرياضية
  </div>
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 500); };
  <\/script>
</body>
</html>`);
  win.document.close();
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
