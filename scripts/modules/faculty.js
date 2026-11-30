import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, readFileAsDataUrl, refreshIcons, renderAvatar, todayISO } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { exportCsv } from '../utils/export.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { renderEmptyState } from '../components/empty-state.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect, fieldTextarea } from '../components/form-field.js';
import {
  renderEmployeeAttendanceTab,
  renderEmployeePayrollTab,
  renderEmployeeDocumentsTab
} from '../components/employee-tabs.js';

function renderStars(rating) {
  const num = Number(rating) || 0;
  return `<span class="badge badge-teal">${num.toFixed(1)} / 5</span>`;
}

export function renderFaculty(container) {
  let selectedFacultyId = null;
  let facTab = 'overview';
  let mainTab = 'directory';
  let reviewSearch = '';
  let reviewFilter = 'all';

  function openNewReviewModal(s) {
    if (s.faculty.length === 0) {
      showToast('Add a faculty member first before logging a performance review.', 'warning');
      return;
    }
    openModal({
      title: 'New Faculty Performance Review',
      size: 'md',
      bodyHtml: `
        <form id="fac-global-rev-form" novalidate>
          <div class="form-grid">
            ${fieldSelect({ name: 'facultyId', label: 'Faculty Member', required: true, options: s.faculty.map((f) => ({ value: f.id, label: `${f.fullName} (${f.employeeCode})` })), spanFull: true })}
            ${fieldInput({ name: 'period', label: 'Review Period', placeholder: 'e.g. Semester 1 2026', required: true })}
            ${fieldSelect({
        name: 'rating',
        label: 'Rating',
        value: '5',
        required: true,
        options: [
          { value: '5', label: '5 — Outstanding' },
          { value: '4', label: '4 — Exceeds Expectations' },
          { value: '3', label: '3 — Meets Expectations' },
          { value: '2', label: '2 — Needs Improvement' },
          { value: '1', label: '1 — Unsatisfactory' }
        ]
      })}
            ${fieldSelect({
        name: 'status',
        label: 'Review Status',
        value: 'completed',
        required: true,
        options: [
          { value: 'completed', label: 'Completed' },
          { value: 'pending', label: 'Pending Follow-up' }
        ]
      })}
            ${fieldInput({ name: 'reviewer', label: 'Reviewer', value: 'Academic Dean' })}
            ${fieldTextarea({ name: 'summary', label: 'Evaluation Feedback', required: true, rows: 3 })}
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="fac-global-rev-form" class="btn btn-primary">Save Review</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#fac-global-rev-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, {
            facultyId: { required: true, label: 'Faculty Member' },
            period: { required: true, label: 'Review Period' },
            summary: { required: true, label: 'Evaluation Feedback' }
          });
          if (!res.valid) return;
          erpService.addFacultyReview(res.data);
          close();
          showToast('Faculty performance review saved.', 'success');
          render();
        });
      }
    });
  }

  function openFacultyModal(existing = null) {
    const s = store.getState();
    const cfg = s.academicConfig;
    const facDesignations = cfg.designations.filter((d) => d.category === 'faculty' || d.category === 'both');
    let photoDataUrl = existing?.photoDataUrl || '';

    openModal({
      title: existing ? `Edit Faculty — ${existing.fullName}` : 'Add Faculty Member',
      size: 'lg',
      bodyHtml: `
        <form id="fac-form" novalidate>
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
            <div id="fac-photo-prev">${renderAvatar(existing?.fullName || 'FA', photoDataUrl, true)}</div>
            <label class="btn btn-secondary btn-xs" style="cursor:pointer">
              <span>Upload Photo</span>
              <input type="file" id="fac-photo-inp" accept="image/*" hidden>
            </label>
          </div>
          <div class="form-grid">
            ${fieldInput({ name: 'fullName', label: 'Full Name', value: existing?.fullName || '', required: true })}
            ${fieldInput({ name: 'employeeCode', label: 'Employee Code', value: existing?.employeeCode || '', placeholder: 'Auto-generated if blank' })}
            ${fieldSelect({ name: 'departmentId', label: 'Employee Department', value: existing?.departmentId || '', options: cfg.employeeDepartments.map((d) => ({ value: d.id, label: d.name })) })}
            ${fieldSelect({ name: 'designationId', label: 'Designation', value: existing?.designationId || '', options: facDesignations.map((d) => ({ value: d.id, label: d.name })) })}
            ${fieldInput({ name: 'qualification', label: 'Qualifications', value: existing?.qualification || '', placeholder: 'e.g. Ph.D., M.Sc.' })}
            ${fieldInput({ name: 'specialization', label: 'Specialization', value: existing?.specialization || '' })}
            ${fieldInput({ name: 'email', label: 'Official Email', type: 'email', value: existing?.email || '', required: true })}
            ${fieldInput({ name: 'phone', label: 'Phone', value: existing?.phone || '', required: true })}
            ${fieldInput({ name: 'joiningDate', label: 'Joining Date', type: 'date', value: existing?.joiningDate || todayISO(), required: true })}
            ${fieldSelect({
        name: 'status',
        label: 'Employment Status',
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
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="fac-form" class="btn btn-primary">${existing ? 'Save Changes' : 'Add Faculty'}</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#fac-photo-inp').addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          photoDataUrl = await readFileAsDataUrl(file);
          overlay.querySelector('#fac-photo-prev').innerHTML = renderAvatar('FA', photoDataUrl, true);
        });
        overlay.querySelector('#fac-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, {
            fullName: { required: true, label: 'Full Name' },
            email: { required: true, email: true, label: 'Email' },
            phone: { required: true, phone: true, label: 'Phone' },
            joiningDate: { required: true, label: 'Joining Date' }
          });
          if (!res.valid) return;
          const dup = erpService.findDuplicatePerson({
            kind: 'faculty',
            email: res.data.email,
            code: res.data.employeeCode,
            excludeId: existing?.id
          });
          if (dup) {
            showToast(dup.reason, 'warning');
            return;
          }
          const saved = erpService.saveFaculty({ ...res.data, photoDataUrl, id: existing?.id });
          if (selectedFacultyId && existing) selectedFacultyId = saved.id;
          close();
          showToast('Faculty profile saved.', 'success');
          render();
        });
      }
    });
  }

  function showFacultyProfile(fac) {
    const s = store.getState();
    const cfg = s.academicConfig;
    const assignments = s.facultyAssignments.filter((a) => a.facultyId === fac.id);
    const activeYr = erpService.getActiveAcademicYear();
    const reviews = fac.reviews || [];

    const tabs = [
      { key: 'overview', label: 'Overview & Lifecycle' },
      { key: 'assignments', label: `Teaching Assignments (${assignments.length})` },
      { key: 'attendance', label: 'Attendance & Leave' },
      { key: 'payroll', label: 'Salary & Payroll' },
      { key: 'reviews', label: `Performance Reviews (${reviews.length})` },
      { key: 'documents', label: `Documents (${(fac.documents || []).length})` }
    ];

    const tabsHtml = tabs
      .map(
        (t) => `<button type="button" class="tab-btn ${facTab === t.key ? 'active' : ''}" data-fac-tab="${t.key}">${escapeHtml(t.label)}</button>`
      )
      .join('');

    container.innerHTML = `
      <div class="page-header">
        <div style="display:flex;align-items:center;gap:14px">
          <button type="button" class="btn btn-secondary btn-sm" id="fac-back-btn">All Faculty</button>
          ${renderAvatar(fac.fullName, fac.photoDataUrl, true)}
          <div>
            <h1 style="margin:0">${escapeHtml(fac.fullName)}</h1>
            <div class="text-muted" style="font-size:0.8125rem">
              <span class="mono">${escapeHtml(fac.employeeCode)}</span> · ${escapeHtml(erpService.getName(cfg.designations, fac.designationId))} · ${renderBadge(fac.status)}
            </div>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="fac-edit-prof-btn">Edit Profile</button>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">${tabsHtml}</div>
      <div id="fac-tab-mount"></div>
    `;

    container.querySelector('#fac-back-btn').addEventListener('click', () => {
      selectedFacultyId = null;
      render();
    });
    container.querySelector('#fac-edit-prof-btn').addEventListener('click', () => openFacultyModal(fac));
    container.querySelectorAll('[data-fac-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        facTab = btn.dataset.facTab;
        render();
      });
    });

    const mount = container.querySelector('#fac-tab-mount');

    if (facTab === 'overview') {
      mount.innerHTML = `
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header"><h2 class="card-title">Academic &amp; Employment Details</h2></div>
            <div class="card-body kv-grid">
              <div class="kv-item"><span class="kv-label">Employee Code</span><span class="kv-value mono">${escapeHtml(fac.employeeCode)}</span></div>
              <div class="kv-item"><span class="kv-label">Department</span><span class="kv-value">${escapeHtml(erpService.getName(cfg.employeeDepartments, fac.departmentId))}</span></div>
              <div class="kv-item"><span class="kv-label">Designation</span><span class="kv-value">${escapeHtml(erpService.getName(cfg.designations, fac.designationId))}</span></div>
              <div class="kv-item"><span class="kv-label">Qualification</span><span class="kv-value">${escapeHtml(fac.qualification || '—')}</span></div>
              <div class="kv-item"><span class="kv-label">Specialization</span><span class="kv-value">${escapeHtml(fac.specialization || '—')}</span></div>
              <div class="kv-item"><span class="kv-label">Joining Date</span><span class="kv-value">${formatDate(fac.joiningDate)}</span></div>
              <div class="kv-item"><span class="kv-label">Status</span><span class="kv-value">${renderBadge(fac.status)}</span></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2 class="card-title">Contact &amp; Workload Summary</h2></div>
            <div class="card-body kv-grid">
              <div class="kv-item"><span class="kv-label">Official Email</span><span class="kv-value">${escapeHtml(fac.email)}</span></div>
              <div class="kv-item"><span class="kv-label">Phone</span><span class="kv-value">${escapeHtml(fac.phone)}</span></div>
              <div class="kv-item"><span class="kv-label">Assigned Subjects</span><span class="kv-value">${assignments.length}</span></div>
              <div class="kv-item"><span class="kv-label">Leave Records</span><span class="kv-value">${(fac.leaveRecords || []).length}</span></div>
              <div class="kv-item" style="grid-column:1/-1"><span class="kv-label">Address</span><span class="kv-value">${escapeHtml(fac.address || '—')}</span></div>
            </div>
          </div>
        </div>
      `;
    } else if (facTab === 'assignments') {
      let assignRowsHtml = '<tr><td colspan="5" class="text-muted">No classes or subjects assigned yet.</td></tr>';
      if (assignments.length > 0) {
        assignRowsHtml = assignments
          .map(
            (a) => `
            <tr>
              <td>${escapeHtml(erpService.getName(s.academicYears, a.academicYearId))}</td>
              <td>${escapeHtml(erpService.getName(cfg.classes, a.classId))}</td>
              <td>${escapeHtml(erpService.getName(cfg.sections, a.sectionId, 'All'))}</td>
              <td><strong>${escapeHtml(erpService.getName(cfg.subjects, a.subjectId))}</strong></td>
              <td class="text-right"><button type="button" class="btn btn-ghost btn-xs" data-del-assign="${a.id}">Remove</button></td>
            </tr>`
          )
          .join('');
      }

      mount.innerHTML = `
        <div class="card" style="margin-bottom:16px">
          <div class="card-header"><h2 class="card-title">Assigned Subjects &amp; Classes</h2></div>
          <div class="card-body">
            <div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Academic Year</th><th>Class</th><th>Section</th><th>Subject</th><th class="text-right">Action</th></tr></thead>
                <tbody>${assignRowsHtml}</tbody>
              </table>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2 class="card-title">Assign New Subject / Class</h2></div>
          <div class="card-body">
            <form id="fac-assign-form">
              <div class="form-grid">
                ${fieldSelect({ name: 'academicYearId', label: 'Academic Year', value: activeYr?.id || '', required: true, options: s.academicYears.map((y) => ({ value: y.id, label: y.name })) })}
                ${fieldSelect({ name: 'classId', label: 'Class', required: true, options: cfg.classes.map((c) => ({ value: c.id, label: c.name })) })}
                ${fieldSelect({ name: 'sectionId', label: 'Section (Optional)', placeholder: 'All Sections', options: cfg.sections.map((sec) => ({ value: sec.id, label: sec.name })) })}
                ${fieldSelect({ name: 'subjectId', label: 'Subject', required: true, options: cfg.subjects.map((sub) => ({ value: sub.id, label: sub.name })) })}
              </div>
              <div style="margin-top:12px;display:flex;justify-content:flex-end">
                <button type="submit" class="btn btn-primary btn-sm">Add Assignment</button>
              </div>
            </form>
          </div>
        </div>
      `;

      mount.querySelectorAll('[data-del-assign]').forEach((btn) => {
        btn.addEventListener('click', () => {
          erpService.deleteFacultyAssignment(btn.dataset.delAssign);
          showToast('Assignment removed.', 'info');
          render();
        });
      });

      mount.querySelector('#fac-assign-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = validateForm(e.target, {
          academicYearId: { required: true, label: 'Academic Year' },
          classId: { required: true, label: 'Class' },
          subjectId: { required: true, label: 'Subject' }
        });
        if (!res.valid) return;
        erpService.saveFacultyAssignment({ facultyId: fac.id, ...res.data });
        showToast('Subject assignment added.', 'success');
        render();
      });
    } else if (facTab === 'attendance') {
      renderEmployeeAttendanceTab(mount, { employeeType: 'faculty', person: fac, state: s, onRefresh: render });
    } else if (facTab === 'payroll') {
      renderEmployeePayrollTab(mount, { employeeType: 'faculty', person: fac, state: s });
    } else if (facTab === 'reviews') {
      let reviewsHtml = '<p class="text-muted">No performance reviews recorded yet.</p>';
      if (reviews.length > 0) {
        reviewsHtml = reviews
          .map(
            (r) => `
            <div style="padding:10px 0;border-bottom:1px solid var(--color-border)">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>${escapeHtml(r.period)}</strong>
                <span class="badge badge-teal">${r.rating} / 5</span>
              </div>
              <div class="text-secondary" style="margin-top:4px">${escapeHtml(r.summary)}</div>
              <div class="text-muted" style="font-size:0.75rem;margin-top:2px">Reviewed by ${escapeHtml(r.reviewer || 'Administration')} on ${formatDate(r.date)}</div>
            </div>`
          )
          .join('');
      }

      mount.innerHTML = `
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header"><h2 class="card-title">Performance Evaluation History</h2></div>
            <div class="card-body">${reviewsHtml}</div>
          </div>
          <div class="card">
            <div class="card-header"><h2 class="card-title">Add Performance Review</h2></div>
            <div class="card-body">
              <form id="fac-rev-form">
                <div class="form-grid">
                  ${fieldInput({ name: 'period', label: 'Review Period', placeholder: 'e.g. Semester 1 2026', required: true })}
                  ${fieldSelect({
        name: 'rating',
        label: 'Rating',
        value: '5',
        required: true,
        options: [
          { value: '5', label: '5 — Outstanding' },
          { value: '4', label: '4 — Exceeds Expectations' },
          { value: '3', label: '3 — Meets Expectations' },
          { value: '2', label: '2 — Needs Improvement' },
          { value: '1', label: '1 — Unsatisfactory' }
        ]
      })}
                  ${fieldInput({ name: 'reviewer', label: 'Reviewer', value: 'Academic Dean' })}
                  ${fieldTextarea({ name: 'summary', label: 'Evaluation Feedback', required: true, rows: 3 })}
                </div>
                <div style="margin-top:12px;display:flex;justify-content:flex-end">
                  <button type="submit" class="btn btn-primary btn-sm">Save Review</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      `;

      mount.querySelector('#fac-rev-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = validateForm(e.target, {
          period: { required: true, label: 'Review Period' },
          summary: { required: true, label: 'Evaluation Feedback' }
        });
        if (!res.valid) return;
        erpService.addFacultyReview({ facultyId: fac.id, ...res.data });
        showToast('Performance review saved.', 'success');
        render();
      });
    } else {
      renderEmployeeDocumentsTab(mount, { employeeType: 'faculty', person: fac, onRefresh: render });
    }

    refreshIcons(container);
  }

  function render() {
    const s = store.getState();
    const cfg = s.academicConfig;

    if (selectedFacultyId) {
      const fac = erpService.findById(s.faculty, selectedFacultyId);
      if (fac) {
        showFacultyProfile(fac);
        return;
      }
      selectedFacultyId = null;
    }

    function exportFacultyList(list) {
      exportCsv(
        'lucent_faculty.csv',
        ['Emp Code', 'Full Name', 'Email', 'Phone', 'Department', 'Designation', 'Qualification', 'Joining Date', 'Status'],
        list.map((r) => [
          r.employeeCode,
          r.fullName,
          r.email,
          r.phone,
          erpService.getName(cfg.employeeDepartments, r.departmentId),
          erpService.getName(cfg.designations, r.designationId),
          r.qualification || '',
          r.joiningDate,
          r.status
        ])
      );
      showToast(`Exported ${list.length} faculty record(s) to CSV.`, 'success');
    }

    const allReviews = [];
    for (const f of s.faculty) {
      for (const r of f.reviews || []) {
        allReviews.push({
          ...r,
          status: r.status || 'completed',
          facultyId: f.id,
          facultyName: f.fullName,
          employeeCode: f.employeeCode,
          departmentName: erpService.getName(cfg.employeeDepartments, f.departmentId)
        });
      }
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Faculty</h1>
          <p>Manage teaching faculty profiles, academic departments, subject assignments, leave, performance reviews, and payroll.</p>
        </div>
        <div class="page-actions">
          ${mainTab === 'reviews'
            ? '<button type="button" class="btn btn-primary" id="fac-new-rev-btn">New Review</button>'
            : '<button type="button" class="btn btn-primary" id="fac-new-btn">Add Faculty Member</button>'}
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${mainTab === 'directory' ? 'active' : ''}" data-fac-main="directory">Faculty Directory (${s.faculty.length})</button>
        <button type="button" class="tab-btn ${mainTab === 'reviews' ? 'active' : ''}" data-fac-main="reviews">Performance Reviews (${allReviews.length})</button>
      </div>

      <div id="fac-main-mount"></div>
    `;

    container.querySelector('#fac-new-btn')?.addEventListener('click', () => openFacultyModal());
    container.querySelector('#fac-new-rev-btn')?.addEventListener('click', () => openNewReviewModal(s));
    container.querySelectorAll('[data-fac-main]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mainTab = btn.dataset.facMain;
        render();
      });
    });

    const mount = container.querySelector('#fac-main-mount');

    if (mainTab === 'reviews') {
      const completedCount = allReviews.filter((r) => r.status === 'completed').length;
      const pendingCount = allReviews.filter((r) => r.status !== 'completed').length;
      const avgRating = allReviews.length > 0
        ? (allReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / allReviews.length)
        : 0;

      const visibleReviews = allReviews.filter((r) => {
        if (reviewFilter !== 'all' && r.status !== reviewFilter) return false;
        if (reviewSearch.trim()) {
          const q = reviewSearch.trim().toLowerCase();
          const hay = `${r.facultyName} ${r.departmentName} ${r.period} ${r.reviewer || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      let revBodyHtml = '';
      if (visibleReviews.length === 0) {
        revBodyHtml = renderEmptyState({
          icon: 'star',
          title: 'No Performance Reviews Found',
          description: 'Log faculty appraisal reviews to track completed evaluations, pending follow-ups, and average ratings.',
          actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="fac-rev-empty-btn">Add Performance Review</button>`
        });
      } else {
        const rowsHtml = visibleReviews
          .map(
            (r) => `
            <tr>
              <td><strong>${escapeHtml(r.facultyName)}</strong><div class="mono text-muted" style="font-size:0.75rem">${escapeHtml(r.employeeCode)}</div></td>
              <td>${escapeHtml(r.departmentName)}</td>
              <td>${escapeHtml(r.period)}</td>
              <td>${renderStars(r.rating)}</td>
              <td>${renderBadge(r.status)}</td>
              <td>${escapeHtml(r.reviewer || '—')}</td>
              <td class="text-right">
                <div class="table-actions">
                  <button type="button" class="btn btn-secondary btn-xs" data-rev-toggle="${r.facultyId}:${r.id}">${r.status === 'completed' ? 'Reopen' : 'Mark Completed'}</button>
                  <button type="button" class="btn btn-primary btn-xs" data-rev-profile="${r.facultyId}">Profile</button>
                </div>
              </td>
            </tr>`
          )
          .join('');
        revBodyHtml = `
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Faculty</th><th>Department</th><th>Period</th><th>Rating</th><th>Status</th><th>Reviewer</th><th class="text-right">Actions</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>`;
      }

      mount.innerHTML = `
        <div class="grid grid-3" style="margin-bottom:16px">
          <div class="stat-card"><div><div class="stat-label">Completed Reviews</div><div class="stat-value">${completedCount}</div></div></div>
          <div class="stat-card"><div><div class="stat-label">Pending Reviews</div><div class="stat-value">${pendingCount}</div></div></div>
          <div class="stat-card"><div><div class="stat-label">Average Rating</div><div class="stat-value">${avgRating > 0 ? avgRating.toFixed(1) : '—'}</div><div class="stat-sub">${allReviews.length > 0 ? renderStars(avgRating) : 'No ratings yet'}</div></div></div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="table-toolbar">
              <div class="table-filters">
                <input id="fac-rev-search" type="search" class="form-control" style="width:240px" value="${escapeHtml(reviewSearch)}" placeholder="Search faculty, department, period..." aria-label="Search reviews">
                <button type="button" class="btn btn-xs ${reviewFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" data-rev-filter="all">All (${allReviews.length})</button>
                <button type="button" class="btn btn-xs ${reviewFilter === 'completed' ? 'btn-primary' : 'btn-secondary'}" data-rev-filter="completed">Completed (${completedCount})</button>
                <button type="button" class="btn btn-xs ${reviewFilter === 'pending' ? 'btn-primary' : 'btn-secondary'}" data-rev-filter="pending">Pending (${pendingCount})</button>
              </div>
            </div>
            ${revBodyHtml}
          </div>
        </div>
      `;

      mount.querySelector('#fac-rev-empty-btn')?.addEventListener('click', () => openNewReviewModal(s));
      mount.querySelector('#fac-rev-search')?.addEventListener('input', (e) => {
        reviewSearch = e.target.value;
        render();
        const el = mount.querySelector('#fac-rev-search');
        if (el) { el.focus(); el.setSelectionRange(reviewSearch.length, reviewSearch.length); }
      });
      mount.querySelectorAll('[data-rev-filter]').forEach((btn) => {
        btn.addEventListener('click', () => { reviewFilter = btn.dataset.revFilter; render(); });
      });
      mount.querySelectorAll('[data-rev-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [fid, rid] = btn.dataset.revToggle.split(':');
          erpService.toggleFacultyReviewStatus(fid, rid);
          showToast('Review status updated.', 'success');
          render();
        });
      });
      mount.querySelectorAll('[data-rev-profile]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedFacultyId = btn.dataset.revProfile;
          facTab = 'reviews';
          render();
        });
      });

      refreshIcons(container);
      return;
    }

    mount.innerHTML = `<div class="card"><div class="card-body" id="fac-table-mount"></div></div>`;

    renderDataTable(mount.querySelector('#fac-table-mount'), {
      columns: [
        { key: 'employeeCode', label: 'Emp Code', sortable: true, render: (r) => `<span class="mono">${escapeHtml(r.employeeCode)}</span>` },
        {
          key: 'fullName',
          label: 'Faculty Member',
          sortable: true,
          render: (r) => `
            <div style="display:flex;align-items:center;gap:10px">
              ${renderAvatar(r.fullName, r.photoDataUrl)}
              <div>
                <strong>${escapeHtml(r.fullName)}</strong>
                <div class="text-muted" style="font-size:0.75rem">${escapeHtml(r.qualification || r.email)}</div>
              </div>
            </div>`
        },
        { key: 'departmentId', label: 'Department', render: (r) => escapeHtml(erpService.getName(cfg.employeeDepartments, r.departmentId)) },
        { key: 'designationId', label: 'Designation', render: (r) => escapeHtml(erpService.getName(cfg.designations, r.designationId)) },
        {
          key: 'assignments',
          label: 'Assignments',
          render: (r) => {
            const count = s.facultyAssignments.filter((a) => a.facultyId === r.id).length;
            return `<span class="badge badge-teal">${count} subject(s)</span>`;
          }
        },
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
      rows: s.faculty,
      searchPlaceholder: 'Search faculty name, code, qualification...',
      selectable: true,
      bulkActions: [
        { key: 'active', label: 'Set Active' },
        { key: 'on_leave', label: 'Set On Leave' },
        { key: 'inactive', label: 'Set Inactive' },
        { key: 'export', label: 'Export Selected CSV' }
      ],
      onExportCsv(visibleRows) {
        exportFacultyList(visibleRows);
      },
      onBulkAction(actionKey, selectedIds) {
        if (actionKey === 'export') {
          exportFacultyList(s.faculty.filter((f) => selectedIds.includes(f.id)));
          return;
        }
        const updated = erpService.bulkUpdateEmployeeStatus('faculty', selectedIds, actionKey);
        showToast(`Updated ${updated} faculty member(s) to ${actionKey}.`, 'success');
        render();
      },
      filters: [
        { key: 'departmentId', label: 'Department', options: cfg.employeeDepartments.map((d) => ({ value: d.id, label: d.name })), predicate: (r, val) => r.departmentId === val },
        {
          key: 'status',
          label: 'Status',
          options: [
            { value: 'active', label: 'Active' },
            { value: 'on_leave', label: 'On Leave' },
            { value: 'inactive', label: 'Inactive' }
          ],
          predicate: (r, val) => r.status === val
        }
      ],
      emptyState: {
        icon: 'book-open-check',
        title: 'No Faculty Members Added',
        description: 'Add teaching faculty members to assign them to classes, sections, subjects, and club coordination.',
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="fac-empty-new">Add First Faculty Member</button>`
      },
      async onRowAction(action, id) {
        const fac = erpService.findById(s.faculty, id);
        if (!fac) return;
        if (action === 'view') {
          selectedFacultyId = id;
          facTab = 'overview';
          render();
        } else if (action === 'edit') {
          openFacultyModal(fac);
        } else if (action === 'archive') {
          const restoring = fac.status === 'archived';
          const ok = await confirmDialog({
            title: restoring ? 'Restore Faculty Member' : 'Archive Faculty Member',
            message: `${restoring ? 'Restore' : 'Archive'} ${fac.fullName} (${fac.employeeCode})? Teaching assignments and employment history will be kept.`,
            confirmLabel: restoring ? 'Restore' : 'Archive'
          });
          if (!ok) return;
          erpService.bulkUpdateEmployeeStatus('faculty', [id], restoring ? 'active' : 'archived');
          showToast(restoring ? 'Faculty record restored.' : 'Faculty record archived.', 'success');
          render();
        }
      }
    });

    container.querySelector('#fac-empty-new')?.addEventListener('click', () => openFacultyModal());
    refreshIcons(container);
  }

  render();
}
