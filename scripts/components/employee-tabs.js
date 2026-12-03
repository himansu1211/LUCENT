import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatCurrency, formatDate, readFileAsDataUrl, todayISO } from '../utils/dom.js';
import { calculateSalaryTotals } from '../utils/calculations.js';
import { renderBadge } from './badge.js';
import { showToast } from './toast.js';

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function renderEmployeeAttendanceTab(mount, { employeeType, person, state, onRefresh }) {
  const attList = (state.employeeAttendance || []).filter(
    (a) => a.employeeType === employeeType && a.employeeId === person.id
  );
  const leaves = person.leaveRecords || [];

  let attRows = '<tr><td colspan="3" class="text-muted">No attendance records logged yet.</td></tr>';
  if (attList.length > 0) {
    attRows = attList
      .map(
        (r) =>
          `<tr><td>${formatDate(r.date)}</td><td>${renderBadge(r.status)}</td><td>${escapeHtml(r.notes || '—')}</td></tr>`
      )
      .join('');
  }

  let leaveRows = '<tr><td colspan="4" class="text-muted">No leave records logged.</td></tr>';
  if (leaves.length > 0) {
    leaveRows = leaves
      .map(
        (l) =>
          `<tr><td>${formatDate(l.startDate)} – ${formatDate(l.endDate)}</td><td>${escapeHtml(l.leaveType || 'Leave')}</td><td>${escapeHtml(l.reason)}</td><td>${renderBadge(l.status)}</td></tr>`
      )
      .join('');
  }

  mount.innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Attendance Log (${attList.length})</h3></div>
        <div class="card-body">
          <form id="emp-att-form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
            <input type="date" name="date" class="form-control" style="width:auto" value="${todayISO()}" required aria-label="Attendance date">
            <div class="att-toggle-group" role="group" aria-label="Attendance status">
              <button type="button" class="att-toggle-btn is-present" data-emp-att="present" data-att-val="present">Present</button>
              <button type="button" class="att-toggle-btn" data-emp-att="absent" data-att-val="absent">Absent</button>
              <button type="button" class="att-toggle-btn" data-emp-att="late" data-att-val="late">Late</button>
              <button type="button" class="att-toggle-btn" data-emp-att="leave" data-att-val="leave">Leave</button>
            </div>
            <input type="hidden" name="status" value="present">
            <input type="text" name="notes" class="form-control" style="flex:1;min-width:120px" placeholder="Note (optional)" aria-label="Notes">
            <button type="submit" class="btn btn-primary btn-sm">Mark</button>
          </form>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Date</th><th>Status</th><th>Notes</th></tr></thead>
              <tbody>${attRows}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Leave Records (${leaves.length})</h3></div>
        <div class="card-body">
          <form id="emp-leave-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
            <input type="date" name="startDate" class="form-control" style="width:auto" value="${todayISO()}" required aria-label="Leave start">
            <input type="date" name="endDate" class="form-control" style="width:auto" value="${todayISO()}" required aria-label="Leave end">
            <select name="leaveType" class="form-control" style="width:auto" aria-label="Leave type">
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Academic / Duty">Academic / Duty</option>
            </select>
            <input type="text" name="reason" class="form-control" style="flex:1;min-width:140px" placeholder="Leave reason..." required aria-label="Leave reason">
            <button type="submit" class="btn btn-secondary btn-sm">Log Leave</button>
          </form>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Dates</th><th>Type</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>${leaveRows}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  const attBtns = mount.querySelectorAll('[data-emp-att]');
  attBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.empAtt;
      mount.querySelector('#emp-att-form input[name="status"]').value = val;
      attBtns.forEach((b) => {
        b.className = 'att-toggle-btn' + (b.dataset.empAtt === val ? ` is-${val}` : '');
      });
    });
  });

  mount.querySelector('#emp-att-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    erpService.markEmployeeAttendance({
      employeeType,
      employeeId: person.id,
      date: fd.get('date'),
      status: fd.get('status'),
      notes: String(fd.get('notes') || '').trim()
    });
    showToast('Attendance updated.', 'success');
    onRefresh();
  });

  mount.querySelector('#emp-leave-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    erpService.logEmployeeLeave({
      employeeType,
      employeeId: person.id,
      startDate: fd.get('startDate'),
      endDate: fd.get('endDate'),
      leaveType: fd.get('leaveType'),
      reason: String(fd.get('reason') || '').trim()
    });
    showToast('Leave record saved.', 'success');
    onRefresh();
  });
}

export function renderEmployeePayrollTab(mount, { employeeType, person, state }) {
  const cur = state.settings.payrollRules.currencySymbol;
  const salStruct = state.salaryStructures.find(
    (x) => x.employeeType === employeeType && x.employeeId === person.id
  );
  const totals = salStruct ? calculateSalaryTotals(salStruct) : null;
  const records = state.payrollRecords.filter(
    (r) => r.employeeType === employeeType && r.employeeId === person.id
  );

  let structHtml = '<p class="text-muted">No salary structure configured yet. Configure it in Payroll &amp; Salary.</p>';
  if (totals) {
    structHtml = `
      <div class="kv-grid">
        <div class="kv-item"><span class="kv-label">Basic Salary</span><span class="kv-value">${formatCurrency(totals.basic, cur)}</span></div>
        <div class="kv-item"><span class="kv-label">Total Allowances</span><span class="kv-value">${formatCurrency(totals.totalAllowances, cur)}</span></div>
        <div class="kv-item"><span class="kv-label">Total Deductions</span><span class="kv-value">${formatCurrency(totals.totalDeductions, cur)}</span></div>
        <div class="kv-item"><span class="kv-label">Net Monthly Salary</span><span class="kv-value"><strong>${formatCurrency(totals.netSalary, cur)}</strong></span></div>
      </div>`;
  }

  let historyRows = '<tr><td colspan="5" class="text-muted">No monthly payroll runs recorded yet.</td></tr>';
  if (records.length > 0) {
    historyRows = records
      .map(
        (r) => `
        <tr>
          <td>${monthNames[(r.month || 1) - 1]} ${r.year}</td>
          <td>${formatCurrency(r.basicSalary, cur)}</td>
          <td><strong>${formatCurrency(r.netSalary, cur)}</strong></td>
          <td>${renderBadge(r.status)}</td>
          <td>${r.paymentDate ? formatDate(r.paymentDate) : '—'}</td>
        </tr>`
      )
      .join('');
  }

  mount.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <h3 class="card-title">Salary Structure</h3>
        <a href="#/payroll" class="btn btn-secondary btn-xs">Open Payroll Module</a>
      </div>
      <div class="card-body">${structHtml}</div>
    </div>
    <div class="card">
      <div class="card-header"><h3 class="card-title">Salary Payment History (${records.length})</h3></div>
      <div class="card-body">
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Month / Year</th><th>Basic</th><th>Net Salary</th><th>Status</th><th>Paid Date</th></tr></thead>
            <tbody>${historyRows}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

export function renderEmployeeDocumentsTab(mount, { employeeType, person, onRefresh }) {
  const docs = person.documents || [];

  let rowsHtml = '<tr><td colspan="4" class="text-muted">No documents attached yet.</td></tr>';
  if (docs.length > 0) {
    rowsHtml = docs
      .map(
        (d) => `
        <tr>
          <td><strong>${escapeHtml(d.title)}</strong><div class="text-muted" style="font-size:0.75rem">${escapeHtml(d.fileName)}</div></td>
          <td><span class="badge badge-neutral">${escapeHtml(d.docType || 'Document')}</span></td>
          <td>${formatDate(d.uploadedAt)}</td>
          <td class="text-right"><button type="button" class="btn btn-ghost btn-xs" data-del-edoc="${d.id}">Remove</button></td>
        </tr>`
      )
      .join('');
  }

  mount.innerHTML = `
    <div class="card">
      <div class="card-header"><h3 class="card-title">Employee Documents (${docs.length})</h3></div>
      <div class="card-body">
        <form id="emp-doc-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
          <input type="text" name="title" class="form-control" style="flex:1;min-width:160px" placeholder="Document title (e.g. Appointment Letter)" required aria-label="Document title">
          <select name="docType" class="form-control" style="width:auto" aria-label="Document category">
            <option value="Appointment Letter">Appointment Letter</option>
            <option value="ID Proof">ID Proof</option>
            <option value="Qualification">Qualification</option>
            <option value="Other">Other</option>
          </select>
          <input type="file" name="file" class="form-control" style="width:auto" accept=".pdf,image/*,.doc,.docx" required aria-label="Select file">
          <button type="submit" class="btn btn-primary btn-sm">Upload</button>
        </form>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th class="text-right">Action</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  mount.querySelector('#emp-doc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const file = fd.get('file');
    if (!file || !file.name) return;
    const dataUrl = await readFileAsDataUrl(file);
    erpService.addEmployeeDocument({
      employeeType,
      employeeId: person.id,
      title: String(fd.get('title') || file.name).trim(),
      docType: fd.get('docType'),
      fileName: file.name,
      dataUrl
    });
    showToast('Document attached.', 'success');
    onRefresh();
  });

  mount.querySelectorAll('[data-del-edoc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      erpService.deleteEmployeeDocument({
        employeeType,
        employeeId: person.id,
        docId: btn.dataset.delEdoc
      });
      showToast('Document removed.', 'info');
      onRefresh();
    });
  });
}
