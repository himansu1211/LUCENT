export function exportCsv(filename, headers, rows) {
  function safeCell(val) {
    let str = val === null || val === undefined ? '' : String(val);
    // Prevent spreadsheet apps from evaluating untrusted text as a formula.
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(str)) str = `'${str}`;
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  const lines = [headers.map(safeCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(safeCell).join(','));
  }

  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printHtmlDocument(title, bodyHtml) {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <link rel="stylesheet" href="styles/global.css">
  <link rel="stylesheet" href="styles/components.css">
  <link rel="stylesheet" href="styles/modules/modules.css">
  <style>
    body { background: #FFFFFF; padding: 24px; }
    .no-print { display: none !important; }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>
    window.addEventListener('load', () => { setTimeout(() => window.print(), 200); });
  </script>
</body>
</html>`);
  win.document.close();
}
