import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, formatDateTime, refreshIcons, todayISO } from '../utils/dom.js';
import { calculateAttendanceSummary } from '../utils/calculations.js';
import { renderBadge } from '../components/badge.js';
import { renderEmptyState } from '../components/empty-state.js';
import { showToast } from '../components/toast.js';

export function renderAttendance(container) {
  let activeTab = 'mark';
  let filterDate = todayISO();
  let filterClassId = '';
  let filterSectionId = '';
  let filterSubjectId = '';
  let summaryMonth = todayISO().slice(0, 7);

  function getFilteredStudents(s) {
    return s.students.filter((st) => {
      if (st.status !== 'active') return false;
      if (filterClassId && st.classId !== filterClassId) return false;
      if (filterSectionId && st.sectionId !== filterSectionId) return false;
      return true;
    });
  }

  function showMarkTab(mount, s) {
    const cfg = s.academicConfig;
    const students = getFilteredStudents(s);
    const activeYear = erpService.getActiveAcademicYear();

    let classOpts = '<option value="">All Classes</option>';
    for (const c of cfg.classes) {
      classOpts += `<option value="${c.id}" ${filterClassId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
    }

    let secOpts = '<option value="">All Sections</option>';
    for (const sec of cfg.sections) {
      secOpts += `<option value="${sec.id}" ${filterSectionId === sec.id ? 'selected' : ''}>${escapeHtml(sec.name)}</option>`;
    }

    let subOpts = '<option value="">Daily / General Attendance</option>';
    for (const sub of cfg.subjects) {
      subOpts += `<option value="${sub.id}" ${filterSubjectId === sub.id ? 'selected' : ''}>${escapeHtml(sub.name)}</option>`;
    }

    let tableHtml = '';
    if (students.length === 0) {
      tableHtml = renderEmptyState({
        icon: 'clipboard-check',
        title: 'No Active Students Match Filter',
        description: 'Register active students or change your Class / Section filters to mark attendance.'
      });
    } else {
      let rowsHtml = '';
      for (const st of students) {
        const existing = s.attendanceRecords.find(
          (r) => r.date === filterDate && r.studentId === st.id && (r.subjectId || '') === (filterSubjectId || '')
        );
        const currentStatus = existing ? existing.status : 'present';

        let buttonsHtml = '';
        for (const status of ['present', 'absent', 'late', 'leave']) {
          const activeCls = currentStatus === status ? `is-${status}` : '';
          const label = status.charAt(0).toUpperCase() + status.slice(1);
          buttonsHtml += `<button type="button" class="att-toggle-btn ${activeCls}" data-att-stu="${st.id}" data-att-val="${status}" aria-pressed="${currentStatus === status}">${label}</button>`;
        }

        const clsName = erpService.getName(cfg.classes, st.classId);
        const secName = erpService.getName(cfg.sections, st.sectionId);
        rowsHtml += `
          <tr data-att-row="${st.id}">
            <td class="mono">${escapeHtml(st.studentCode)}</td>
            <td><strong>${escapeHtml(st.fullName)}</strong></td>
            <td>${escapeHtml(clsName)} — ${escapeHtml(secName)}</td>
            <td>
              <div class="att-toggle-group" role="group" aria-label="Status for ${escapeHtml(st.fullName)}">${buttonsHtml}</div>
              <input type="hidden" name="att_status_${st.id}" value="${currentStatus}">
            </td>
            <td><input type="text" class="form-control" style="min-height:30px;padding:4px 8px" name="att_rem_${st.id}" value="${escapeHtml(existing?.remarks || '')}" placeholder="Optional note..."></td>
          </tr>`;
      }

      tableHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Student ID</th><th>Student Name</th><th>Class &amp; Section</th><th>Attendance Status</th><th>Remarks / Correction Note</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }

    mount.innerHTML = `
      <div class="form-grid form-grid-3" style="margin-bottom:16px">
        <div class="form-group">
          <label class="form-label" for="att-date">Date</label>
          <input id="att-date" type="date" class="form-control" value="${escapeHtml(filterDate)}">
        </div>
        <div class="form-group">
          <label class="form-label" for="att-class">Class / Grade</label>
          <select id="att-class" class="form-control">${classOpts}</select>
        </div>
        <div class="form-group">
          <label class="form-label" for="att-section">Section / Division</label>
          <select id="att-section" class="form-control">${secOpts}</select>
        </div>
        <div class="form-group">
          <label class="form-label" for="att-subject">Subject (Optional for Daily)</label>
          <select id="att-subject" class="form-control">${subOpts}</select>
        </div>
        <div class="form-group" style="justify-content:flex-end">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-success btn-sm" id="att-all-present">Mark All Present</button>
            <button type="button" class="btn btn-primary btn-sm" id="att-save-btn">Save Attendance</button>
          </div>
        </div>
      </div>
      ${tableHtml}
    `;

    mount.querySelector('#att-date').addEventListener('change', (e) => { filterDate = e.target.value || todayISO(); render(); });
    mount.querySelector('#att-class').addEventListener('change', (e) => { filterClassId = e.target.value; render(); });
    mount.querySelector('#att-section').addEventListener('change', (e) => { filterSectionId = e.target.value; render(); });
    mount.querySelector('#att-subject').addEventListener('change', (e) => { filterSubjectId = e.target.value; render(); });

    mount.querySelectorAll('[data-att-stu]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.attStu;
        const val = btn.dataset.attVal;
        const row = mount.querySelector(`[data-att-row="${sid}"]`);
        row.querySelector(`input[name="att_status_${sid}"]`).value = val;
        row.querySelectorAll('[data-att-stu]').forEach((b) => {
          b.className = 'att-toggle-btn' + (b.dataset.attVal === val ? ` is-${val}` : '');
          b.setAttribute('aria-pressed', String(b.dataset.attVal === val));
        });
      });
    });

    mount.querySelector('#att-all-present')?.addEventListener('click', () => {
      mount.querySelectorAll('[data-att-row]').forEach((row) => {
        const sid = row.dataset.attRow;
        row.querySelector(`input[name="att_status_${sid}"]`).value = 'present';
        row.querySelectorAll('[data-att-stu]').forEach((b) => {
          b.className = 'att-toggle-btn' + (b.dataset.attVal === 'present' ? ' is-present' : '');
          b.setAttribute('aria-pressed', String(b.dataset.attVal === 'present'));
        });
      });
    });

    mount.querySelector('#att-save-btn')?.addEventListener('click', () => {
      if (students.length === 0) return;
      const entries = students.map((st) => ({
        studentId: st.id,
        status: mount.querySelector(`input[name="att_status_${st.id}"]`).value,
        remarks: mount.querySelector(`input[name="att_rem_${st.id}"]`).value.trim()
      }));
      erpService.saveAttendanceBatch({
        date: filterDate,
        academicYearId: activeYear?.id || '',
        classId: filterClassId,
        sectionId: filterSectionId,
        subjectId: filterSubjectId,
        entries
      });
      showToast(`Attendance saved for ${entries.length} student(s) on ${filterDate}.`, 'success');
      render();
    });
  }

  function showSummaryTab(mount, s) {
    const cfg = s.academicConfig;
    const minPct = s.settings.attendanceRules.minimumPercentage;
    const students = getFilteredStudents(s);

    let classOpts = '<option value="">All Classes</option>';
    for (const c of cfg.classes) {
      classOpts += `<option value="${c.id}" ${filterClassId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
    }
    let secOpts = '<option value="">All Sections</option>';
    for (const sec of cfg.sections) {
      secOpts += `<option value="${sec.id}" ${filterSectionId === sec.id ? 'selected' : ''}>${escapeHtml(sec.name)}</option>`;
    }

    let tableHtml = '';
    if (students.length === 0) {
      tableHtml = renderEmptyState({ icon: 'bar-chart-2', title: 'No Students to Summarize', description: 'Register students and record attendance to view monthly percentages.' });
    } else {
      let rowsHtml = '';
      for (const st of students) {
        const monthlyRecs = s.attendanceRecords.filter((r) => r.studentId === st.id && (!summaryMonth || r.date.startsWith(summaryMonth)));
        const allRecs = s.attendanceRecords.filter((r) => r.studentId === st.id);
        const mSum = calculateAttendanceSummary(monthlyRecs, s.settings.attendanceRules);
        const oSum = calculateAttendanceSummary(allRecs, s.settings.attendanceRules);
        const isLow = oSum.total > 0 && oSum.percentage < minPct;

        let standingBadge = renderBadge('neutral', 'No Data');
        if (oSum.total > 0) {
          standingBadge = isLow ? renderBadge('danger', `Low (<${minPct}%)`) : renderBadge('success', 'Satisfactory');
        }

        rowsHtml += `
          <tr>
            <td><strong>${escapeHtml(st.fullName)}</strong><div class="mono text-muted" style="font-size:0.75rem">${escapeHtml(st.studentCode)}</div></td>
            <td>${escapeHtml(erpService.getName(cfg.classes, st.classId))} — ${escapeHtml(erpService.getName(cfg.sections, st.sectionId))}</td>
            <td>${mSum.total}</td>
            <td>${mSum.present}</td>
            <td>${mSum.absent}</td>
            <td>${mSum.late + mSum.leave}</td>
            <td><strong>${mSum.total ? `${mSum.percentage}%` : '—'}</strong></td>
            <td><strong>${oSum.total ? `${oSum.percentage}%` : '—'}</strong></td>
            <td>${standingBadge}</td>
          </tr>`;
      }

      tableHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Student</th><th>Class &amp; Section</th><th>Sessions</th><th>Present</th><th>Absent</th><th>Late / Leave</th><th>Monthly %</th><th>Overall %</th><th>Standing</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }

    mount.innerHTML = `
      <div class="table-toolbar">
        <div class="table-filters">
          <label class="form-label" for="att-sum-month">Month:</label>
          <input id="att-sum-month" type="month" class="form-control" style="width:auto" value="${escapeHtml(summaryMonth)}">
          <select id="att-sum-class" class="form-control" style="width:auto">${classOpts}</select>
          <select id="att-sum-sec" class="form-control" style="width:auto">${secOpts}</select>
        </div>
        <span class="text-muted">Minimum threshold: <strong>${minPct}%</strong></span>
      </div>
      ${tableHtml}
    `;

    mount.querySelector('#att-sum-month').addEventListener('change', (e) => { summaryMonth = e.target.value; render(); });
    mount.querySelector('#att-sum-class').addEventListener('change', (e) => { filterClassId = e.target.value; render(); });
    mount.querySelector('#att-sum-sec').addEventListener('change', (e) => { filterSectionId = e.target.value; render(); });
  }

  function showCorrectionsTab(mount, s) {
    const cfg = s.academicConfig;
    const edited = s.attendanceRecords.filter((r) => r.editHistory && r.editHistory.length > 0);
    if (edited.length === 0) {
      mount.innerHTML = renderEmptyState({
        icon: 'history',
        title: 'No Attendance Corrections Logged',
        description: 'When previously saved attendance records are updated, LUCENT logs every status change here.'
      });
      return;
    }

    let rowsHtml = '';
    for (const r of edited) {
      const st = erpService.findById(s.students, r.studentId);
      const subjectName = r.subjectId ? erpService.getName(cfg.subjects, r.subjectId) : 'Daily';
      const historyLines = r.editHistory
        .map((h, idx) => {
          const apprStatus = h.approvalStatus || 'pending';
          const apprBtn = apprStatus === 'approved'
            ? renderBadge('approved')
            : `${renderBadge('pending')} <button type="button" class="btn btn-secondary btn-xs" data-att-approve="${r.id}" data-att-hidx="${idx}">Approve</button>`;
          return `<div style="margin-bottom:4px">${escapeHtml(h.from)} → <strong>${escapeHtml(h.to)}</strong> (${escapeHtml(h.reason || 'Manual correction')}) · ${formatDateTime(h.at)} ${apprBtn}</div>`;
        })
        .join('');
      rowsHtml += `
        <tr>
          <td>${formatDate(r.date)}</td>
          <td><strong>${escapeHtml(st?.fullName || 'Unknown')}</strong></td>
          <td>${escapeHtml(subjectName)}</td>
          <td>${renderBadge(r.status)}</td>
          <td>${historyLines}</td>
        </tr>`;
    }

    mount.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>Date</th><th>Student</th><th>Subject</th><th>Current Status</th><th>Correction History &amp; Approval</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    mount.querySelectorAll('[data-att-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        erpService.approveAttendanceCorrection(btn.dataset.attApprove, Number(btn.dataset.attHidx));
        showToast('Attendance correction approved.', 'success');
        render();
      });
    });
  }

  function render() {
    const s = store.getState();
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Attendance</h1>
          <p>Mark daily, class-wise, section-wise, and subject-wise attendance with monthly summaries and low-attendance alerts.</p>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'mark' ? 'active' : ''}" data-att-tab="mark">Mark &amp; Edit Attendance</button>
        <button type="button" class="tab-btn ${activeTab === 'summary' ? 'active' : ''}" data-att-tab="summary">Monthly &amp; Student Percentages</button>
        <button type="button" class="tab-btn ${activeTab === 'corrections' ? 'active' : ''}" data-att-tab="corrections">Correction Log</button>
      </div>

      <div class="card">
        <div class="card-body" id="att-tab-mount"></div>
      </div>
    `;

    container.querySelectorAll('[data-att-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.attTab;
        render();
      });
    });

    const mount = container.querySelector('#att-tab-mount');
    if (activeTab === 'mark') showMarkTab(mount, s);
    else if (activeTab === 'summary') showSummaryTab(mount, s);
    else showCorrectionsTab(mount, s);

    refreshIcons(container);
  }

  render();
}
