import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, readFileAsDataUrl, refreshIcons, renderAvatar, todayISO } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { exportCsv } from '../utils/export.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect, fieldTextarea } from '../components/form-field.js';
import {
  renderEmployeeAttendanceTab,
  renderEmployeePayrollTab,
  renderEmployeeDocumentsTab
} from '../components/employee-tabs.js';

export function renderStaff(container) {
  let selectedEmpId = null;
  let empTab = 'overview';

  function openStaffModal(existing = null) {
    const s = store.getState();
    const cfg = s.academicConfig;
    const staffDesignations = cfg.designations.filter((d) => d.category === 'staff' || d.category === 'both');
    let photoDataUrl = existing?.photoDataUrl || '';

    openModal({
      title: existing ? `Edit Employee — ${existing.fullName}` : 'Add Employee',
      size: 'lg',
      bodyHtml: `
        <form id="stf-form" novalidate>
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
            <div id="stf-photo-prev">${renderAvatar(existing?.fullName || 'EM', photoDataUrl, true)}</div>
            <label class="btn btn-secondary btn-xs" style="cursor:pointer">
              <span>Upload Photo</span>
              <input type="file" id="stf-photo-inp" accept="image/*" hidden>
            </label>
          </div>
          <div class="form-grid">
            ${fieldInput({ name: 'fullName', label: 'Full Name', value: existing?.fullName || '', required: true })}
            ${fieldInput({ name: 'employeeCode', label: 'Employee Code', value: existing?.employeeCode || '', placeholder: 'Auto-generated if blank' })}
            ${fieldInput({ name: 'category', label: 'Employee Category', value: existing?.category || '', placeholder: 'e.g. Administration or Library', required: true })}
            ${fieldSelect({ name: 'departmentId', label: 'Employee Department', value: existing?.departmentId || '', options: cfg.employeeDepartments.map((d) => ({ value: d.id, label: d.name })) })}
            ${fieldSelect({ name: 'designationId', label: 'Designation', value: existing?.designationId || '', options: staffDesignations.map((d) => ({ value: d.id, label: d.name })) })}
            ${fieldInput({ name: 'joiningDate', label: 'Joining Date', type: 'date', value: existing?.joiningDate || todayISO(), required: true })}
            ${fieldInput({ name: 'email', label: 'Email', type: 'email', value: existing?.email || '', required: true })}
            ${fieldInput({ name: 'phone', label: 'Phone', value: existing?.phone || '', required: true })}
            ${fieldSelect({
        name: 'status',
        label: 'Status',
        value: existing?.status || 'active',
        required: true,
        options: [
          { value: 'onboarding', label: 'Onboarding' },
          { value: 'active', label: 'Active' },
          { value: 'on_leave', label: 'On Leave' },
          { value: 'notice_period', label: 'Notice Period' },
          { value: 'separated', label: 'Separated' },
          { value: 'inactive', label: 'Archived / Inactive' }
        ]
      })}
            ${fieldTextarea({ name: 'address', label: 'Address', value: existing?.address || '', rows: 2 })}
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="stf-form" class="btn btn-primary">${existing ? 'Save Changes' : 'Add Employee'}</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#stf-photo-inp').addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          photoDataUrl = await readFileAsDataUrl(file);
          overlay.querySelector('#stf-photo-prev').innerHTML = renderAvatar('EM', photoDataUrl, true);
        });
        overlay.querySelector('#stf-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, {
            fullName: { required: true, label: 'Full Name' },
            category: { required: true, label: 'Category' },
            email: { required: true, email: true, label: 'Email' },
            phone: { required: true, phone: true, label: 'Phone' },
            joiningDate: { required: true, label: 'Joining Date' }
          });
          if (!res.valid) return;
          const dup = erpService.findDuplicatePerson({
            kind: 'staff',
            email: res.data.email,
            code: res.data.employeeCode,
            excludeId: existing?.id
          });
          if (dup) {
            showToast(dup.reason, 'warning');
            return;
          }
          const saved = erpService.saveStaff({ ...res.data, photoDataUrl, id: existing?.id });
          if (selectedEmpId && existing) selectedEmpId = saved.id;
          close();
          showToast('Employee record saved.', 'success');
          render();
        });
      }
    });
  }

  function showEmployeeProfile(st) {
    const s = store.getState();
    const cfg = s.academicConfig;

    const tabs = [
      { key: 'overview', label: 'Overview & Service' },
      { key: 'attendance', label: 'Attendance & Leave' },
      { key: 'payroll', label: 'Salary & Payroll' },
      { key: 'documents', label: `Documents (${(st.documents || []).length})` }
    ];

    const tabsHtml = tabs
      .map(
        (t) => `<button type="button" class="tab-btn ${empTab === t.key ? 'active' : ''}" data-emp-tab="${t.key}">${escapeHtml(t.label)}</button>`
      )
      .join('');

    container.innerHTML = `
      <div class="page-header">
        <div style="display:flex;align-items:center;gap:14px">
          <button type="button" class="btn btn-secondary btn-sm" id="emp-back-btn">All Employees</button>
          ${renderAvatar(st.fullName, st.photoDataUrl, true)}
          <div>
            <h1 style="margin:0">${escapeHtml(st.fullName)}</h1>
            <div class="text-muted" style="font-size:0.8125rem">
              <span class="mono">${escapeHtml(st.employeeCode)}</span> · ${escapeHtml(st.category)} · ${renderBadge(st.status)}
            </div>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="emp-edit-btn">Edit Employee</button>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">${tabsHtml}</div>
      <div id="emp-tab-mount"></div>
    `;

    container.querySelector('#emp-back-btn').addEventListener('click', () => {
      selectedEmpId = null;
      render();
    });
    container.querySelector('#emp-edit-btn').addEventListener('click', () => openStaffModal(st));
    container.querySelectorAll('[data-emp-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        empTab = btn.dataset.empTab;
        render();
      });
    });

    const mount = container.querySelector('#emp-tab-mount');

    if (empTab === 'overview') {
      mount.innerHTML = `
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header"><h2 class="card-title">Employment &amp; Service Record</h2></div>
            <div class="card-body kv-grid">
              <div class="kv-item"><span class="kv-label">Employee Code</span><span class="kv-value mono">${escapeHtml(st.employeeCode)}</span></div>
              <div class="kv-item"><span class="kv-label">Category</span><span class="kv-value">${escapeHtml(st.category)}</span></div>
              <div class="kv-item"><span class="kv-label">Department</span><span class="kv-value">${escapeHtml(erpService.getName(cfg.employeeDepartments, st.departmentId))}</span></div>
              <div class="kv-item"><span class="kv-label">Designation</span><span class="kv-value">${escapeHtml(erpService.getName(cfg.designations, st.designationId))}</span></div>
              <div class="kv-item"><span class="kv-label">Joining Date</span><span class="kv-value">${formatDate(st.joiningDate)}</span></div>
              <div class="kv-item"><span class="kv-label">Status</span><span class="kv-value">${renderBadge(st.status)}</span></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2 class="card-title">Contact Information</h2></div>
            <div class="card-body kv-grid">
              <div class="kv-item"><span class="kv-label">Email</span><span class="kv-value">${escapeHtml(st.email)}</span></div>
              <div class="kv-item"><span class="kv-label">Phone</span><span class="kv-value">${escapeHtml(st.phone)}</span></div>
              <div class="kv-item"><span class="kv-label">Leave Records</span><span class="kv-value">${(st.leaveRecords || []).length}</span></div>
              <div class="kv-item"><span class="kv-label">Documents</span><span class="kv-value">${(st.documents || []).length}</span></div>
              <div class="kv-item" style="grid-column:1/-1"><span class="kv-label">Address</span><span class="kv-value">${escapeHtml(st.address || '—')}</span></div>
            </div>
          </div>
        </div>
      `;
    } else if (empTab === 'attendance') {
      renderEmployeeAttendanceTab(mount, { employeeType: 'staff', person: st, state: s, onRefresh: render });
    } else if (empTab === 'payroll') {
      renderEmployeePayrollTab(mount, { employeeType: 'staff', person: st, state: s });
    } else {
      renderEmployeeDocumentsTab(mount, { employeeType: 'staff', person: st, onRefresh: render });
    }

    refreshIcons(container);
  }

  function render() {
    const s = store.getState();
    const cfg = s.academicConfig;

    if (selectedEmpId) {
      const st = erpService.findById(s.staff, selectedEmpId);
      if (st) {
        showEmployeeProfile(st);
        return;
      }
      selectedEmpId = null;
    }

    function exportEmployeesList(list) {
      exportCsv(
        'lucent_employees.csv',
        ['Emp Code', 'Full Name', 'Category', 'Email', 'Phone', 'Department', 'Designation', 'Joining Date', 'Status'],
        list.map((r) => [
          r.employeeCode,
          r.fullName,
          r.category,
          r.email,
          r.phone,
          erpService.getName(cfg.employeeDepartments, r.departmentId),
          erpService.getName(cfg.designations, r.designationId),
          r.joiningDate,
          r.status
        ])
      );
      showToast(`Exported ${list.length} employee record(s) to CSV.`, 'success');
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Employees</h1>
          <p>Manage institutional employees across administration, finance, library, laboratories, security, leave, documents, and payroll.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="stf-new-btn">Add Employee</button>
        </div>
      </div>

      <div class="card">
        <div class="card-body" id="stf-table-mount"></div>
      </div>
    `;

    container.querySelector('#stf-new-btn').addEventListener('click', () => openStaffModal());

    renderDataTable(container.querySelector('#stf-table-mount'), {
      columns: [
        { key: 'employeeCode', label: 'Emp Code', sortable: true, render: (r) => `<span class="mono">${escapeHtml(r.employeeCode)}</span>` },
        {
          key: 'fullName',
          label: 'Employee',
          sortable: true,
          render: (r) => `
            <div style="display:flex;align-items:center;gap:10px">
              ${renderAvatar(r.fullName, r.photoDataUrl)}
              <div>
                <strong>${escapeHtml(r.fullName)}</strong>
                <div class="text-muted" style="font-size:0.75rem">${escapeHtml(r.email)}</div>
              </div>
            </div>`
        },
        { key: 'category', label: 'Category', sortable: true, render: (r) => `<span class="badge badge-neutral">${escapeHtml(r.category)}</span>` },
        { key: 'departmentId', label: 'Department', render: (r) => escapeHtml(erpService.getName(cfg.employeeDepartments, r.departmentId)) },
        { key: 'designationId', label: 'Designation', render: (r) => escapeHtml(erpService.getName(cfg.designations, r.designationId)) },
        { key: 'status', label: 'Status', sortable: true, render: (r) => renderBadge(r.status) },
        {
          key: 'actions',
          label: 'Actions',
          align: 'right',
          render: (r) => `
            <div class="table-actions">
              <button type="button" class="btn btn-primary btn-xs" data-action="view" data-id="${r.id}">Profile</button>
              <button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${r.id}">Edit</button>
              <button type="button" class="btn btn-ghost btn-xs" data-action="archive" data-id="${r.id}" aria-label="${r.status === 'archived' ? 'Restore' : 'Archive'} ${escapeHtml(r.fullName)}">${r.status === 'archived' ? 'Restore' : 'Archive'}</button>
            </div>`
        }
      ],
      rows: s.staff,
      searchPlaceholder: 'Search employee name, code, category...',
      selectable: true,
      bulkActions: [
        { key: 'active', label: 'Set Active' },
        { key: 'on_leave', label: 'Set On Leave' },
        { key: 'inactive', label: 'Set Inactive' },
        { key: 'export', label: 'Export Selected CSV' }
      ],
      onExportCsv(visibleRows) {
        exportEmployeesList(visibleRows);
      },
      onBulkAction(actionKey, selectedIds) {
        if (actionKey === 'export') {
          exportEmployeesList(s.staff.filter((st) => selectedIds.includes(st.id)));
          return;
        }
        const updated = erpService.bulkUpdateEmployeeStatus('staff', selectedIds, actionKey);
        showToast(`Updated ${updated} employee(s) to ${actionKey}.`, 'success');
        render();
      },
      filters: [
        { key: 'category', label: 'Category', options: [...new Set(s.staff.map((employee) => employee.category).filter(Boolean))].sort().map((category) => ({ value: category, label: category })), predicate: (r, val) => r.category === val },
        {
          key: 'status',
          label: 'Status',
          options: [
            { value: 'active', label: 'Active' },
            { value: 'on_leave', label: 'On Leave' },
            { value: 'inactive', label: 'Inactive' },
            { value: 'archived', label: 'Archived' }
          ],
          predicate: (r, val) => r.status === val
        }
      ],
      emptyState: {
        icon: 'users',
        title: 'No Employees Added',
        description: 'Add administrative, accounting, library, laboratory, or operations employees.',
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="stf-empty-new">Add First Employee</button>`
      },
      async onRowAction(action, id) {
        const st = erpService.findById(s.staff, id);
        if (!st) return;
        if (action === 'view') {
          selectedEmpId = id;
          empTab = 'overview';
          render();
        } else if (action === 'edit') {
          openStaffModal(st);
        } else if (action === 'archive') {
          const restoring = st.status === 'archived';
          const ok = await confirmDialog({
            title: restoring ? 'Restore Employee' : 'Archive Employee',
            message: `${restoring ? 'Restore' : 'Archive'} ${st.fullName} (${st.employeeCode})? Employment, leave, payroll and document records will be kept.`,
            confirmLabel: restoring ? 'Restore' : 'Archive'
          });
          if (!ok) return;
          erpService.bulkUpdateEmployeeStatus('staff', [id], restoring ? 'active' : 'archived');
          showToast(restoring ? 'Employee record restored.' : 'Employee record archived.', 'success');
          render();
        }
      }
    });

    container.querySelector('#stf-empty-new')?.addEventListener('click', () => openStaffModal());
    refreshIcons(container);
  }

  render();
}
