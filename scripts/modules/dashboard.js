import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatCurrency, formatDate, formatDateTime, refreshIcons } from '../utils/dom.js';
import { calculateAttendanceSummary } from '../utils/calculations.js';
import { renderBadge } from '../components/badge.js';

export function renderDashboard(container) {
  let deptChart = null;
  let attChart = null;
  let payChart = null;
  let filterYearId = '';

  function clearCharts() {
    if (deptChart) { deptChart.destroy(); deptChart = null; }
    if (attChart) { attChart.destroy(); attChart = null; }
    if (payChart) { payChart.destroy(); payChart = null; }
  }

  function render() {
    clearCharts();
    const s = store.getState();
    const cfg = s.academicConfig;
    const activeYr = erpService.getActiveAcademicYear();
    const cur = s.settings.payrollRules.currencySymbol;

    const scopedStudents = filterYearId
      ? s.students.filter((st) => st.currentAcademicYearId === filterYearId)
      : s.students;
    const scopedAdmissions = filterYearId
      ? s.admissions.filter((a) => a.academicYearId === filterYearId)
      : s.admissions;
    const scopedAttendance = filterYearId
      ? s.attendanceRecords.filter((a) => a.academicYearId === filterYearId)
      : s.attendanceRecords;
    const scopedExams = filterYearId
      ? s.examinations.filter((e) => e.academicYearId === filterYearId)
      : s.examinations;

    const studentCount = scopedStudents.filter((st) => st.status === 'active').length;
    const facultyCount = s.faculty.filter((f) => f.status === 'active').length;
    const staffCount = s.staff.filter((sf) => sf.status === 'active').length;
    const totalPeople = studentCount + facultyCount + staffCount;
    const pendingAdmissions = scopedAdmissions.filter((a) => a.status === 'pending').length;
    const attSummary = calculateAttendanceSummary(scopedAttendance, s.settings.attendanceRules);

    let paidTotal = 0;
    let pendingTotal = 0;
    let pendingCount = 0;
    for (const p of s.payrollRecords) {
      if (p.status === 'paid') paidTotal += p.netSalary;
      else {
        pendingTotal += p.netSalary;
        pendingCount += 1;
      }
    }

    const upcomingExams = scopedExams.filter((e) => e.status === 'scheduled' || e.status === 'ongoing');

    let admissionsHtml = '<p class="text-muted" style="margin:0">No admission applications recorded.</p>';
    if (scopedAdmissions.length > 0) {
      admissionsHtml = '<ul class="activity-list">';
      for (const a of scopedAdmissions.slice(0, 5)) {
        admissionsHtml += `<li class="activity-item"><div><strong>${escapeHtml(a.applicantName)}</strong><div class="text-muted">${escapeHtml(a.applicationNo)}</div></div>${renderBadge(a.status)}</li>`;
      }
      admissionsHtml += '</ul>';
    }

    let examsHtml = '<p class="text-muted" style="margin:0">No upcoming examinations scheduled.</p>';
    if (upcomingExams.length > 0) {
      examsHtml = '<ul class="activity-list">';
      for (const ex of upcomingExams.slice(0, 5)) {
        examsHtml += `<li class="activity-item"><div><strong>${escapeHtml(ex.name)}</strong><div class="text-muted">${formatDate(ex.startDate)}</div></div>${renderBadge(ex.status)}</li>`;
      }
      examsHtml += '</ul>';
    }

    const calendarEvents = [...(s.academicCalendar || [])].sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
    let calendarHtml = '<p class="text-muted" style="margin:0">No holidays or calendar events scheduled.</p>';
    if (calendarEvents.length > 0) {
      calendarHtml = '<ul class="activity-list">';
      for (const ev of calendarEvents.slice(0, 5)) {
        const dateRange = ev.endDate && ev.endDate !== ev.startDate ? `${formatDate(ev.startDate)} – ${formatDate(ev.endDate)}` : formatDate(ev.startDate);
        calendarHtml += `<li class="activity-item"><div><strong>${escapeHtml(ev.title)}</strong><div class="text-muted">${dateRange}</div></div><span class="badge badge-neutral">${escapeHtml(ev.type || 'Event')}</span></li>`;
      }
      calendarHtml += '</ul>';
    }

    let activityHtml = '<p class="text-muted" style="margin:0">Activity will show up here as you add or edit records.</p>';
    if (s.activityLog.length > 0) {
      activityHtml = '<ul class="activity-list">';
      for (const act of s.activityLog.slice(0, 6)) {
        let changeLine = '';
        if (act.previousValue || act.newValue) {
          changeLine = `<div class="text-muted" style="font-size:0.75rem">${escapeHtml(act.previousValue || '—')} &rarr; ${escapeHtml(act.newValue || '—')}</div>`;
        }
        activityHtml += `
          <li class="activity-item">
            <div>
              <strong>${escapeHtml(act.module)} · ${escapeHtml(act.action)}:</strong> ${escapeHtml(act.summary)}
              ${changeLine}
              <div class="text-muted" style="font-size:0.72rem">By ${escapeHtml(act.user || 'Administrator')}</div>
            </div>
            <span class="activity-time">${formatDateTime(act.timestamp)}</span>
          </li>`;
      }
      activityHtml += '</ul>';
    }

    // keep the counts visible below the chart
    const attItems = [
      { label: 'Present', value: attSummary.present, color: '#556B50' },
      { label: 'Absent', value: attSummary.absent, color: '#9E2A23' },
      { label: 'Late', value: attSummary.late, color: '#D8C69A' },
      { label: 'Leave', value: attSummary.leave, color: '#747B70' }
    ];
    let attLegendHtml = '';
    for (const item of attItems) {
      const pct = attSummary.total > 0 ? Math.round((item.value / attSummary.total) * 1000) / 10 : 0;
      attLegendHtml += `
        <div class="chart-legend-item">
          <span class="chart-legend-label">
            <span class="chart-swatch" style="background:${item.color}"></span>
            <span>${item.label}</span>
          </span>
          <span><strong>${item.value}</strong> (${pct}%)</span>
        </div>`;
    }

    const sessionBadgeClass = activeYr ? 'badge-teal' : 'badge-warning';
    const sessionLabel = activeYr ? `Active Session: ${escapeHtml(activeYr.name)}` : 'No Active Academic Year';
    const attDisplay = attSummary.total ? `${attSummary.percentage}%` : '—';

    let yearOpts = '<option value="">All Academic Sessions</option>';
    for (const y of s.academicYears) {
      yearOpts += `<option value="${y.id}" ${filterYearId === y.id ? 'selected' : ''}>${escapeHtml(y.name)}</option>`;
    }

    const pendingCorrections = s.attendanceRecords.reduce(
      (sum, r) => sum + (r.editHistory || []).filter((h) => (h.approvalStatus || 'pending') === 'pending').length,
      0
    );
    const submittedExamsCount = s.examinations.filter((e) => e.marksStatus === 'Submitted').length;
    const actionQueue = [];
    if (pendingAdmissions > 0) actionQueue.push({ label: `${pendingAdmissions} pending admission(s) awaiting decision`, href: '#/admissions', cta: 'Review' });
    if (pendingCount > 0) actionQueue.push({ label: `${pendingCount} payroll item(s) awaiting completion`, href: '#/payroll', cta: 'Process' });
    if (submittedExamsCount > 0) actionQueue.push({ label: `${submittedExamsCount} exam marks sheet(s) awaiting approval lock`, href: '#/examinations', cta: 'Approve' });
    if (pendingCorrections > 0) actionQueue.push({ label: `${pendingCorrections} attendance correction(s) pending review`, href: '#/attendance', cta: 'Verify' });

    let pendingActionsHtml = '';
    if (actionQueue.length > 0) {
      pendingActionsHtml = `
        <div class="card" style="margin-bottom:16px">
          <div class="card-header"><h2 class="card-title">Upcoming &amp; Pending Actions (${actionQueue.length})</h2></div>
          <div class="card-body">
            <ul class="activity-list">
              ${actionQueue.map((item) => `<li class="activity-item"><span>${escapeHtml(item.label)}</span><a href="${item.href}" class="btn btn-secondary btn-xs">${escapeHtml(item.cta)}</a></li>`).join('')}
            </ul>
          </div>
        </div>`;
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Dashboard</h1>
          <p>${escapeHtml(s.institution.name)}</p>
        </div>
        <div class="page-actions">
          <select id="dash-year-filter" class="form-control" style="width:auto" aria-label="Filter dashboard by academic year">${yearOpts}</select>
          <a href="#/academic-configuration" class="btn btn-secondary btn-sm">Academic Config</a>
          <a href="#/admissions" class="btn btn-primary btn-sm">New Admission</a>
        </div>
      </div>

      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="stat-card">
          <div>
            <div class="stat-label">Active Students</div>
            <div class="stat-value">${studentCount}</div>
            <div class="stat-sub">${pendingAdmissions} pending admission(s)</div>
          </div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Faculty &amp; Staff</div>
            <div class="stat-value">${facultyCount} <span class="text-muted" style="font-size:1rem">/ ${staffCount}</span></div>
            <div class="stat-sub">${facultyCount} faculty · ${staffCount} staff · ${totalPeople} total people</div>
          </div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Attendance Rate</div>
            <div class="stat-value">${attDisplay}</div>
            <div class="stat-sub">${attSummary.total} recorded session entries</div>
          </div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">Pending Payroll</div>
            <div class="stat-value">${formatCurrency(pendingTotal, cur)}</div>
            <div class="stat-sub">${pendingCount} pending · ${formatCurrency(paidTotal, cur)} paid</div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <h2 class="card-title">Quick Actions</h2>
          <span class="badge ${sessionBadgeClass}">${sessionLabel}</span>
        </div>
        <div class="card-body">
          <div class="quick-actions-grid">
            <a href="#/academic-configuration" class="quick-action-tile">Configure Structure</a>
            <a href="#/students" class="quick-action-tile">Register Student</a>
            <a href="#/attendance" class="quick-action-tile">Mark Attendance</a>
            <a href="#/examinations" class="quick-action-tile">Enter Exam Marks</a>
            <a href="#/payroll" class="quick-action-tile">Manage Payroll</a>
            <a href="#/mail" class="quick-action-tile">Compose Mail</a>
          </div>
        </div>
      </div>

      <div class="grid grid-3" style="margin-bottom:16px">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Enrollment by Department</h2></div>
          <div class="card-body"><div class="chart-box"><canvas id="dash-dept-chart"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h2 class="card-title">Attendance Distribution</h2></div>
          <div class="card-body">
            <div class="doughnut-wrap"><canvas id="dash-att-chart"></canvas></div>
            <div class="chart-legend-list">${attLegendHtml}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2 class="card-title">Payroll Expenditure</h2></div>
          <div class="card-body"><div class="chart-box"><canvas id="dash-pay-chart"></canvas></div></div>
        </div>
      </div>

      ${pendingActionsHtml}

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Recent Admissions</h2>
            <a href="#/admissions" class="btn btn-link btn-xs">View All</a>
          </div>
          <div class="card-body">${admissionsHtml}</div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Upcoming Examinations</h2>
            <a href="#/examinations" class="btn btn-link btn-xs">Manage</a>
          </div>
          <div class="card-body">${examsHtml}</div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Academic Calendar &amp; Holidays</h2>
            <a href="#/academic-calendar" class="btn btn-link btn-xs">View Calendar</a>
          </div>
          <div class="card-body">${calendarHtml}</div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Institutional Activity &amp; Audit Log</h2>
            <a href="#/reports" class="btn btn-link btn-xs">Full Log</a>
          </div>
          <div class="card-body">${activityHtml}</div>
        </div>
      </div>
    `;

    if (window.Chart) {
      const deptLabels = cfg.departments.length ? cfg.departments.map((d) => d.name) : ['Unconfigured'];
      const deptCounts = cfg.departments.length
        ? cfg.departments.map((d) => scopedStudents.filter((st) => st.departmentId === d.id).length)
        : [studentCount];
      const totalDeptStudents = deptCounts.reduce((a, b) => a + b, 0);

      const barLabelsPlugin = {
        id: 'barLabels',
        afterDatasetsDraw(chart) {
          const { ctx } = chart;
          const meta = chart.getDatasetMeta(0);
          ctx.save();
          ctx.font = '600 11px Inter, sans-serif';
          ctx.fillStyle = document.documentElement.dataset.theme === 'dark' ? '#EAEFE7' : '#30382F';
          ctx.textAlign = 'center';
          meta.data.forEach((bar, i) => {
            const val = deptCounts[i] || 0;
            const pct = totalDeptStudents > 0 ? Math.round((val / totalDeptStudents) * 100) : 0;
            ctx.fillText(`${val} (${pct}%)`, bar.x, bar.y - 6);
          });
          ctx.restore();
        }
      };

      const deptCtx = container.querySelector('#dash-dept-chart');
      if (deptCtx) {
        deptChart = new window.Chart(deptCtx, {
          type: 'bar',
          data: {
            labels: deptLabels,
            datasets: [{ label: 'Students', data: deptCounts, backgroundColor: '#556B50', borderRadius: 4 }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 22 } },
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
          },
          plugins: [barLabelsPlugin]
        });
      }

      const centerPctText = attSummary.total > 0 ? `${attSummary.percentage}%` : '0%';
      const centerTextPlugin = {
        id: 'centerText',
        afterDraw(chart) {
          const { ctx, chartArea } = chart;
          if (!chartArea) return;
          const cx = (chartArea.left + chartArea.right) / 2;
          const cy = (chartArea.top + chartArea.bottom) / 2;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#263238';
          ctx.font = '700 20px Inter, sans-serif';
          ctx.fillText(centerPctText, cx, cy - 7);
          ctx.fillStyle = '#64757D';
          ctx.font = '600 11px Inter, sans-serif';
          ctx.fillText('Attendance', cx, cy + 12);
          ctx.restore();
        }
      };

      const attCtx = container.querySelector('#dash-att-chart');
      if (attCtx) {
        attChart = new window.Chart(attCtx, {
          type: 'doughnut',
          data: {
            labels: attItems.map((i) => i.label),
            datasets: [{
              data: attItems.map((i) => i.value),
              backgroundColor: attItems.map((i) => i.color),
              borderWidth: 2,
              borderColor: '#FFFFFF'
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: { legend: { display: false } }
          },
          plugins: [centerTextPlugin]
        });
      }

      const payCtx = container.querySelector('#dash-pay-chart');
      if (payCtx) {
        payChart = new window.Chart(payCtx, {
          type: 'bar',
          data: {
            labels: ['Paid', 'Pending'],
            datasets: [{
              label: `Amount (${cur})`,
              data: [paidTotal, pendingTotal],
              backgroundColor: ['#556B50', '#D8C69A'],
              borderRadius: 4
            }]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
        });
      }
    }

    container.querySelector('#dash-year-filter')?.addEventListener('change', (e) => {
      filterYearId = e.target.value;
      render();
    });
    refreshIcons(container);
  }

  render();
  return clearCharts;
}
