import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, readFileAsDataUrl, refreshIcons, renderAvatar, todayISO, uid } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { calculateAttendanceSummary, calculateExamResult } from '../utils/calculations.js';
import { printHtmlDocument, exportCsv } from '../utils/export.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect, fieldTextarea } from '../components/form-field.js';

export function renderStudents(container) {
  let selectedStudentId = null;
  let profileTab = 'overview';

  function openStudentModal(existing = null) {
    const s = store.getState();
    const cfg = s.academicConfig;
    const activeYear = erpService.getActiveAcademicYear();
    let photoDataUrl = existing?.photoDataUrl || '';
    const courseDocs = existing ? { ...(existing.courseDocuments || {}) } : {};
    const customFields = existing ? (existing.customFields || []).map((cf) => ({ ...cf })) : [];

    openModal({
      title: existing ? `Edit Student Profile — ${existing.fullName}` : 'Register New Student',
      size: 'lg',
      bodyHtml: `
        <form id="stu-form" novalidate>
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
            <div id="stu-photo-preview">${renderAvatar(existing?.fullName || 'ST', photoDataUrl, true)}</div>
            <div>
              <label class="btn btn-secondary btn-xs" style="cursor:pointer">
                <span>Upload Photograph</span>
                <input type="file" id="stu-photo-input" accept="image/*" hidden>
              </label>
              <div class="form-help">Optional student portrait for profile.</div>
            </div>
          </div>

          <div class="form-grid">
            ${fieldInput({ name: 'fullName', label: 'Full Name', value: existing?.fullName || '', required: true })}
            ${fieldInput({ name: 'registrationNo', label: 'Registration Number', value: existing?.registrationNo || '', placeholder: 'Auto-generated if blank' })}
            ${fieldInput({ name: 'dob', label: 'Date of Birth', type: 'date', value: existing?.dob || '', required: true })}
            ${fieldSelect({
              name: 'gender',
              label: 'Gender',
              value: existing?.gender || '',
              options: [
                { value: 'Female', label: 'Female' },
                { value: 'Male', label: 'Male' },
                { value: 'Other', label: 'Other' }
              ]
            })}
            ${fieldInput({ name: 'bloodGroup', label: 'Blood Group', value: existing?.bloodGroup || '', placeholder: 'e.g. O+' })}
            ${fieldSelect({
              name: 'status',
              label: 'Student Status',
              value: existing?.status || 'active',
              required: true,
              options: [
                { value: 'enrolled', label: 'Enrolled' },
                { value: 'active', label: 'Active' },
                { value: 'graduated', label: 'Graduated' },
                { value: 'alumni', label: 'Alumni' },
                { value: 'withdrawn', label: 'Withdrawn' },
                { value: 'suspended', label: 'Suspended' },
                { value: 'archived', label: 'Archived' }
              ]
            })}
            ${fieldInput({ name: 'email', label: 'Student Email', type: 'email', value: existing?.email || '', required: true })}
            ${fieldInput({ name: 'phone', label: 'Student Phone', value: existing?.phone || '', required: true })}
            ${fieldInput({ name: 'guardianName', label: 'Parent / Guardian Name', value: existing?.guardianName || '', required: true })}
            ${fieldInput({ name: 'guardianRelation', label: 'Relationship', value: existing?.guardianRelation || 'Father' })}
            ${fieldInput({ name: 'guardianPhone', label: 'Guardian Phone', value: existing?.guardianPhone || '', required: true })}
            ${fieldInput({ name: 'guardianEmail', label: 'Guardian Email', type: 'email', value: existing?.guardianEmail || '' })}
            ${fieldSelect({
              name: 'currentAcademicYearId',
              label: 'Academic Year',
              value: existing?.currentAcademicYearId || activeYear?.id || '',
              options: s.academicYears.map((y) => ({ value: y.id, label: y.name }))
            })}
            ${fieldSelect({
              name: 'departmentId',
              label: 'Department',
              value: existing?.departmentId || '',
              options: cfg.departments.filter((d) => d.status === 'active').map((d) => ({ value: d.id, label: d.name }))
            })}
            ${fieldSelect({
              name: 'courseId',
              label: 'Course / Programme',
              value: existing?.courseId || '',
              options: cfg.courses.filter((c) => c.status === 'active').map((c) => ({ value: c.id, label: c.name }))
            })}
            ${fieldSelect({
              name: 'classId',
              label: 'Class / Grade',
              value: existing?.classId || '',
              options: cfg.classes.filter((c) => c.status === 'active').map((c) => ({ value: c.id, label: c.name }))
            })}
            ${fieldSelect({
              name: 'sectionId',
              label: 'Section / Division',
              value: existing?.sectionId || '',
              options: cfg.sections.filter((sec) => sec.status === 'active').map((sec) => ({ value: sec.id, label: sec.name }))
            })}
            ${fieldSelect({
              name: 'semesterId',
              label: 'Semester / Term',
              value: existing?.semesterId || '',
              options: cfg.semesters.filter((sem) => sem.status === 'active').map((sem) => ({ value: sem.id, label: sem.name }))
            })}
            ${fieldSelect({
              name: 'batchId',
              label: 'Batch',
              value: existing?.batchId || '',
              options: cfg.batches.filter((b) => b.status === 'active').map((b) => ({ value: b.id, label: b.name }))
            })}
            ${fieldInput({ name: 'admissionDate', label: 'Admission Date', type: 'date', value: existing?.admissionDate || todayISO() })}
            ${fieldTextarea({ name: 'address', label: 'Residential Address', value: existing?.address || '', rows: 2 })}
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--color-border)">
            <strong style="font-size:0.84375rem;display:block;margin-bottom:8px">Course Document Requirements</strong>
            <div id="stu-course-docs"></div>
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--color-border)">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
              <strong style="font-size:0.84375rem">Additional Student Information</strong>
              <button type="button" class="btn btn-secondary btn-xs" id="stu-add-custom-field">Add Field</button>
            </div>
            <div id="stu-custom-fields"></div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="submit" form="stu-form" class="btn btn-primary">${existing ? 'Save Changes' : 'Register Student'}</button>
      `,
      onMount(overlay, close) {
        const form = overlay.querySelector('#stu-form');
        const cDocMount = overlay.querySelector('#stu-course-docs');
        const customMount = overlay.querySelector('#stu-custom-fields');

        function renderCourseDocs() {
          const courseId = form.elements.courseId.value;
          const reqs = erpService.getCourseDocuments(courseId);
          if (reqs.length === 0) {
            cDocMount.innerHTML = '<p class="text-muted" style="font-size:0.8125rem">No document fields enabled for this course in Academic Configuration.</p>';
            return;
          }
          let html = '<div class="form-grid">';
          reqs.forEach((reqItem, idx) => {
            const uploaded = courseDocs[reqItem.name];
            const badge = reqItem.required ? '<span class="badge badge-danger">Mandatory</span>' : '<span class="badge badge-neutral">Optional</span>';
            const statusText = uploaded
              ? `<div class="text-secondary" style="font-size:0.75rem;margin-top:4px">${escapeHtml(uploaded.name)} <button type="button" class="btn-link" data-rm-scdoc="${escapeHtml(reqItem.name)}">Remove</button></div>`
              : `<div class="text-muted" style="font-size:0.75rem;margin-top:4px">Not uploaded</div>`;
            html += `
              <div class="form-group" style="padding:10px;border:1px solid var(--color-border);border-radius:var(--radius-sm)">
                <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                  <span class="form-label">${escapeHtml(reqItem.name)}</span>${badge}
                </div>
                <input type="file" id="st_cd_${idx}" class="form-control" style="padding:4px" data-st-cdoc="${escapeHtml(reqItem.name)}">
                ${statusText}
              </div>`;
          });
          html += '</div>';
          cDocMount.innerHTML = html;

          cDocMount.querySelectorAll('[data-st-cdoc]').forEach((inp) => {
            inp.addEventListener('change', async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const dataUrl = await readFileAsDataUrl(file);
              courseDocs[inp.dataset.stCdoc] = {
                name: file.name,
                sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                dataUrl
              };
              renderCourseDocs();
            });
          });
          cDocMount.querySelectorAll('[data-rm-scdoc]').forEach((btn) => {
            btn.addEventListener('click', () => {
              delete courseDocs[btn.dataset.rmScdoc];
              renderCourseDocs();
            });
          });
        }

        function renderCustomFields() {
          if (customFields.length === 0) {
            customMount.innerHTML = '<p class="text-muted" style="font-size:0.8125rem;margin:0">No additional fields added.</p>';
            return;
          }
          let html = '';
          customFields.forEach((cf, i) => {
            html += `
              <div style="display:grid;grid-template-columns:1fr 1.5fr auto;gap:8px;margin-bottom:8px">
                <input type="text" class="form-control" data-cf-idx="${i}" data-cf-key="label" value="${escapeHtml(cf.label)}" placeholder="Field Name (e.g. Scholarship)">
                <input type="text" class="form-control" data-cf-idx="${i}" data-cf-key="value" value="${escapeHtml(cf.value)}" placeholder="Value">
                <button type="button" class="btn btn-ghost btn-xs" data-cf-del="${i}">Remove</button>
              </div>`;
          });
          customMount.innerHTML = html;
          customMount.querySelectorAll('[data-cf-idx]').forEach((inp) => {
            inp.addEventListener('input', () => {
              customFields[Number(inp.dataset.cfIdx)][inp.dataset.cfKey] = inp.value;
            });
          });
          customMount.querySelectorAll('[data-cf-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
              customFields.splice(Number(btn.dataset.cfDel), 1);
              renderCustomFields();
            });
          });
        }

        form.elements.courseId.addEventListener('change', renderCourseDocs);
        overlay.querySelector('#stu-add-custom-field').addEventListener('click', () => {
          customFields.push({ label: '', value: '' });
          renderCustomFields();
        });
        renderCourseDocs();
        renderCustomFields();

        overlay.querySelector('#stu-photo-input').addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          photoDataUrl = await readFileAsDataUrl(file);
          overlay.querySelector('#stu-photo-preview').innerHTML = renderAvatar(
            overlay.querySelector('[name="fullName"]').value || 'ST',
            photoDataUrl,
            true
          );
        });

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(form, {
            fullName: { required: true, label: 'Full Name' },
            dob: { required: true, label: 'Date of Birth' },
            email: { required: true, email: true, label: 'Student Email' },
            phone: { required: true, phone: true, label: 'Student Phone' },
            guardianName: { required: true, label: 'Guardian Name' },
            guardianPhone: { required: true, phone: true, label: 'Guardian Phone' },
            guardianEmail: { email: true, label: 'Guardian Email' }
          });
          if (!res.valid) return;

          const dup = erpService.findDuplicatePerson({
            kind: 'student',
            email: res.data.email,
            registrationNo: res.data.registrationNo,
            excludeId: existing?.id
          });
          if (dup) {
            showToast(dup.reason, 'warning');
            return;
          }

          const saved = erpService.saveStudent({
            ...res.data,
            photoDataUrl,
            courseDocuments: courseDocs,
            customFields: customFields.filter((cf) => cf.label.trim() || cf.value.trim()),
            admissionYearId: existing?.admissionYearId || res.data.currentAcademicYearId,
            id: existing?.id
          });
          close();
          showToast(`Student ${saved.fullName} saved.`, 'success');
          render();
        });
      }
    });
  }

  function openEditIdCardModal(stu, cardState, onSaveLocal) {
    const instName = store.getState().institution.name;
    openModal({
      title: `Edit Student ID Card — ${stu.fullName}`,
      size: 'md',
      bodyHtml: `
        <form id="id-edit-form" novalidate>
          <div class="form-grid">
            ${fieldInput({ name: 'institutionTitle', label: 'Institution Header Name', value: cardState.institutionTitle || instName, required: true, spanFull: true })}
            ${fieldInput({ name: 'cardTitle', label: 'Card Subtitle', value: cardState.cardTitle || 'STUDENT IDENTITY CARD', required: true })}
            ${fieldInput({ name: 'validUntil', label: 'Valid Until', value: cardState.validUntil || '', placeholder: 'e.g. May 2029' })}
            ${fieldTextarea({ name: 'cardNotes', label: 'Card Footer / Instructions', value: cardState.cardNotes || '', rows: 2 })}
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="id-edit-form" class="btn btn-primary">Apply Changes</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#id-edit-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const next = {
            ...cardState,
            institutionTitle: String(fd.get('institutionTitle') || instName).trim(),
            cardTitle: String(fd.get('cardTitle') || 'STUDENT IDENTITY CARD').trim(),
            validUntil: String(fd.get('validUntil') || '').trim(),
            cardNotes: String(fd.get('cardNotes') || '').trim()
          };
          onSaveLocal(next);
          close();
        });
      }
    });
  }

  function showProfileView(stu) {
    const s = store.getState();
    const cfg = s.academicConfig;
    const ctx = erpService.getAcademicContextLabels(stu);
    const attRecords = s.attendanceRecords.filter((r) => r.studentId === stu.id);
    const attSummary = calculateAttendanceSummary(attRecords, s.settings.attendanceRules);
    const minAtt = s.settings.attendanceRules.minimumPercentage;

    const studentExams = s.examinations.filter(
      (ex) =>
        s.marksRecords.some((m) => m.examId === ex.id && m.studentId === stu.id) ||
        s.uploadedMarksheets.some((u) => u.examId === ex.id && u.studentId === stu.id) ||
        ex.classId === stu.classId
    );

    const tabs = [
      { key: 'overview', label: 'Overview' },
      { key: 'history', label: 'Academic History' },
      { key: 'attendance', label: 'Attendance' },
      { key: 'exams', label: 'Exams & Marksheets' },
      { key: 'docs', label: 'Documents & Certificates' },
      { key: 'idcard', label: 'Student ID Card' }
    ];

    let tabContentHtml = '';

    if (profileTab === 'overview') {
      const clubs = s.clubMemberships
        .filter((m) => m.personType === 'student' && m.personId === stu.id && m.status === 'active')
        .map((m) => ({ club: erpService.findById(s.clubs, m.clubId), role: m.role }))
        .filter((x) => x.club);

      const clubsText = clubs.length ? clubs.map((c) => `${escapeHtml(c.club.name)} (${escapeHtml(c.role)})`).join(', ') : 'None';

      let extraFieldsHtml = '';
      for (const cf of stu.customFields || []) {
        extraFieldsHtml += `<div class="kv-item"><span class="kv-label">${escapeHtml(cf.label)}</span><span class="kv-value">${escapeHtml(cf.value || '—')}</span></div>`;
      }

      tabContentHtml = `
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Personal &amp; Contact Information</h3></div>
            <div class="card-body kv-grid">
              <div class="kv-item"><span class="kv-label">Student ID</span><span class="kv-value mono">${escapeHtml(stu.studentCode)}</span></div>
              <div class="kv-item"><span class="kv-label">Registration No.</span><span class="kv-value mono">${escapeHtml(stu.registrationNo)}</span></div>
              <div class="kv-item"><span class="kv-label">Date of Birth</span><span class="kv-value">${formatDate(stu.dob)}</span></div>
              <div class="kv-item"><span class="kv-label">Gender / Blood</span><span class="kv-value">${escapeHtml(stu.gender || '—')} / ${escapeHtml(stu.bloodGroup || '—')}</span></div>
              <div class="kv-item"><span class="kv-label">Email</span><span class="kv-value">${escapeHtml(stu.email)}</span></div>
              <div class="kv-item"><span class="kv-label">Phone</span><span class="kv-value">${escapeHtml(stu.phone)}</span></div>
              <div class="kv-item" style="grid-column:1/-1"><span class="kv-label">Address</span><span class="kv-value">${escapeHtml(stu.address || '—')}</span></div>
              ${extraFieldsHtml}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">Academic Enrollment &amp; Guardian</h3></div>
            <div class="card-body kv-grid">
              <div class="kv-item"><span class="kv-label">Academic Year</span><span class="kv-value">${escapeHtml(ctx.year)}</span></div>
              <div class="kv-item"><span class="kv-label">Department</span><span class="kv-value">${escapeHtml(ctx.department)}</span></div>
              <div class="kv-item"><span class="kv-label">Course</span><span class="kv-value">${escapeHtml(ctx.course)}</span></div>
              <div class="kv-item"><span class="kv-label">Class &amp; Section</span><span class="kv-value">${escapeHtml(ctx.className)} — ${escapeHtml(ctx.section)}</span></div>
              <div class="kv-item"><span class="kv-label">Semester / Batch</span><span class="kv-value">${escapeHtml(ctx.semester)} / ${escapeHtml(ctx.batch)}</span></div>
              <div class="kv-item"><span class="kv-label">Guardian</span><span class="kv-value">${escapeHtml(stu.guardianName)} (${escapeHtml(stu.guardianRelation || 'Guardian')})</span></div>
              <div class="kv-item"><span class="kv-label">Guardian Phone</span><span class="kv-value">${escapeHtml(stu.guardianPhone)}</span></div>
              <div class="kv-item"><span class="kv-label">Clubs Joined</span><span class="kv-value">${clubsText}</span></div>
            </div>
          </div>
        </div>
      `;
    } else if (profileTab === 'history') {
      let rowsHtml = '';
      for (const e of stu.enrollmentHistory) {
        rowsHtml += `
          <tr>
            <td><strong>${escapeHtml(erpService.getName(s.academicYears, e.academicYearId))}</strong></td>
            <td>${escapeHtml(erpService.getName(cfg.departments, e.departmentId))}</td>
            <td>${escapeHtml(erpService.getName(cfg.courses, e.courseId))}</td>
            <td>${escapeHtml(erpService.getName(cfg.classes, e.classId))} — ${escapeHtml(erpService.getName(cfg.sections, e.sectionId))}</td>
            <td>${escapeHtml(erpService.getName(cfg.semesters, e.semesterId))}</td>
            <td>${renderBadge(e.status)}</td>
            <td>${formatDate(e.recordedAt)}</td>
          </tr>`;
      }

      tabContentHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Academic Year</th><th>Department</th><th>Course</th><th>Class &amp; Section</th><th>Semester</th><th>Status</th><th>Recorded Date</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;
    } else if (profileTab === 'attendance') {
      const attBadge = attSummary.total > 0 && attSummary.percentage < minAtt
        ? `<span class="badge badge-danger">Below ${minAtt}%</span>`
        : 'Within threshold';

      let attTableHtml = '<p class="text-muted">No attendance records marked for this student yet.</p>';
      if (attRecords.length > 0) {
        let rowsHtml = '';
        for (const r of attRecords) {
          const subjectLabel = r.subjectId ? erpService.getName(cfg.subjects, r.subjectId) : 'Daily Attendance';
          rowsHtml += `<tr><td>${formatDate(r.date)}</td><td>${escapeHtml(subjectLabel)}</td><td>${renderBadge(r.status)}</td><td>${escapeHtml(r.remarks || '—')}</td></tr>`;
        }
        attTableHtml = `<div class="table-responsive"><table class="data-table"><thead><tr><th>Date</th><th>Subject</th><th>Status</th><th>Remarks</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
      }

      tabContentHtml = `
        <div class="grid grid-4" style="margin-bottom:16px">
          <div class="stat-card"><div><div class="stat-label">Attendance %</div><div class="stat-value">${attSummary.percentage}%</div><div class="stat-sub">${attBadge}</div></div></div>
          <div class="stat-card"><div><div class="stat-label">Present</div><div class="stat-value">${attSummary.present}</div></div></div>
          <div class="stat-card"><div><div class="stat-label">Absent</div><div class="stat-value">${attSummary.absent}</div></div></div>
          <div class="stat-card"><div><div class="stat-label">Late / Leave</div><div class="stat-value">${attSummary.late + attSummary.leave}</div></div></div>
        </div>
        ${attTableHtml}
      `;
    } else if (profileTab === 'exams') {
      if (studentExams.length === 0) {
        tabContentHtml = '<p class="text-muted">No examinations linked to this student yet.</p>';
      } else {
        for (const ex of studentExams) {
          const stuMarks = s.marksRecords.filter((m) => m.examId === ex.id && m.studentId === stu.id);
          const res = calculateExamResult(ex, stuMarks, s.settings.gradingRules);
          const uploaded = s.uploadedMarksheets.filter((u) => u.examId === ex.id && u.studentId === stu.id);

          let subRowsHtml = '';
          for (const row of res.subjectRows) {
            subRowsHtml += `
              <tr>
                <td>${escapeHtml(erpService.getName(cfg.subjects, row.subjectId))}</td>
                <td>${row.maxMarks}</td>
                <td>${row.passingMarks}</td>
                <td><strong>${row.marksObtained ?? '—'}</strong></td>
                <td>${escapeHtml(row.grade)}</td>
                <td>${renderBadge(row.status)}</td>
              </tr>`;
          }

          let uploadedHtml = '';
          if (uploaded.length > 0) {
            uploadedHtml = `<div style="margin-top:10px;font-size:0.8125rem"><strong>Uploaded External Marksheet(s):</strong> ${uploaded.map((u) => escapeHtml(u.fileName)).join(', ')}</div>`;
          }

          const examStatus = res.enteredCount === 0 ? 'pending' : res.passed ? 'pass' : 'fail';
          tabContentHtml += `
            <div class="card" style="margin-bottom:14px">
              <div class="card-header">
                <div>
                  <strong>${escapeHtml(ex.name)}</strong>
                  <span class="text-muted" style="margin-left:8px">${escapeHtml(erpService.getName(s.academicYears, ex.academicYearId))}</span>
                </div>
                <div>
                  ${renderBadge(examStatus)}
                  <span class="badge badge-teal" style="margin-left:6px">${res.totalObtained} / ${res.totalMax} (${res.percentage}% | Grade ${escapeHtml(res.grade)})</span>
                </div>
              </div>
              <div class="card-body">
                <div class="table-responsive">
                  <table class="data-table">
                    <thead><tr><th>Subject</th><th>Max</th><th>Pass</th><th>Obtained</th><th>Grade</th><th>Status</th></tr></thead>
                    <tbody>${subRowsHtml}</tbody>
                  </table>
                </div>
                ${uploadedHtml}
              </div>
            </div>`;
        }
      }
    } else if (profileTab === 'docs') {
      const courseReqs = erpService.getCourseDocuments(stu.courseId);
      let courseDocsHtml = '<p class="text-muted">No document fields configured for this student\'s course.</p>';

      if (courseReqs.length > 0) {
        courseDocsHtml = '<div class="form-grid">';
        courseReqs.forEach((reqItem, idx) => {
          const uploaded = (stu.courseDocuments || {})[reqItem.name];
          const badge = reqItem.required ? '<span class="badge badge-danger">Mandatory</span>' : '<span class="badge badge-neutral">Optional</span>';
          const info = uploaded
            ? `<div style="font-size:0.8125rem;margin-top:6px"><strong>${escapeHtml(uploaded.name)}</strong> (${escapeHtml(uploaded.sizeLabel || 'Saved')}) <button type="button" class="btn-link" data-stu-del-cdoc="${escapeHtml(reqItem.name)}">Remove</button></div>`
            : `<div class="text-muted" style="font-size:0.8125rem;margin-top:6px">Not uploaded</div>`;
          courseDocsHtml += `
            <div style="padding:10px;border:1px solid var(--color-border);border-radius:var(--radius-sm)">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong>${escapeHtml(reqItem.name)}</strong>${badge}
              </div>
              <input type="file" id="stu_tab_cd_${idx}" class="form-control" style="padding:4px" data-stu-up-cdoc="${escapeHtml(reqItem.name)}">
              ${info}
            </div>`;
        });
        courseDocsHtml += '</div>';
      }

      let docsListHtml = '<p class="text-muted">No general documents attached.</p>';
      if (stu.documents && stu.documents.length > 0) {
        docsListHtml = '<ul style="padding-left:18px;margin:0">';
        for (const d of stu.documents) {
          docsListHtml += `<li><strong>${escapeHtml(d.name)}</strong> (${escapeHtml(d.category || 'Document')}) — ${formatDate(d.date)}</li>`;
        }
        docsListHtml += '</ul>';
      }

      let certsListHtml = '<p class="text-muted">No certificates recorded.</p>';
      if (stu.certificates && stu.certificates.length > 0) {
        certsListHtml = '<ul style="padding-left:18px;margin:0">';
        for (const c of stu.certificates) {
          certsListHtml += `<li><strong>${escapeHtml(c.title)}</strong> — <span class="mono">${escapeHtml(c.referenceNo)}</span> (${formatDate(c.issueDate)})</li>`;
        }
        certsListHtml += '</ul>';
      }

      tabContentHtml = `
        <div class="card" style="margin-bottom:16px">
          <div class="card-header">
            <h3 class="card-title">Course Document Requirements (${escapeHtml(ctx.course)})</h3>
            <a href="#/academic-configuration" class="btn btn-link btn-xs">Configure Requirements</a>
          </div>
          <div class="card-body">${courseDocsHtml}</div>
        </div>
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Additional Student Documents</h3>
              <label class="btn btn-secondary btn-xs" style="cursor:pointer">
                <span>Add Document</span>
                <input type="file" id="stu-add-doc-input" hidden>
              </label>
            </div>
            <div class="card-body">${docsListHtml}</div>
          </div>
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Certificates</h3>
              <button type="button" class="btn btn-secondary btn-xs" id="stu-add-cert-btn">Issue Certificate</button>
            </div>
            <div class="card-body">${certsListHtml}</div>
          </div>
        </div>
      `;
    } else if (profileTab === 'idcard') {
      const cardData = stu.idCard || {
        institutionTitle: s.institution.name,
        cardTitle: 'STUDENT IDENTITY CARD',
        validUntil: '',
        cardNotes: s.institution.address ? `${s.institution.address}, ${s.institution.city}` : '',
        uploadedImageDataUrl: ''
      };

      let cardBodyHtml = '';
      if (cardData.uploadedImageDataUrl) {
        cardBodyHtml = `
          <div class="id-card-artwork" id="printable-id-card">
            <div class="id-card-institution">${escapeHtml(cardData.institutionTitle || s.institution.name)}</div>
            <img src="${escapeHtml(cardData.uploadedImageDataUrl)}" alt="Student ID card design for ${escapeHtml(stu.fullName)}" class="id-card-uploaded-img">
          </div>`;
      } else {
        cardBodyHtml = `
          <div class="empty-state">
            <h3>No Student ID Card Uploaded</h3>
            <p>Upload the institution's card artwork for ${escapeHtml(stu.fullName)} to preview or print it here.</p>
          </div>`;
      }

      tabContentHtml = `
      <div class="table-toolbar">
          <div class="table-filters">
            <label class="btn btn-secondary btn-sm" style="cursor:pointer">
              <span>Upload Student ID Card</span>
              <input type="file" id="stu-upload-id-input" accept="image/*" hidden>
            </label>
            <button type="button" class="btn btn-secondary btn-sm" id="stu-edit-id-btn">Edit Student ID Card</button>
            <button type="button" class="btn btn-primary btn-sm" id="stu-save-id-btn">Save Student ID Card</button>
            <button type="button" class="btn btn-secondary btn-sm" id="stu-print-id-btn" ${cardData.uploadedImageDataUrl || stu.idCard ? '' : 'disabled'}>Print Student ID Card</button>
          </div>
        </div>
        ${cardBodyHtml}
      `;
    }

    let tabsHtml = '';
    for (const t of tabs) {
      const activeCls = profileTab === t.key ? 'active' : '';
      tabsHtml += `<button type="button" class="tab-btn ${activeCls}" data-stu-tab="${t.key}">${escapeHtml(t.label)}</button>`;
    }

    container.innerHTML = `
      <div class="page-header">
        <div style="display:flex;align-items:center;gap:14px">
          <button type="button" class="btn btn-secondary btn-sm" id="stu-back-btn">Back to Directory</button>
          ${renderAvatar(stu.fullName, stu.photoDataUrl, false)}
          <div>
            <h1 style="margin:0">${escapeHtml(stu.fullName)}</h1>
            <div class="text-muted" style="font-size:0.8125rem">
              <span class="mono">${escapeHtml(stu.studentCode)}</span> · ${escapeHtml(ctx.course)} · ${escapeHtml(ctx.className)} (${escapeHtml(ctx.section)}) · ${renderBadge(stu.status)}
            </div>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary btn-sm" id="stu-edit-profile-btn">Edit Profile</button>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">${tabsHtml}</div>
      ${tabContentHtml}
    `;

    container.querySelector('#stu-back-btn').addEventListener('click', () => {
      selectedStudentId = null;
      render();
    });
    container.querySelector('#stu-edit-profile-btn').addEventListener('click', () => openStudentModal(stu));
    container.querySelectorAll('[data-stu-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profileTab = btn.dataset.stuTab;
        render();
      });
    });

    container.querySelectorAll('[data-stu-up-cdoc]').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const dataUrl = await readFileAsDataUrl(file);
        const nextDocs = { ...(stu.courseDocuments || {}) };
        nextDocs[inp.dataset.stuUpCdoc] = {
          name: file.name,
          sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          dataUrl
        };
        erpService.saveStudent({ id: stu.id, courseDocuments: nextDocs });
        showToast(`${inp.dataset.stuUpCdoc} uploaded.`, 'success');
        render();
      });
    });

    container.querySelectorAll('[data-stu-del-cdoc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextDocs = { ...(stu.courseDocuments || {}) };
        delete nextDocs[btn.dataset.stuDelCdoc];
        erpService.saveStudent({ id: stu.id, courseDocuments: nextDocs });
        showToast(`${btn.dataset.stuDelCdoc} removed.`, 'info');
        render();
      });
    });

    container.querySelector('#stu-add-doc-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const dataUrl = await readFileAsDataUrl(file);
      const nextDocs = [...(stu.documents || []), { id: uid('sdoc'), name: file.name, category: 'General', date: todayISO(), dataUrl }];
      erpService.saveStudent({ id: stu.id, documents: nextDocs });
      showToast('Document attached to student profile.', 'success');
      render();
    });

    container.querySelector('#stu-add-cert-btn')?.addEventListener('click', () => {
      openModal({
        title: 'Record Student Certificate',
        size: 'sm',
        bodyHtml: `
          <form id="cert-form" novalidate>
            <div class="form-grid">
              ${fieldInput({ name: 'title', label: 'Certificate Title', required: true, placeholder: 'e.g. Bonafide Certificate', spanFull: true })}
              ${fieldInput({ name: 'referenceNo', label: 'Reference Number', required: true, value: `CERT-${new Date().getFullYear()}-${stu.certificates.length + 1}` })}
              ${fieldInput({ name: 'issueDate', label: 'Issue Date', type: 'date', required: true, value: todayISO() })}
            </div>
          </form>
        `,
        footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="cert-form" class="btn btn-primary">Save Certificate</button>`,
        onMount(overlay, close) {
          overlay.querySelector('#cert-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const res = validateForm(e.target, {
              title: { required: true, label: 'Title' },
              referenceNo: { required: true, label: 'Reference No' },
              issueDate: { required: true, label: 'Issue Date' }
            });
            if (!res.valid) return;
            const nextCerts = [...(stu.certificates || []), { id: uid('scert'), ...res.data }];
            erpService.saveStudent({ id: stu.id, certificates: nextCerts });
            close();
            showToast('Certificate recorded.', 'success');
            render();
          });
        }
      });
    });

    // ID card buttons
    container.querySelector('#stu-upload-id-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const dataUrl = await readFileAsDataUrl(file);
      const current = stu.idCard || { institutionTitle: s.institution.name, cardTitle: 'STUDENT IDENTITY CARD', validUntil: '', cardNotes: '' };
      erpService.saveStudentIdCard(stu.id, { ...current, uploadedImageDataUrl: dataUrl });
      showToast('Student ID card design uploaded.', 'success');
      render();
    });

    container.querySelector('#stu-edit-id-btn')?.addEventListener('click', () => {
      const current = stu.idCard || {
        institutionTitle: s.institution.name,
        cardTitle: 'STUDENT IDENTITY CARD',
        validUntil: '',
        cardNotes: s.institution.address ? `${s.institution.address}, ${s.institution.city}` : '',
        uploadedImageDataUrl: ''
      };
      openEditIdCardModal(stu, current, (updated) => {
        erpService.saveStudentIdCard(stu.id, updated);
        showToast('Student ID card details updated.', 'success');
        render();
      });
    });

    container.querySelector('#stu-save-id-btn')?.addEventListener('click', () => {
      const current = stu.idCard || {
        institutionTitle: s.institution.name,
        cardTitle: 'STUDENT IDENTITY CARD',
        validUntil: '',
        cardNotes: s.institution.address ? `${s.institution.address}, ${s.institution.city}` : '',
        uploadedImageDataUrl: ''
      };
      erpService.saveStudentIdCard(stu.id, current);
      showToast('Student ID card saved.', 'success');
      render();
    });

    container.querySelector('#stu-print-id-btn')?.addEventListener('click', () => {
      const el = container.querySelector('#printable-id-card');
      if (el) printHtmlDocument(`${s.institution.name} — ID Card — ${stu.fullName}`, el.outerHTML);
    });

    refreshIcons(container);
  }

  function render() {
    const s = store.getState();
    if (selectedStudentId) {
      const stu = erpService.findById(s.students, selectedStudentId);
      if (stu) {
        showProfileView(stu);
        return;
      }
      selectedStudentId = null;
    }

    const cfg = s.academicConfig;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Students</h1>
          <p>Central student directory, enrollment records, academic history, attendance, marksheets, documents, and ID cards.</p>
        </div>
        <div class="page-actions">
          <a href="#/academic-years" class="btn btn-secondary btn-sm">Promote Students</a>
          <button type="button" class="btn btn-primary" id="stu-new-btn">Register Student</button>
        </div>
      </div>

      <div class="card">
        <div class="card-body" id="stu-table-mount"></div>
      </div>
    `;

    container.querySelector('#stu-new-btn').addEventListener('click', () => openStudentModal());

    function exportStudentsList(list) {
      exportCsv(
        'lucent_students.csv',
        ['Student ID', 'Full Name', 'Email', 'Phone', 'Gender', 'Department', 'Course', 'Class', 'Section', 'Session', 'Status'],
        list.map((r) => [
          r.studentCode,
          r.fullName,
          r.email,
          r.phone,
          r.gender || '',
          erpService.getName(cfg.departments, r.departmentId),
          erpService.getName(cfg.courses, r.courseId),
          erpService.getName(cfg.classes, r.classId),
          erpService.getName(cfg.sections, r.sectionId),
          erpService.getName(s.academicYears, r.currentAcademicYearId),
          r.status
        ])
      );
      showToast(`Exported ${list.length} student record(s) to CSV.`, 'success');
    }

    renderDataTable(container.querySelector('#stu-table-mount'), {
      columns: [
        { key: 'studentCode', label: 'Student ID', sortable: true, render: (r) => `<span class="mono">${escapeHtml(r.studentCode)}</span>` },
        {
          key: 'fullName',
          label: 'Student',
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
        { key: 'gender', label: 'Gender', sortable: true, render: (r) => escapeHtml(r.gender || '—') },
        {
          key: 'classId',
          label: 'Course / Class / Section',
          render: (r) => `${escapeHtml(erpService.getName(cfg.courses, r.courseId))}<div class="text-muted" style="font-size:0.75rem">${escapeHtml(erpService.getName(cfg.classes, r.classId))} — ${escapeHtml(erpService.getName(cfg.sections, r.sectionId))}</div>`
        },
        { key: 'currentAcademicYearId', label: 'Session', render: (r) => escapeHtml(erpService.getName(s.academicYears, r.currentAcademicYearId)) },
        { key: 'status', label: 'Status', sortable: true, render: (r) => renderBadge(r.status) },
        {
          key: 'actions',
          label: 'Actions',
          align: 'right',
          render: (r) => `
            <div class="table-actions">
              <button type="button" class="btn btn-primary btn-xs" data-action="profile" data-id="${r.id}">Profile</button>
              <button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${r.id}">Edit</button>
              <button type="button" class="btn btn-ghost btn-xs" data-action="archive" data-id="${r.id}" aria-label="${r.status === 'archived' ? 'Restore' : 'Archive'} ${escapeHtml(r.fullName)}">${r.status === 'archived' ? 'Restore' : 'Archive'}</button>
            </div>`
        }
      ],
      rows: s.students,
      searchPlaceholder: 'Search student name, ID, email...',
      selectable: true,
      bulkActions: [
        { key: 'active', label: 'Set Active' },
        { key: 'graduated', label: 'Set Graduated' },
        { key: 'alumni', label: 'Set Alumni' },
        { key: 'archived', label: 'Set Archived' },
        { key: 'restore_active', label: 'Restore as Active' },
        { key: 'export', label: 'Export Selected CSV' }
      ],
      onExportCsv(visibleRows) {
        exportStudentsList(visibleRows);
      },
      onBulkAction(actionKey, selectedIds) {
        if (actionKey === 'export') {
          const picked = s.students.filter((st) => selectedIds.includes(st.id));
          exportStudentsList(picked);
          return;
        }
        const nextStatus = actionKey === 'restore_active' ? 'active' : actionKey;
        const updated = erpService.bulkUpdateStudentStatus(selectedIds, nextStatus);
        showToast(`Updated ${updated} student record(s).`, 'success');
        render();
      },
      filters: [
        { key: 'courseId', label: 'Course', options: cfg.courses.map((c) => ({ value: c.id, label: c.name })), predicate: (r, val) => r.courseId === val },
        { key: 'classId', label: 'Class', options: cfg.classes.map((c) => ({ value: c.id, label: c.name })), predicate: (r, val) => r.classId === val },
        { key: 'sectionId', label: 'Section', options: cfg.sections.map((sec) => ({ value: sec.id, label: sec.name })), predicate: (r, val) => r.sectionId === val },
        {
          key: 'status',
          label: 'Status',
          options: [
            { value: 'active', label: 'Active' },
            { value: 'alumni', label: 'Alumni' },
            { value: 'archived', label: 'Archived' }
          ],
          predicate: (r, val) => r.status === val
        }
      ],
      emptyState: {
        icon: 'graduation-cap',
        title: 'No Students Registered',
        description: 'Register a student directly or approve an application in Admissions.',
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="stu-empty-new">Register First Student</button>`
      },
      async onRowAction(action, id) {
        const stu = erpService.findById(s.students, id);
        if (!stu) return;
        if (action === 'profile') {
          selectedStudentId = id;
          profileTab = 'overview';
          render();
        } else if (action === 'edit') {
          openStudentModal(stu);
        } else if (action === 'archive') {
          const restoring = stu.status === 'archived';
          const ok = await confirmDialog({
            title: restoring ? 'Restore Student Record' : 'Archive Student Record',
            message: `${restoring ? 'Restore' : 'Archive'} ${stu.fullName} (${stu.studentCode})? The academic history and related records will be kept.`,
            confirmLabel: restoring ? 'Restore' : 'Archive'
          });
          if (!ok) return;
          erpService.bulkUpdateStudentStatus([id], restoring ? 'active' : 'archived');
          showToast(restoring ? 'Student record restored.' : 'Student record archived.', 'success');
          render();
        }
      }
    });

    container.querySelector('#stu-empty-new')?.addEventListener('click', () => openStudentModal());
    refreshIcons(container);
  }

  render();
}
