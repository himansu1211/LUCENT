import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatCurrency, formatDate, refreshIcons, renderAvatar, todayISO } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { calculateSalaryTotals } from '../utils/calculations.js';
import { printHtmlDocument } from '../utils/export.js';
import { renderBadge } from '../components/badge.js';
import { renderEmptyState } from '../components/empty-state.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect } from '../components/form-field.js';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function renderPayroll(container) {
  let activeTab = 'register';
  const nowDate = new Date();
  let filterMonth = nowDate.getMonth() + 1;
  let filterYear = nowDate.getFullYear();
  let regSearch = '';
  let regType = '';
  let selectedPayId = null;

  function openStructureModal(empType, empId) {
    const s = store.getState();
    const emp = erpService.getPerson(empType, empId);
    const existing = s.salaryStructures.find((st) => st.employeeType === empType && st.employeeId === empId);
    const allowances = existing ? existing.allowances.map((x) => ({ ...x })) : [{ label: 'HRA', amount: 0 }];
    const deductions = existing ? existing.deductions.map((x) => ({ ...x })) : [{ label: 'Provident Fund', amount: 0 }];

    openModal({
      title: `Salary Structure — ${emp?.fullName || ''}`,
      size: 'lg',
      bodyHtml: `
        <form id="sal-struct-form" novalidate>
          <div class="form-grid" style="margin-bottom:16px">
            ${fieldInput({ name: 'basicSalary', label: 'Basic Salary', type: 'number', value: existing?.basicSalary ?? 0, required: true, attrs: 'min="0" step="100"' })}
            ${fieldInput({ name: 'effectiveFrom', label: 'Effective From', type: 'date', value: existing?.effectiveFrom || todayISO(), required: true })}
          </div>
          <div class="grid grid-2">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong>Allowances</strong>
                <button type="button" class="btn btn-secondary btn-xs" id="add-allow-btn">Add</button>
              </div>
              <div id="allow-list"></div>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong>Deductions</strong>
                <button type="button" class="btn btn-secondary btn-xs" id="add-ded-btn">Add</button>
              </div>
              <div id="ded-list"></div>
            </div>
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="sal-struct-form" class="btn btn-primary">Save Structure</button>`,
      onMount(overlay, close) {
        function drawList(listEl, arr, kind) {
          let html = '';
          arr.forEach((item, idx) => {
            html += `
              <div style="display:flex;gap:6px;margin-bottom:6px">
                <input type="text" class="form-control" data-k="${kind}" data-i="${idx}" data-f="label" value="${escapeHtml(item.label)}" placeholder="Label">
                <input type="number" class="form-control" style="max-width:110px" data-k="${kind}" data-i="${idx}" data-f="amount" value="${item.amount}" min="0">
                <button type="button" class="btn btn-ghost btn-xs" data-rm="${kind}" data-i="${idx}">×</button>
              </div>`;
          });
          listEl.innerHTML = html;

          listEl.querySelectorAll('input').forEach((inp) => {
            inp.addEventListener('change', (e) => {
              const target = e.target.dataset.k === 'allow' ? allowances : deductions;
              const i = Number(e.target.dataset.i);
              const f = e.target.dataset.f;
              target[i][f] = f === 'amount' ? Number(e.target.value) || 0 : e.target.value;
            });
          });
          listEl.querySelectorAll('[data-rm]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const target = btn.dataset.rm === 'allow' ? allowances : deductions;
              target.splice(Number(btn.dataset.i), 1);
              drawList(listEl, target, btn.dataset.rm);
            });
          });
        }

        const allowEl = overlay.querySelector('#allow-list');
        const dedEl = overlay.querySelector('#ded-list');
        drawList(allowEl, allowances, 'allow');
        drawList(dedEl, deductions, 'ded');

        overlay.querySelector('#add-allow-btn').addEventListener('click', () => {
          allowances.push({ label: 'Allowance', amount: 0 });
          drawList(allowEl, allowances, 'allow');
        });
        overlay.querySelector('#add-ded-btn').addEventListener('click', () => {
          deductions.push({ label: 'Deduction', amount: 0 });
          drawList(dedEl, deductions, 'ded');
        });

        overlay.querySelector('#sal-struct-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, {
            basicSalary: { required: true, min: 0, label: 'Basic Salary' },
            effectiveFrom: { required: true, label: 'Effective From' }
          });
          if (!res.valid) return;
          erpService.saveSalaryStructure({
            employeeType: empType,
            employeeId: empId,
            basicSalary: Number(res.data.basicSalary),
            effectiveFrom: res.data.effectiveFrom,
            allowances: allowances.filter((a) => a.label.trim()),
            deductions: deductions.filter((d) => d.label.trim())
          });
          close();
          showToast('Salary structure saved.', 'success');
          render();
        });
      }
    });
  }

  function openPaymentModal(record) {
    const emp = erpService.getPerson(record.employeeType, record.employeeId);
    openModal({
      title: `Update Payment — ${emp?.fullName || ''} (${months[record.month - 1]} ${record.year})`,
      size: 'sm',
      bodyHtml: `
        <form id="pay-status-form" novalidate>
          <div class="form-grid">
            ${fieldSelect({
              name: 'status',
              label: 'Payroll Lifecycle Status (This Month Only)',
              value: record.status,
              required: true,
              options: [
                { value: 'draft', label: 'Draft' },
                { value: 'reviewed', label: 'Reviewed' },
                { value: 'approved', label: 'Approved' },
                { value: 'paid', label: 'Paid (Simulated)' },
                { value: 'pending', label: 'Pending' }
              ],
              spanFull: true
            })}
            ${fieldInput({ name: 'paymentDate', label: 'Payment Date', type: 'date', value: record.paymentDate || todayISO() })}
            ${fieldSelect({
              name: 'paymentMethod',
              label: 'Payment Method',
              value: record.paymentMethod || 'Bank Transfer (NEFT)',
              options: [
                { value: 'Bank Transfer (NEFT)', label: 'Bank Transfer (NEFT)' },
                { value: 'Cheque', label: 'Cheque' },
                { value: 'Cash', label: 'Cash' }
              ]
            })}
            ${fieldInput({ name: 'transactionRef', label: 'Transaction Reference', value: record.transactionRef || '', placeholder: 'e.g. NEFT-2026-001', spanFull: true })}
            ${fieldInput({ name: 'notes', label: 'Notes', value: record.notes || '', spanFull: true })}
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="pay-status-form" class="btn btn-primary">Save Record</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#pay-status-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const status = fd.get('status');
          erpService.upsertPayrollRecord({
            ...record,
            status,
            paymentDate: status === 'paid' ? fd.get('paymentDate') || todayISO() : '',
            paymentMethod: fd.get('paymentMethod'),
            transactionRef: fd.get('transactionRef'),
            notes: fd.get('notes')
          });
          close();
          showToast(`Updated ${months[record.month - 1]} ${record.year} payroll status to ${status}.`, 'success');
          render();
        });
      }
    });
  }

  function openSalarySlipModal(record) {
    const s = store.getState();
    const emp = erpService.getPerson(record.employeeType, record.employeeId);
    const struct = s.salaryStructures.find((st) => st.employeeType === record.employeeType && st.employeeId === record.employeeId);
    const cur = s.settings.payrollRules.currencySymbol;
    const inst = s.institution;

    let itemRows = `<tr><td>Basic Salary</td><td class="text-right">${formatCurrency(record.basicSalary, cur)}</td></tr>`;
    for (const a of struct?.allowances || []) {
      itemRows += `<tr><td>Allowance: ${escapeHtml(a.label)}</td><td class="text-right">+ ${formatCurrency(a.amount, cur)}</td></tr>`;
    }
    for (const d of struct?.deductions || []) {
      itemRows += `<tr><td>Deduction: ${escapeHtml(d.label)}</td><td class="text-right">- ${formatCurrency(d.amount, cur)}</td></tr>`;
    }
    itemRows += `<tr><td><strong>Net Payable Salary</strong></td><td class="text-right"><strong>${formatCurrency(record.netSalary, cur)}</strong></td></tr>`;

    const payDateText = record.paymentDate ? formatDate(record.paymentDate) : 'Pending';
    const refText = record.transactionRef ? `(${escapeHtml(record.transactionRef)})` : '';

    const slipHtml = `
      <div class="doc-sheet" id="printable-slip">
        <div class="doc-sheet-header">
          <div>
            <h2 style="margin:0">${escapeHtml(inst.name)}</h2>
            <div class="text-secondary" style="font-size:0.8125rem">${escapeHtml(inst.address || '')}</div>
            <div class="doc-sheet-title">Salary Slip — ${months[record.month - 1]} ${record.year}</div>
          </div>
          <div class="text-right">${renderBadge(record.status)}</div>
        </div>
        <div class="kv-grid" style="margin-bottom:16px">
          <div class="kv-item"><span class="kv-label">Employee</span><span class="kv-value">${escapeHtml(emp?.fullName || 'Unknown')}</span></div>
          <div class="kv-item"><span class="kv-label">Employee Code</span><span class="kv-value mono">${escapeHtml(emp?.code || '—')}</span></div>
          <div class="kv-item"><span class="kv-label">Category</span><span class="kv-value">${escapeHtml(record.employeeType.toUpperCase())}</span></div>
          <div class="kv-item"><span class="kv-label">Payment Date / Ref</span><span class="kv-value">${payDateText} ${refText}</span></div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Earnings / Deductions Component</th><th class="text-right">Amount</th></tr></thead>
            <tbody>${itemRows}</tbody>
          </table>
        </div>
        <div class="doc-sheet-footer">
          <span>Phase 1 Simulation — No actual financial transaction processed</span>
          <span>Authorized Signatory</span>
        </div>
      </div>
    `;

    openModal({
      title: `Salary Slip — ${emp?.fullName || ''}`,
      size: 'lg',
      bodyHtml: slipHtml,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Close</button><button type="button" class="btn btn-primary" id="slip-print-btn">Print Salary Slip</button>`,
      onMount(overlay) {
        overlay.querySelector('#slip-print-btn').addEventListener('click', () => {
          printHtmlDocument(`Salary Slip — ${emp?.fullName || ''}`, overlay.querySelector('#printable-slip').outerHTML);
        });
      }
    });
  }

  function showRegisterTab(mount, s) {
    const cur = s.settings.payrollRules.currencySymbol;
    const allMonthRecords = s.payrollRecords.filter((r) => Number(r.month) === Number(filterMonth) && Number(r.year) === Number(filterYear));

    let paidSum = 0;
    let pendingSum = 0;
    for (const r of allMonthRecords) {
      if (r.status === 'paid') paidSum += r.netSalary;
      else pendingSum += r.netSalary;
    }

    const monthRecords = allMonthRecords.filter((r) => {
      if (regType && r.employeeType !== regType) return false;
      if (regSearch.trim()) {
        const emp = erpService.getPerson(r.employeeType, r.employeeId);
        const q = regSearch.trim().toLowerCase();
        const hay = `${emp?.fullName || ''} ${emp?.code || ''} ${r.employeeType} ${r.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (monthRecords.length > 0 && (!selectedPayId || !monthRecords.some((r) => r.id === selectedPayId))) {
      selectedPayId = monthRecords[0].id;
    } else if (monthRecords.length === 0) {
      selectedPayId = null;
    }

    let monthOpts = '';
    months.forEach((m, idx) => {
      monthOpts += `<option value="${idx + 1}" ${Number(filterMonth) === idx + 1 ? 'selected' : ''}>${m}</option>`;
    });

    let contentHtml = '';
    if (monthRecords.length === 0) {
      contentHtml = renderEmptyState({
        icon: 'wallet',
        title: `No Payroll Records for ${months[filterMonth - 1]} ${filterYear}`,
        description: 'Configure employee salary structures and click "Generate Cycle From Structures" or adjust your search/type filter.'
      });
    } else {
      let rowsHtml = '';
      for (const r of monthRecords) {
        const emp = erpService.getPerson(r.employeeType, r.employeeId);
        const isSel = r.id === selectedPayId;
        rowsHtml += `
          <tr data-pay-select="${r.id}" style="cursor:pointer;${isSel ? 'background:var(--color-pale-teal)' : ''}">
            <td><strong>${escapeHtml(emp?.fullName || 'Unknown')}</strong><div class="mono text-muted" style="font-size:0.75rem">${escapeHtml(emp?.code || '')}</div></td>
            <td><span class="badge badge-neutral">${r.employeeType === 'faculty' ? 'Faculty' : 'Employee'}</span></td>
            <td>${formatCurrency(r.basicSalary, cur)}</td>
            <td><strong>${formatCurrency(r.netSalary, cur)}</strong></td>
            <td>${renderBadge(r.status)}</td>
            <td class="text-right">
              <div class="table-actions">
                <button type="button" class="btn btn-secondary btn-xs" data-pay-edit="${r.id}">Status</button>
                <button type="button" class="btn btn-primary btn-xs" data-pay-slip="${r.id}">Slip</button>
              </div>
            </td>
          </tr>`;
      }

      const selRec = erpService.findById(monthRecords, selectedPayId) || monthRecords[0];
      const selEmp = erpService.getPerson(selRec.employeeType, selRec.employeeId);
      const selDept = selEmp?.departmentId ? erpService.getName(s.academicConfig.employeeDepartments, selEmp.departmentId) : '—';

      contentHtml = `
        <div class="payroll-split-layout">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr><th>Employee</th><th>Type</th><th>Basic</th><th>Net Salary</th><th>Status</th><th class="text-right">Actions</th></tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>

          <aside class="card" aria-label="Selected employee salary details" style="margin:0">
            <div class="card-header">
              <div style="display:flex;align-items:center;gap:10px">
                ${renderAvatar(selEmp?.fullName || 'EM', selEmp?.photoDataUrl)}
                <div>
                  <h3 class="card-title" style="margin:0">${escapeHtml(selEmp?.fullName || 'Unknown')}</h3>
                  <div class="text-muted mono" style="font-size:0.75rem">${escapeHtml(selEmp?.code || '')}</div>
                </div>
              </div>
              ${renderBadge(selRec.status)}
            </div>
            <div class="card-body">
              <div class="kv-grid" style="grid-template-columns:1fr;gap:8px;margin-bottom:14px">
                <div class="kv-item"><span class="kv-label">Department</span><span class="kv-value">${escapeHtml(selDept)}</span></div>
                <div class="kv-item"><span class="kv-label">Basic Salary</span><span class="kv-value">${formatCurrency(selRec.basicSalary, cur)}</span></div>
                <div class="kv-item"><span class="kv-label">Allowances</span><span class="kv-value">+ ${formatCurrency(selRec.totalAllowances, cur)}</span></div>
                <div class="kv-item"><span class="kv-label">Deductions</span><span class="kv-value">- ${formatCurrency(selRec.totalDeductions, cur)}</span></div>
                <div class="kv-item"><span class="kv-label">Net Payable</span><span class="kv-value"><strong>${formatCurrency(selRec.netSalary, cur)}</strong></span></div>
                <div class="kv-item"><span class="kv-label">Payment Method</span><span class="kv-value">${escapeHtml(selRec.paymentMethod || '—')}</span></div>
                <div class="kv-item"><span class="kv-label">Payment Date / Ref</span><span class="kv-value">${selRec.paymentDate ? formatDate(selRec.paymentDate) : 'Pending'} ${selRec.transactionRef ? `(${escapeHtml(selRec.transactionRef)})` : ''}</span></div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn btn-secondary btn-sm" style="flex:1" data-pay-edit="${selRec.id}">Update Status</button>
                <button type="button" class="btn btn-primary btn-sm" style="flex:1" data-pay-slip="${selRec.id}">Salary Slip</button>
              </div>
            </div>
          </aside>
        </div>`;
    }

    mount.innerHTML = `
      <div class="alert alert-info">
        <div><strong>Independent Monthly Tracking:</strong> Click any row to inspect component breakdown. Updating one month affects only that employee and period. No real transactions occur in Phase 1.</div>
      </div>

      <div class="table-toolbar">
        <div class="table-filters">
          <input id="pay-reg-search" type="search" class="form-control" style="width:190px" value="${escapeHtml(regSearch)}" placeholder="Search employee..." aria-label="Search payroll register">
          <select id="pay-reg-type" class="form-control" style="width:auto" aria-label="Filter by employee type">
            <option value="">All Types</option>
            <option value="faculty" ${regType === 'faculty' ? 'selected' : ''}>Faculty</option>
            <option value="staff" ${regType === 'staff' ? 'selected' : ''}>Employees</option>
          </select>
          <select id="pay-month-sel" class="form-control" style="width:auto" aria-label="Payroll month">${monthOpts}</select>
          <input id="pay-year-inp" type="number" class="form-control" style="width:92px" value="${filterYear}" min="2020" max="2040" aria-label="Payroll year">
          <button type="button" class="btn btn-primary btn-sm" id="pay-generate-btn">Generate Cycle</button>
        </div>
        <div class="table-filters">
          <span class="badge badge-success">Paid: ${formatCurrency(paidSum, cur)}</span>
          <span class="badge badge-warning">Unpaid: ${formatCurrency(pendingSum, cur)}</span>
        </div>
      </div>
      ${contentHtml}
    `;

    mount.querySelector('#pay-reg-search').addEventListener('input', (e) => {
      regSearch = e.target.value;
      render();
      const el = mount.querySelector('#pay-reg-search');
      if (el) { el.focus(); el.setSelectionRange(regSearch.length, regSearch.length); }
    });
    mount.querySelector('#pay-reg-type').addEventListener('change', (e) => { regType = e.target.value; render(); });
    mount.querySelector('#pay-month-sel').addEventListener('change', (e) => { filterMonth = Number(e.target.value); render(); });
    mount.querySelector('#pay-year-inp').addEventListener('change', (e) => { filterYear = Number(e.target.value) || nowDate.getFullYear(); render(); });
    mount.querySelector('#pay-generate-btn').addEventListener('click', () => {
      if (s.salaryStructures.length === 0) {
        showToast('Configure at least one employee salary structure first.', 'warning');
        return;
      }
      const created = erpService.generateMonthlyPayroll(filterMonth, filterYear);
      showToast(created > 0 ? `Generated ${created} draft payroll record(s).` : 'All configured employees already have records for this month.', 'info');
      render();
    });
    mount.querySelectorAll('[data-pay-select]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        selectedPayId = row.dataset.paySelect;
        render();
      });
    });
    mount.querySelectorAll('[data-pay-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = erpService.findById(s.payrollRecords, btn.dataset.payEdit);
        if (rec) openPaymentModal(rec);
      });
    });
    mount.querySelectorAll('[data-pay-slip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = erpService.findById(s.payrollRecords, btn.dataset.paySlip);
        if (rec) openSalarySlipModal(rec);
      });
    });
  }

  function showStructuresTab(mount, s) {
    const cur = s.settings.payrollRules.currencySymbol;
    const employees = erpService.getAllEmployees();

    if (employees.length === 0) {
      mount.innerHTML = renderEmptyState({ icon: 'users', title: 'No Employees Found', description: 'Add Faculty or Employee members first to configure salary structures.' });
      return;
    }

    let rowsHtml = '';
    for (const emp of employees) {
      const st = s.salaryStructures.find((x) => x.employeeType === emp.employeeType && x.employeeId === emp.id);
      const totals = st ? calculateSalaryTotals(st) : null;
      rowsHtml += `
        <tr>
          <td class="mono">${escapeHtml(emp.employeeCode)}</td>
          <td><strong>${escapeHtml(emp.fullName)}</strong></td>
          <td><span class="badge badge-neutral">${escapeHtml(emp.employeeType)}</span></td>
          <td>${totals ? formatCurrency(totals.basic, cur) : '—'}</td>
          <td>${totals ? formatCurrency(totals.totalAllowances, cur) : '—'}</td>
          <td>${totals ? formatCurrency(totals.totalDeductions, cur) : '—'}</td>
          <td><strong>${totals ? formatCurrency(totals.netSalary, cur) : 'Not Configured'}</strong></td>
          <td class="text-right">
            <button type="button" class="btn btn-secondary btn-xs" data-cfg-sal="${emp.employeeType}:${emp.id}">${st ? 'Edit Structure' : 'Configure'}</button>
          </td>
        </tr>`;
    }

    mount.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr><th>Code</th><th>Employee Name</th><th>Type</th><th>Basic Salary</th><th>Allowances</th><th>Deductions</th><th>Net Monthly</th><th class="text-right">Action</th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    mount.querySelectorAll('[data-cfg-sal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [t, id] = btn.dataset.cfgSal.split(':');
        openStructureModal(t, id);
      });
    });
  }

  function render() {
    const s = store.getState();
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Payroll &amp; Salary</h1>
          <p>Configure employee salary structures, track monthly paid and pending salaries independently, and print salary slips.</p>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'register' ? 'active' : ''}" data-pay-tab="register">Monthly Payroll Register</button>
        <button type="button" class="tab-btn ${activeTab === 'structures' ? 'active' : ''}" data-pay-tab="structures">Employee Salary Structures</button>
      </div>

      <div class="card">
        <div class="card-body" id="pay-tab-mount"></div>
      </div>
    `;

    container.querySelectorAll('[data-pay-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.payTab;
        render();
      });
    });

    const mount = container.querySelector('#pay-tab-mount');
    if (activeTab === 'register') showRegisterTab(mount, s);
    else showStructuresTab(mount, s);

    refreshIcons(container);
  }

  render();
}
