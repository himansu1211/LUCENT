import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatCurrency, formatDate, formatDateTime, refreshIcons } from '../utils/dom.js';
import { calculateAttendanceSummary, calculateExamResult } from '../utils/calculations.js';
import { exportCsv, printHtmlDocument } from '../utils/export.js';
import { renderBadge } from '../components/badge.js';
import { renderEmptyState } from '../components/empty-state.js';

const reportTypes = [
  { key: 'students', label: 'Students Directory Report' },
  { key: 'admissions', label: 'Admissions Funnel Report' },
  { key: 'academicYears', label: 'Academic Years & Enrollments' },
  { key: 'departments', label: 'Departments & Courses Summary' },
  { key: 'exams', label: 'Examination Results & Performance' },
  { key: 'attendance', label: 'Student Attendance & Thresholds' },
  { key: 'faculty', label: 'Faculty & Teaching Assignments' },
  { key: 'staff', label: 'Employees Directory Report' },
  { key: 'payroll', label: 'Payroll & Pending Salaries' },
  { key: 'clubs', label: 'Clubs & Memberships Report' },
  { key: 'auditLog', label: 'Institutional Audit & Activity Log' }
];

const statusCells = ['active', 'paid', 'pending', 'approved', 'rejected'];

export function renderReports(container) {
  let selectedReport = 'students';
  let filterYearId = '';
  let filterDeptId = '';
  let filterCourseId = '';
  let filterClassId = '';
  let reportChart = null;

  function clearChart() {
    if (reportChart) {
      reportChart.destroy();
      reportChart = null;
    }
  }

  function matchStudentFilters(st) {
    if (filterYearId && st.currentAcademicYearId !== filterYearId) return false;
    if (filterDeptId && st.departmentId !== filterDeptId) return false;
    if (filterCourseId && st.courseId !== filterCourseId) return false;
    if (filterClassId && st.classId !== filterClassId) return false;
    return true;
  }

  function buildReportData(s) {
    const cfg = s.academicConfig;
    const cur = s.settings.payrollRules.currencySymbol;
    const minAtt = s.settings.attendanceRules.minimumPercentage;

    if (selectedReport === 'students') {
      const list = s.students.filter(matchStudentFilters);
      const courseLabels = cfg.courses.map((c) => c.name);
      const courseCounts = cfg.courses.map((c) => list.filter((st) => st.courseId === c.id).length);
      return {
        headers: ['Student Code', 'Full Name', 'Gender', 'Department', 'Course', 'Class', 'Section', 'Session', 'Status'],
        rows: list.map((st) => [
          st.studentCode,
          st.fullName,
          st.gender || '—',
          erpService.getName(cfg.departments, st.departmentId),
          erpService.getName(cfg.courses, st.courseId),
          erpService.getName(cfg.classes, st.classId),
          erpService.getName(cfg.sections, st.sectionId),
          erpService.getName(s.academicYears, st.currentAcademicYearId),
          st.status
        ]),
        chart: {
          label: 'Students by Configured Course',
          labels: courseLabels,
          data: courseCounts
        }
      };
    }

    if (selectedReport === 'admissions') {
      const list = s.admissions.filter((a) => {
        if (filterYearId && a.academicYearId !== filterYearId) return false;
        if (filterDeptId && a.departmentId !== filterDeptId) return false;
        if (filterCourseId && a.courseId !== filterCourseId) return false;
        if (filterClassId && a.classId !== filterClassId) return false;
        return true;
      });
      return {
        headers: ['Application No', 'Applicant', 'Department', 'Course', 'Class', 'Applied Date', 'Status'],
        rows: list.map((a) => [
          a.applicationNo,
          a.applicantName,
          erpService.getName(cfg.departments, a.departmentId),
          erpService.getName(cfg.courses, a.courseId),
          erpService.getName(cfg.classes, a.classId),
          formatDate(a.applicationDate),
          a.status
        ]),
        chart: {
          label: 'Admissions by Status',
          labels: ['Pending', 'Approved', 'Rejected'],
          data: [
            list.filter((a) => a.status === 'pending').length,
            list.filter((a) => a.status === 'approved').length,
            list.filter((a) => a.status === 'rejected').length
          ]
        }
      };
    }

    if (selectedReport === 'academicYears') {
      return {
        headers: ['Academic Year', 'Start Date', 'End Date', 'Status', 'Total Enrollments'],
        rows: s.academicYears.map((y) => [
          y.name,
          formatDate(y.startDate),
          formatDate(y.endDate),
          y.status,
          s.students.filter((st) => st.enrollmentHistory.some((e) => e.academicYearId === y.id)).length
        ])
      };
    }

    if (selectedReport === 'departments') {
      return {
        headers: ['Code', 'Department Name', 'Courses', 'Enrolled Students', 'Status'],
        rows: cfg.departments.map((d) => [
          d.code || '—',
          d.name,
          cfg.courses.filter((c) => c.departmentId === d.id).length,
          s.students.filter((st) => st.departmentId === d.id).length,
          d.status
        ])
      };
    }

    if (selectedReport === 'exams') {
      const rows = [];
      for (const ex of s.examinations) {
        if (filterYearId && ex.academicYearId !== filterYearId) continue;
        if (filterCourseId && ex.courseId !== filterCourseId) continue;
        if (filterClassId && ex.classId !== filterClassId) continue;
        for (const st of s.students) {
          const marks = s.marksRecords.filter((m) => m.examId === ex.id && m.studentId === st.id);
          if (marks.length === 0) continue;
          const res = calculateExamResult(ex, marks, s.settings.gradingRules);
          rows.push([
            ex.name,
            st.fullName,
            `${res.totalObtained} / ${res.totalMax}`,
            `${res.percentage}%`,
            res.grade,
            res.passed ? 'Pass' : 'Fail'
          ]);
        }
      }
      return { headers: ['Examination', 'Student', 'Score', 'Percentage', 'Grade', 'Outcome'], rows };
    }

    if (selectedReport === 'attendance') {
      const list = s.students.filter(matchStudentFilters);
      const rows = list.map((st) => {
        const recs = s.attendanceRecords.filter((r) => r.studentId === st.id);
        const sum = calculateAttendanceSummary(recs, s.settings.attendanceRules);
        let standing = 'Satisfactory';
        if (sum.total === 0) standing = 'No Records';
        else if (sum.percentage < minAtt) standing = `Low (<${minAtt}%)`;

        return [
          st.studentCode,
          st.fullName,
          erpService.getName(cfg.courses, st.courseId),
          erpService.getName(cfg.classes, st.classId),
          sum.total,
          sum.present,
          sum.absent,
          `${sum.percentage}%`,
          standing
        ];
      });
      return { headers: ['Code', 'Student', 'Course', 'Class', 'Sessions', 'Present', 'Absent', 'Attendance %', 'Standing'], rows };
    }

    if (selectedReport === 'faculty') {
      return {
        headers: ['Code', 'Name', 'Department', 'Designation', 'Qualification', 'Assignments', 'Status'],
        rows: s.faculty.map((f) => [
          f.employeeCode,
          f.fullName,
          erpService.getName(cfg.employeeDepartments, f.departmentId),
          erpService.getName(cfg.designations, f.designationId),
          f.qualification || '—',
          s.facultyAssignments.filter((a) => a.facultyId === f.id).length,
          f.status
        ])
      };
    }

    if (selectedReport === 'staff') {
      return {
        headers: ['Code', 'Name', 'Category', 'Department', 'Designation', 'Joining Date', 'Status'],
        rows: s.staff.map((st) => [
          st.employeeCode,
          st.fullName,
          st.category,
          erpService.getName(cfg.employeeDepartments, st.departmentId),
          erpService.getName(cfg.designations, st.designationId),
          formatDate(st.joiningDate),
          st.status
        ])
      };
    }

    if (selectedReport === 'payroll') {
      return {
        headers: ['Month/Year', 'Employee', 'Type', 'Basic', 'Net Salary', 'Status', 'Payment Ref'],
        rows: s.payrollRecords.map((p) => {
          const emp = erpService.getPerson(p.employeeType, p.employeeId);
          return [
            `${p.month}/${p.year}`,
            emp?.fullName || 'Unknown',
            p.employeeType,
            formatCurrency(p.basicSalary, cur),
            formatCurrency(p.netSalary, cur),
            p.status,
            p.transactionRef || '—'
          ];
        }),
        chart: {
          label: 'Payroll Status Totals',
          labels: ['Paid', 'Pending'],
          data: [
            s.payrollRecords.filter((p) => p.status === 'paid').reduce((a, b) => a + b.netSalary, 0),
            s.payrollRecords.filter((p) => p.status === 'pending').reduce((a, b) => a + b.netSalary, 0)
          ]
        }
      };
    }

    if (selectedReport === 'clubs') {
      return {
        headers: ['Code', 'Club Name', 'Category', 'Coordinator', 'Members', 'Capacity', 'Status'],
        rows: s.clubs.map((c) => [
          c.code,
          c.name,
          c.category,
          c.facultyCoordinatorId ? erpService.getName(s.faculty, c.facultyCoordinatorId) : '—',
          s.clubMemberships.filter((m) => m.clubId === c.id && m.status === 'active').length,
          c.capacity,
          c.status
        ])
      };
    }

    if (selectedReport === 'auditLog') {
      return {
        headers: ['Date & Time', 'User', 'Module', 'Action', 'Summary', 'Previous Value', 'New Value'],
        rows: s.activityLog.map((act) => [
          formatDateTime(act.timestamp),
          act.user || 'Administrator',
          act.module,
          act.action,
          act.summary,
          act.previousValue || '—',
          act.newValue || '—'
        ])
      };
    }

    return { headers: [], rows: [] };
  }

  function render() {
    clearChart();
    const s = store.getState();
    const cfg = s.academicConfig;
    const report = buildReportData(s);
    const meta = reportTypes.find((r) => r.key === selectedReport);

    let reportOpts = '';
    for (const r of reportTypes) {
      reportOpts += `<option value="${r.key}" ${selectedReport === r.key ? 'selected' : ''}>${escapeHtml(r.label)}</option>`;
    }

    const showAcademicFilters = ['students', 'admissions', 'exams', 'attendance'].includes(selectedReport);
    let dynamicFiltersHtml = '';
    if (showAcademicFilters) {
      let yrOpts = '<option value="">All Academic Years</option>';
      for (const y of s.academicYears) {
        yrOpts += `<option value="${y.id}" ${filterYearId === y.id ? 'selected' : ''}>${escapeHtml(y.name)}</option>`;
      }
      let deptOpts = '<option value="">All Departments</option>';
      for (const d of cfg.departments) {
        deptOpts += `<option value="${d.id}" ${filterDeptId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`;
      }
      let crsOpts = '<option value="">All Courses</option>';
      for (const c of cfg.courses) {
        crsOpts += `<option value="${c.id}" ${filterCourseId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
      }
      let clsOpts = '<option value="">All Classes</option>';
      for (const c of cfg.classes) {
        clsOpts += `<option value="${c.id}" ${filterClassId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
      }
      dynamicFiltersHtml = `
        <select id="rep-yr-sel" class="form-control" style="width:auto" aria-label="Filter by academic year">${yrOpts}</select>
        <select id="rep-dept-sel" class="form-control" style="width:auto" aria-label="Filter by department">${deptOpts}</select>
        <select id="rep-crs-sel" class="form-control" style="width:auto" aria-label="Filter by course">${crsOpts}</select>
        <select id="rep-cls-sel" class="form-control" style="width:auto" aria-label="Filter by class">${clsOpts}</select>
      `;
    }

    let chartCardHtml = '';
    if (report.chart && report.chart.labels.length > 0) {
      chartCardHtml = `
        <div class="card" style="margin-bottom:16px">
          <div class="card-header"><h2 class="card-title">${escapeHtml(report.chart.label)}</h2></div>
          <div class="card-body"><div class="chart-box" style="height:220px"><canvas id="rep-chart-canvas"></canvas></div></div>
        </div>`;
    }

    let bodyHtml = '';
    if (report.rows.length === 0) {
      bodyHtml = renderEmptyState({
        icon: 'bar-chart-3',
        title: 'No Data Available for Report',
        description: 'Add records in the corresponding module or load the sample dataset to populate this report.'
      });
    } else {
      const thHtml = report.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
      let tbodyHtml = '';
      for (const row of report.rows) {
        let cellsHtml = '';
        for (const cell of row) {
          cellsHtml += statusCells.includes(cell) ? `<td>${renderBadge(cell)}</td>` : `<td>${escapeHtml(cell)}</td>`;
        }
        tbodyHtml += `<tr>${cellsHtml}</tr>`;
      }
      bodyHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr>${thHtml}</tr></thead>
            <tbody>${tbodyHtml}</tbody>
          </table>
        </div>`;
    }

    const disableExport = report.rows.length === 0 ? 'disabled' : '';

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Reports &amp; Analytics</h1>
          <p>Dynamic reports synchronized with configured departments, courses, academic years, and institutional records.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="rep-export-csv" ${disableExport}>Export CSV</button>
          <button type="button" class="btn btn-primary btn-sm" id="rep-print-btn" ${disableExport}>Print Report</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div class="table-toolbar" style="margin-bottom:0">
            <div class="table-filters">
              <label class="form-label" for="rep-type-sel">Report Category:</label>
              <select id="rep-type-sel" class="form-control" style="width:auto;min-width:260px">${reportOpts}</select>
              ${dynamicFiltersHtml}
            </div>
            <span class="badge badge-teal">${report.rows.length} row(s)</span>
          </div>
        </div>
      </div>

      ${chartCardHtml}

      <div class="card" id="printable-report">
        <div class="card-header">
          <div>
            <h2 class="card-title">${escapeHtml(meta?.label || 'Report')}</h2>
            <div class="text-muted" style="font-size:0.75rem">Generated ${formatDateTime(new Date().toISOString())} · ${report.rows.length} row(s)</div>
          </div>
          <span class="text-muted">${escapeHtml(s.institution.name)}</span>
        </div>
        <div class="card-body">${bodyHtml}</div>
      </div>
    `;

    container.querySelector('#rep-type-sel').addEventListener('change', (e) => { selectedReport = e.target.value; render(); });
    container.querySelector('#rep-yr-sel')?.addEventListener('change', (e) => { filterYearId = e.target.value; render(); });
    container.querySelector('#rep-dept-sel')?.addEventListener('change', (e) => { filterDeptId = e.target.value; render(); });
    container.querySelector('#rep-crs-sel')?.addEventListener('change', (e) => { filterCourseId = e.target.value; render(); });
    container.querySelector('#rep-cls-sel')?.addEventListener('change', (e) => { filterClassId = e.target.value; render(); });
    container.querySelector('#rep-export-csv').addEventListener('click', () => {
      exportCsv(`lucent_${selectedReport}_report.csv`, report.headers, report.rows);
    });
    container.querySelector('#rep-print-btn').addEventListener('click', () => {
      printHtmlDocument(meta?.label || 'Report', container.querySelector('#printable-report').outerHTML);
    });

    if (report.chart && report.chart.labels.length > 0 && window.Chart) {
      const total = report.chart.data.reduce((a, b) => a + b, 0);
      const barLabelsPlugin = {
        id: 'repBarLabels',
        afterDatasetsDraw(chart) {
          const { ctx } = chart;
          const metaSet = chart.getDatasetMeta(0);
          ctx.save();
          ctx.font = '600 11px Inter, sans-serif';
          ctx.fillStyle = document.documentElement.dataset.theme === 'dark' ? '#EAEFE7' : '#30382F';
          ctx.textAlign = 'center';
          metaSet.data.forEach((bar, i) => {
            const val = report.chart.data[i] || 0;
            const pct = total > 0 ? Math.round((val / total) * 100) : 0;
            ctx.fillText(`${val} (${pct}%)`, bar.x, bar.y - 6);
          });
          ctx.restore();
        }
      };

      const ctx = container.querySelector('#rep-chart-canvas');
      if (ctx) {
        reportChart = new window.Chart(ctx, {
          type: 'bar',
          data: {
            labels: report.chart.labels,
            datasets: [{ label: report.chart.label, data: report.chart.data, backgroundColor: '#556B50', borderRadius: 4 }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 22 } },
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
          },
          plugins: [barLabelsPlugin]
        });
      }
    }

    refreshIcons(container);
  }

  render();
  return clearChart;
}
