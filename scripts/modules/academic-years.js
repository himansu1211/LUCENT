import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, refreshIcons } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { renderEmptyState } from '../components/empty-state.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect, fieldTextarea } from '../components/form-field.js';

export function renderAcademicYears(container) {
  let activeTab = 'sessions';
  let historyYearId = '';

  function openYearModal(existing = null) {
    openModal({
      title: existing ? 'Edit Academic Year' : 'Create Academic Year',
      bodyHtml: `
        <form id="ay-form" novalidate>
          <div class="form-grid">
            ${fieldInput({ name: 'name', label: 'Academic Year Name', value: existing?.name || '', required: true, placeholder: 'e.g. 2026–2027' })}
            ${fieldSelect({
              name: 'status',
              label: 'Session Status',
              value: existing?.status || 'active',
              required: true,
              options: [
                { value: 'active', label: 'Active (Current Session)' },
                { value: 'inactive', label: 'Inactive / Upcoming' },
                { value: 'archived', label: 'Archived (Completed)' }
              ]
            })}
            ${fieldInput({ name: 'startDate', label: 'Start Date', type: 'date', value: existing?.startDate || '', required: true })}
            ${fieldInput({ name: 'endDate', label: 'End Date', type: 'date', value: existing?.endDate || '', required: true })}
            ${fieldTextarea({ name: 'notes', label: 'Session Notes', value: existing?.notes || '', placeholder: 'Optional description or term notes' })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="submit" form="ay-form" class="btn btn-primary">${existing ? 'Save Changes' : 'Create Academic Year'}</button>
      `,
      onMount(overlay, close) {
        const form = overlay.querySelector('#ay-form');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(form, {
            name: { required: true, label: 'Academic Year Name' },
            status: { required: true, label: 'Status' },
            startDate: { required: true, label: 'Start Date' },
            endDate: {
              required: true,
              label: 'End Date',
              custom(val, fd) {
                const start = fd.get('startDate');
                if (start && val && val <= start) return 'End date must be after start date.';
                return '';
              }
            }
          });
          if (!res.valid) return;
          erpService.saveAcademicYear({ ...res.data, id: existing?.id });
          close();
          showToast('Academic year saved.', 'success');
          render();
        });
      }
    });
  }

  function showSessionsTab(mount, s) {
    renderDataTable(mount, {
      columns: [
        { key: 'name', label: 'Academic Year', sortable: true, render: (r) => `<strong>${escapeHtml(r.name)}</strong>` },
        { key: 'startDate', label: 'Start Date', sortable: true, render: (r) => formatDate(r.startDate) },
        { key: 'endDate', label: 'End Date', sortable: true, render: (r) => formatDate(r.endDate) },
        {
          key: 'enrollments',
          label: 'Enrolled Students',
          render: (r) => {
            const count = s.students.filter((st) => st.enrollmentHistory.some((e) => e.academicYearId === r.id)).length;
            return `<span class="badge badge-neutral">${count}</span>`;
          }
        },
        { key: 'status', label: 'Status', sortable: true, render: (r) => renderBadge(r.status) },
        {
          key: 'actions',
          label: 'Actions',
          align: 'right',
          render: (r) => {
            let btns = '';
            if (r.status !== 'active') btns += `<button type="button" class="btn btn-secondary btn-xs" data-action="activate" data-id="${r.id}">Set Active</button>`;
            if (r.status !== 'archived') btns += `<button type="button" class="btn btn-secondary btn-xs" data-action="archive" data-id="${r.id}">Archive</button>`;
            btns += `<button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${r.id}">Edit</button>`;
            btns += `<button type="button" class="btn btn-ghost btn-xs" data-action="delete" data-id="${r.id}" aria-label="Delete ${escapeHtml(r.name)}"><i data-lucide="trash-2"></i></button>`;
            return `<div class="table-actions">${btns}</div>`;
          }
        }
      ],
      rows: s.academicYears,
      searchPlaceholder: 'Search academic years...',
      emptyState: {
        icon: 'calendar-range',
        title: 'No Academic Years Created',
        description: 'Create an academic year session (for example 2026–2027) before enrolling students or scheduling exams.',
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="ay-empty-btn">Create Academic Year</button>`
      },
      async onRowAction(action, id) {
        const yr = erpService.findById(s.academicYears, id);
        if (!yr) return;
        if (action === 'edit') {
          openYearModal(yr);
        } else if (action === 'activate') {
          erpService.setAcademicYearStatus(id, 'active');
          showToast(`${yr.name} is now the active academic session.`, 'success');
          render();
        } else if (action === 'archive') {
          erpService.setAcademicYearStatus(id, 'archived');
          showToast(`${yr.name} archived.`, 'info');
          render();
        } else if (action === 'delete') {
          if (erpService.isRecordInUse(id)) {
            showToast(`${yr.name} is used by other records. Set status to Archived instead.`, 'warning');
            return;
          }
          const ok = await confirmDialog({
            title: 'Delete Academic Year',
            message: `Delete session "${yr.name}"?`,
            confirmLabel: 'Delete'
          });
          if (!ok) return;
          const deleted = erpService.deleteAcademicYear(id);
          if (!deleted) {
            showToast(`${yr.name} is used by other records. Set status to Archived instead.`, 'warning');
            return;
          }
          showToast('Academic year deleted.', 'success');
          render();
        }
      }
    });
    mount.querySelector('#ay-empty-btn')?.addEventListener('click', () => openYearModal());
  }

  function showPromoteTab(mount, s) {
    const cfg = s.academicConfig;
    if (s.academicYears.length < 2 || s.students.length === 0) {
      mount.innerHTML = renderEmptyState({
        icon: 'arrow-up-right',
        title: 'Student Promotion Unavailable',
        description: 'Create at least two academic years and register active students to promote students while keeping old enrollment records.'
      });
      return;
    }

    const activeYr = erpService.getActiveAcademicYear();
    const defaultSource = activeYr ? activeYr.id : s.academicYears[0].id;

    mount.innerHTML = `
      <div class="alert alert-info">
        <div><strong>Historical Preservation:</strong> Promoting students adds a new enrollment entry for the target year without overwriting past sessions.</div>
      </div>
      <form id="promote-form">
        <div class="form-grid form-grid-3" style="margin-bottom:16px">
          ${fieldSelect({ name: 'sourceYearId', label: 'From Academic Year', value: defaultSource, required: true, options: s.academicYears.map((y) => ({ value: y.id, label: `${y.name} (${y.status})` })) })}
          ${fieldSelect({ name: 'sourceClassId', label: 'Filter Source Class', value: '', placeholder: 'All Classes', options: cfg.classes.map((c) => ({ value: c.id, label: c.name })) })}
          ${fieldSelect({ name: 'targetAcademicYearId', label: 'Promote To Academic Year', value: '', required: true, options: s.academicYears.map((y) => ({ value: y.id, label: `${y.name} (${y.status})` })) })}
          ${fieldSelect({ name: 'targetClassId', label: 'Target Class / Level', value: '', placeholder: 'Keep Current Class', options: cfg.classes.map((c) => ({ value: c.id, label: c.name })) })}
          ${fieldSelect({ name: 'targetSectionId', label: 'Target Section', value: '', placeholder: 'Keep Current Section', options: cfg.sections.map((sec) => ({ value: sec.id, label: sec.name })) })}
          ${fieldSelect({ name: 'targetSemesterId', label: 'Target Semester / Term', value: '', placeholder: 'Keep Current Semester', options: cfg.semesters.map((sem) => ({ value: sem.id, label: sem.name })) })}
        </div>

        <div id="promote-student-list"></div>

        <div style="margin-top:14px;display:flex;justify-content:flex-end">
          <button type="submit" class="btn btn-primary">Promote Selected Students</button>
        </div>
      </form>
    `;

    const form = mount.querySelector('#promote-form');
    const listMount = mount.querySelector('#promote-student-list');

    function showCandidates() {
      const srcYear = form.elements.sourceYearId.value;
      const srcClass = form.elements.sourceClassId.value;
      const eligible = s.students.filter((st) => {
        if (st.status !== 'active') return false;
        if (srcYear && st.currentAcademicYearId !== srcYear) return false;
        if (srcClass && st.classId !== srcClass) return false;
        return true;
      });

      if (eligible.length === 0) {
        listMount.innerHTML = `<p class="text-muted">No active students match the selected source year/class filter.</p>`;
        return;
      }

      let rowsHtml = '';
      for (const st of eligible) {
        const clsName = erpService.getName(cfg.classes, st.classId);
        const secName = erpService.getName(cfg.sections, st.sectionId);
        rowsHtml += `
          <tr>
            <td><input type="checkbox" name="promoteIds" value="${escapeHtml(st.id)}"></td>
            <td class="mono">${escapeHtml(st.studentCode)}</td>
            <td><strong>${escapeHtml(st.fullName)}</strong></td>
            <td>${escapeHtml(clsName)} — ${escapeHtml(secName)}</td>
            <td><span class="badge badge-neutral">${st.enrollmentHistory.length} session(s)</span></td>
          </tr>`;
      }

      listMount.innerHTML = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:40px"><input type="checkbox" id="promo-select-all" aria-label="Select all eligible students"></th>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Current Class &amp; Section</th>
                <th>History Count</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;

      const selectAll = listMount.querySelector('#promo-select-all');
      selectAll?.addEventListener('change', () => {
        listMount.querySelectorAll('input[name="promoteIds"]').forEach((cb) => {
          cb.checked = selectAll.checked;
        });
      });
    }

    form.elements.sourceYearId.addEventListener('change', showCandidates);
    form.elements.sourceClassId.addEventListener('change', showCandidates);
    showCandidates();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const targetYear = form.elements.targetAcademicYearId.value;
      const srcYear = form.elements.sourceYearId.value;
      const checked = Array.from(listMount.querySelectorAll('input[name="promoteIds"]:checked')).map((c) => c.value);

      if (!targetYear) {
        showToast('Select a target academic year.', 'warning');
        return;
      }
      if (targetYear === srcYear) {
        showToast('Target academic year must be different from source year.', 'warning');
        return;
      }
      if (checked.length === 0) {
        showToast('Select at least one student to promote.', 'warning');
        return;
      }

      const promoted = erpService.promoteStudents({
        studentIds: checked,
        targetAcademicYearId: targetYear,
        targetClassId: form.elements.targetClassId.value || undefined,
        targetSectionId: form.elements.targetSectionId.value || undefined,
        targetSemesterId: form.elements.targetSemesterId.value || undefined
      });
      showToast(`Promoted ${promoted} student(s).`, 'success');
      render();
    });
  }

  function showHistoryTab(mount, s) {
    const cfg = s.academicConfig;
    if (s.academicYears.length === 0) {
      mount.innerHTML = renderEmptyState({
        icon: 'history',
        title: 'No Academic Years Available',
        description: 'Create academic years to check past student enrollments.'
      });
      return;
    }

    if (!historyYearId) historyYearId = s.academicYears[0].id;

    const yearRecords = [];
    for (const st of s.students) {
      for (const enr of st.enrollmentHistory) {
        if (enr.academicYearId === historyYearId) {
          yearRecords.push({ student: st, enrollment: enr });
        }
      }
    }

    let yearOptions = '';
    for (const y of s.academicYears) {
      const sel = y.id === historyYearId ? 'selected' : '';
      yearOptions += `<option value="${escapeHtml(y.id)}" ${sel}>${escapeHtml(y.name)} (${escapeHtml(y.status)})</option>`;
    }

    let tableHtml = '';
    if (yearRecords.length === 0) {
      tableHtml = renderEmptyState({
        icon: 'users',
        title: 'No Enrollments in Selected Session',
        description: 'No students have an enrollment history entry recorded for this academic year.'
      });
    } else {
      let rowsHtml = '';
      for (const item of yearRecords) {
        const st = item.student;
        const enr = item.enrollment;
        rowsHtml += `
          <tr>
            <td class="mono">${escapeHtml(st.studentCode)}</td>
            <td><strong>${escapeHtml(st.fullName)}</strong></td>
            <td>${escapeHtml(erpService.getName(cfg.courses, enr.courseId))}</td>
            <td>${escapeHtml(erpService.getName(cfg.classes, enr.classId))} — ${escapeHtml(erpService.getName(cfg.sections, enr.sectionId))}</td>
            <td>${escapeHtml(erpService.getName(cfg.semesters, enr.semesterId))}</td>
            <td>${renderBadge(enr.status)}</td>
            <td>${formatDate(enr.recordedAt)}</td>
          </tr>`;
      }
      tableHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Student Code</th>
                <th>Student Name</th>
                <th>Course</th>
                <th>Class &amp; Section</th>
                <th>Semester</th>
                <th>Enrollment Status</th>
                <th>Recorded Date</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }

    mount.innerHTML = `
      <div class="table-toolbar">
        <div class="table-filters">
          <label class="form-label" for="hist-yr-select">Inspect Academic Year:</label>
          <select id="hist-yr-select" class="form-control" style="width:auto;min-width:200px">${yearOptions}</select>
        </div>
        <span class="badge badge-teal">${yearRecords.length} enrollment record(s)</span>
      </div>
      ${tableHtml}
    `;

    mount.querySelector('#hist-yr-select').addEventListener('change', (e) => {
      historyYearId = e.target.value;
      render();
    });
  }

  function render() {
    const s = store.getState();
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Academic Years</h1>
          <p>Manage institutional sessions, activate the current year, promote students, and check historical enrollments.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="ay-create-btn">New Academic Year</button>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'sessions' ? 'active' : ''}" data-ay-tab="sessions">Academic Sessions</button>
        <button type="button" class="tab-btn ${activeTab === 'promote' ? 'active' : ''}" data-ay-tab="promote">Student Promotion</button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-ay-tab="history">Enrollment History</button>
      </div>

      <div class="card">
        <div class="card-body" id="ay-tab-mount"></div>
      </div>
    `;

    container.querySelector('#ay-create-btn').addEventListener('click', () => openYearModal());
    container.querySelectorAll('[data-ay-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.ayTab;
        render();
      });
    });

    const mount = container.querySelector('#ay-tab-mount');
    if (activeTab === 'sessions') showSessionsTab(mount, s);
    else if (activeTab === 'promote') showPromoteTab(mount, s);
    else showHistoryTab(mount, s);

    refreshIcons(container);
  }

  render();
}
