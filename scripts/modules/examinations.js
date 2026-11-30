import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, formatDateTime, readFileAsDataUrl, refreshIcons, todayISO } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { calculateExamResult } from '../utils/calculations.js';
import { printHtmlDocument } from '../utils/export.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { renderEmptyState } from '../components/empty-state.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect } from '../components/form-field.js';

export function renderExaminations(container) {
  let activeTab = 'exams';
  let selectedExamId = '';
  let selectedSubjectId = '';
  let selectedStudentId = '';

  function openExamModal(existing = null) {
    const s = store.getState();
    const cfg = s.academicConfig;
    const activeYr = erpService.getActiveAcademicYear();
    const subRows = existing ? existing.subjects.map((x) => ({ ...x })) : [];

    openModal({
      title: existing ? `Edit Examination — ${existing.name}` : 'Create Examination',
      size: 'lg',
      bodyHtml: `
        <form id="exm-form" novalidate>
          <div class="form-grid">
            ${fieldInput({ name: 'name', label: 'Examination Name', value: existing?.name || '', required: true, placeholder: 'e.g. Semester 1 Mid-Term' })}
            ${fieldSelect({ name: 'examTypeId', label: 'Examination Type', value: existing?.examTypeId || '', required: cfg.examTypes.length > 0, options: cfg.examTypes.map((t) => ({ value: t.id, label: t.name })) })}
            ${fieldSelect({ name: 'academicYearId', label: 'Academic Year', value: existing?.academicYearId || activeYr?.id || '', required: s.academicYears.length > 0, options: s.academicYears.map((y) => ({ value: y.id, label: y.name })) })}
            ${fieldSelect({ name: 'semesterId', label: 'Semester / Term', value: existing?.semesterId || '', options: cfg.semesters.map((sem) => ({ value: sem.id, label: sem.name })) })}
            ${fieldSelect({ name: 'courseId', label: 'Course / Programme', value: existing?.courseId || '', options: cfg.courses.map((c) => ({ value: c.id, label: c.name })) })}
            ${fieldSelect({ name: 'classId', label: 'Class / Grade', value: existing?.classId || '', required: cfg.classes.length > 0, options: cfg.classes.map((c) => ({ value: c.id, label: c.name })) })}
            ${fieldSelect({ name: 'sectionId', label: 'Section (Optional)', value: existing?.sectionId || '', placeholder: 'All Sections', options: cfg.sections.map((sec) => ({ value: sec.id, label: sec.name })) })}
            ${fieldSelect({
              name: 'status',
              label: 'Status',
              value: existing?.status || 'scheduled',
              options: [
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'ongoing', label: 'Ongoing' },
                { value: 'completed', label: 'Completed' }
              ]
            })}
            ${fieldInput({ name: 'startDate', label: 'Start Date', type: 'date', value: existing?.startDate || todayISO(), required: true })}
            ${fieldInput({ name: 'endDate', label: 'End Date', type: 'date', value: existing?.endDate || todayISO(), required: true })}
          </div>

          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--color-border)">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
              <strong style="font-size:0.875rem">Subject Configuration (Max &amp; Passing Marks)</strong>
              <button type="button" class="btn btn-secondary btn-xs" id="exm-add-sub-row">Add Subject</button>
            </div>
            <div id="exm-sub-rows"></div>
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="exm-form" class="btn btn-primary">${existing ? 'Save Examination' : 'Create Examination'}</button>`,
      onMount(overlay, close) {
        const subMount = overlay.querySelector('#exm-sub-rows');

        function renderSubRows() {
          if (subRows.length === 0) {
            subMount.innerHTML = '<p class="text-muted">No subjects added yet. Click "Add Subject" to configure papers.</p>';
            return;
          }
          let html = '';
          subRows.forEach((row, i) => {
            let subOpts = '<option value="">Select Subject...</option>';
            for (const sub of cfg.subjects) {
              subOpts += `<option value="${sub.id}" ${row.subjectId === sub.id ? 'selected' : ''}>${escapeHtml(sub.name)}</option>`;
            }
            html += `
              <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1.2fr auto;gap:8px;align-items:center;margin-bottom:8px">
                <select class="form-control" data-sub-idx="${i}" data-sub-field="subjectId">${subOpts}</select>
                <input type="number" class="form-control" data-sub-idx="${i}" data-sub-field="maxMarks" value="${row.maxMarks ?? 100}" placeholder="Max" min="1" aria-label="Max marks">
                <input type="number" class="form-control" data-sub-idx="${i}" data-sub-field="passingMarks" value="${row.passingMarks ?? 40}" placeholder="Pass" min="0" aria-label="Passing marks">
                <input type="date" class="form-control" data-sub-idx="${i}" data-sub-field="examDate" value="${escapeHtml(row.examDate || todayISO())}" aria-label="Subject exam date">
                <button type="button" class="btn btn-ghost btn-xs" data-rm-sub="${i}" aria-label="Remove subject"><i data-lucide="trash-2"></i></button>
              </div>`;
          });
          subMount.innerHTML = html;

          subMount.querySelectorAll('[data-sub-field]').forEach((el) => {
            el.addEventListener('change', (e) => {
              const idx = Number(e.target.dataset.subIdx);
              const fld = e.target.dataset.subField;
              subRows[idx][fld] = fld.includes('Marks') ? Number(e.target.value) : e.target.value;
            });
          });
          subMount.querySelectorAll('[data-rm-sub]').forEach((btn) => {
            btn.addEventListener('click', () => {
              subRows.splice(Number(btn.dataset.rmSub), 1);
              renderSubRows();
            });
          });
          refreshIcons(subMount);
        }

        renderSubRows();
        overlay.querySelector('#exm-add-sub-row').addEventListener('click', () => {
          subRows.push({ subjectId: '', maxMarks: 100, passingMarks: 40, examDate: todayISO() });
          renderSubRows();
        });

        overlay.querySelector('#exm-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, {
            name: { required: true, label: 'Examination Name' },
            startDate: { required: true, label: 'Start Date' },
            endDate: { required: true, label: 'End Date' }
          });
          if (!res.valid) return;
          const validSubs = subRows.filter((r) => r.subjectId);
          if (validSubs.length === 0) {
            showToast('Add at least one subject to this examination.', 'warning');
            return;
          }
          const saved = erpService.saveExamination({ ...res.data, subjects: validSubs, id: existing?.id });
          selectedExamId = saved.id;
          close();
          showToast('Examination saved.', 'success');
          render();
        });
      }
    });
  }

  function showExamsTab(mount, s) {
    const cfg = s.academicConfig;
    renderDataTable(mount, {
      columns: [
        { key: 'name', label: 'Examination', sortable: true, render: (r) => `<strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:0.75rem">${escapeHtml(erpService.getName(cfg.examTypes, r.examTypeId))}</div>` },
        { key: 'academicYearId', label: 'Session', render: (r) => escapeHtml(erpService.getName(s.academicYears, r.academicYearId)) },
        { key: 'classId', label: 'Class / Section', render: (r) => `${escapeHtml(erpService.getName(cfg.classes, r.classId))} — ${escapeHtml(r.sectionId ? erpService.getName(cfg.sections, r.sectionId) : 'All')}` },
        { key: 'subjects', label: 'Subjects', render: (r) => `<span class="badge badge-neutral">${r.subjects.length} subject(s)</span>` },
        { key: 'startDate', label: 'Dates', render: (r) => `${formatDate(r.startDate)} – ${formatDate(r.endDate)}` },
        { key: 'status', label: 'Exam Status', render: (r) => renderBadge(r.status) },
        { key: 'marksStatus', label: 'Marks Workflow', render: (r) => renderBadge(r.marksStatus || 'Draft') },
        {
          key: 'actions',
          label: 'Actions',
          align: 'right',
          render: (r) => `
            <div class="table-actions">
              <button type="button" class="btn btn-primary btn-xs" data-action="enter" data-id="${r.id}">Enter Marks</button>
              <button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${r.id}">Edit</button>
              <button type="button" class="btn btn-ghost btn-xs" data-action="delete" data-id="${r.id}" aria-label="Delete exam"><i data-lucide="trash-2"></i></button>
            </div>`
        }
      ],
      rows: s.examinations,
      searchPlaceholder: 'Search examinations...',
      emptyState: {
        icon: 'file-spreadsheet',
        title: 'No Examinations Configured',
        description: 'Create an examination linked to your configured Academic Year, Exam Type, Class, and Subjects.',
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="exm-empty-btn">Create Examination</button>`
      },
      async onRowAction(action, id) {
        const ex = erpService.findById(s.examinations, id);
        if (!ex) return;
        if (action === 'enter') {
          selectedExamId = id;
          selectedSubjectId = ex.subjects[0]?.subjectId || '';
          activeTab = 'marks';
          render();
        } else if (action === 'edit') {
          openExamModal(ex);
        } else if (action === 'delete') {
          const ok = await confirmDialog({
            title: 'Delete Examination',
            message: `Delete "${ex.name}" and its associated marks?`,
            confirmLabel: 'Delete'
          });
          if (!ok) return;
          erpService.deleteExamination(id);
          showToast('Examination deleted.', 'success');
          render();
        }
      }
    });
    mount.querySelector('#exm-empty-btn')?.addEventListener('click', () => openExamModal());
  }

  function showMarksEntryTab(mount, s) {
    const cfg = s.academicConfig;
    if (s.examinations.length === 0) {
      mount.innerHTML = renderEmptyState({ icon: 'edit-3', title: 'No Examinations Available', description: 'Create an examination first to enter subject-wise marks.' });
      return;
    }

    if (!selectedExamId || !erpService.findById(s.examinations, selectedExamId)) {
      selectedExamId = s.examinations[0].id;
    }
    const exam = erpService.findById(s.examinations, selectedExamId);
    const marksStatus = exam.marksStatus || 'Draft';
    const isDraft = marksStatus === 'Draft';
    if (!selectedSubjectId || !exam.subjects.some((sub) => sub.subjectId === selectedSubjectId)) {
      selectedSubjectId = exam.subjects[0]?.subjectId || '';
    }
    const subCfg = exam.subjects.find((sub) => sub.subjectId === selectedSubjectId);

    const students = s.students.filter((st) => {
      if (st.status !== 'active') return false;
      if (exam.classId && st.classId !== exam.classId) return false;
      if (exam.sectionId && st.sectionId !== exam.sectionId) return false;
      return true;
    });

    let examOpts = '';
    for (const e of s.examinations) {
      examOpts += `<option value="${e.id}" ${e.id === selectedExamId ? 'selected' : ''}>${escapeHtml(e.name)}</option>`;
    }
    let subOpts = '';
    for (const sub of exam.subjects) {
      subOpts += `<option value="${sub.subjectId}" ${sub.subjectId === selectedSubjectId ? 'selected' : ''}>${escapeHtml(erpService.getName(cfg.subjects, sub.subjectId))} (Max ${sub.maxMarks})</option>`;
    }

    let tableHtml = '';
    if (students.length === 0) {
      tableHtml = renderEmptyState({ icon: 'users', title: 'No Matching Students', description: 'No active students are enrolled in this examination\'s target class/section.' });
    } else {
      let rowsHtml = '';
      for (const st of students) {
        const rec = s.marksRecords.find((m) => m.examId === exam.id && m.studentId === st.id && m.subjectId === selectedSubjectId);
        const val = rec && !rec.isAbsent ? rec.marksObtained : '';
        const editBadge = rec?.editHistory?.length ? `<span class="badge badge-warning">${rec.editHistory.length} edit(s)</span>` : '—';
        const valDisabled = !isDraft || rec?.isAbsent ? 'disabled' : '';
        const rowDisabled = isDraft ? '' : 'disabled';
        rowsHtml += `
          <tr>
            <td class="mono">${escapeHtml(st.studentCode)}</td>
            <td><strong>${escapeHtml(st.fullName)}</strong></td>
            <td><input type="number" class="form-control" style="max-width:120px" min="0" max="${subCfg?.maxMarks ?? 100}" step="0.5" name="mrk_val_${st.id}" value="${val}" ${valDisabled}></td>
            <td><input type="checkbox" name="mrk_ab_${st.id}" ${rec?.isAbsent ? 'checked' : ''} ${rowDisabled} aria-label="Mark ${escapeHtml(st.fullName)} absent"></td>
            <td><input type="text" class="form-control" name="mrk_rem_${st.id}" value="${escapeHtml(rec?.remarks || '')}" placeholder="Optional..." ${rowDisabled}></td>
            <td>${editBadge}</td>
          </tr>`;
      }

      tableHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Student ID</th><th>Student Name</th><th>Marks (Max ${subCfg?.maxMarks ?? 100} / Pass ${subCfg?.passingMarks ?? 40})</th><th>Absent</th><th>Remarks</th><th>Edits</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }

    let workflowBtnsHtml = '';
    if (marksStatus === 'Draft') {
      workflowBtnsHtml = `
        <button type="button" class="btn btn-primary" id="mrk-save-btn">Save Draft</button>
        <button type="button" class="btn btn-secondary" id="mrk-submit-btn">Submit Marks</button>`;
    } else if (marksStatus === 'Submitted') {
      workflowBtnsHtml = `
        <button type="button" class="btn btn-primary" id="mrk-lock-btn">Approve &amp; Lock</button>
        <button type="button" class="btn btn-secondary" id="mrk-correct-btn">Return to Draft</button>`;
    } else {
      workflowBtnsHtml = `
        <button type="button" class="btn btn-secondary" id="mrk-correct-btn">Request Correction</button>`;
    }

    mount.innerHTML = `
      <div class="form-grid form-grid-3" style="margin-bottom:12px">
        <div class="form-group">
          <label class="form-label" for="mrk-exam-sel">Examination</label>
          <select id="mrk-exam-sel" class="form-control">${examOpts}</select>
        </div>
        <div class="form-group">
          <label class="form-label" for="mrk-sub-sel">Subject</label>
          <select id="mrk-sub-sel" class="form-control">${subOpts}</select>
        </div>
        <div class="form-group" style="justify-content:flex-end">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span>Status: ${renderBadge(marksStatus)}</span>
            ${workflowBtnsHtml}
          </div>
        </div>
      </div>
      ${!isDraft ? `<div class="alert alert-info" style="margin-bottom:12px"><div>Marks are currently <strong>${escapeHtml(marksStatus)}</strong>. Edits are disabled until returned to Draft via correction request.</div></div>` : ''}
      ${tableHtml}
    `;

    mount.querySelector('#mrk-exam-sel').addEventListener('change', (e) => {
      selectedExamId = e.target.value;
      const ex = erpService.findById(s.examinations, selectedExamId);
      selectedSubjectId = ex?.subjects[0]?.subjectId || '';
      render();
    });
    mount.querySelector('#mrk-sub-sel').addEventListener('change', (e) => {
      selectedSubjectId = e.target.value;
      render();
    });

    students.forEach((st) => {
      const abCb = mount.querySelector(`input[name="mrk_ab_${st.id}"]`);
      const valInput = mount.querySelector(`input[name="mrk_val_${st.id}"]`);
      abCb?.addEventListener('change', () => {
        valInput.disabled = !isDraft || abCb.checked;
        if (abCb.checked) valInput.value = '';
      });
    });

    function collectEntries() {
      const entries = [];
      for (const st of students) {
        const isAbsent = mount.querySelector(`input[name="mrk_ab_${st.id}"]`).checked;
        const raw = mount.querySelector(`input[name="mrk_val_${st.id}"]`).value;
        if (!isAbsent && raw === '') continue;
        const num = Number(raw);
        if (!isAbsent && (Number.isNaN(num) || num < 0 || num > subCfg.maxMarks)) {
          showToast(`Invalid marks for ${st.fullName}. Enter 0 to ${subCfg.maxMarks}.`, 'danger');
          return null;
        }
        entries.push({
          studentId: st.id,
          marksObtained: isAbsent ? 0 : num,
          isAbsent,
          remarks: mount.querySelector(`input[name="mrk_rem_${st.id}"]`).value.trim()
        });
      }
      return entries;
    }

    mount.querySelector('#mrk-save-btn')?.addEventListener('click', () => {
      if (students.length === 0 || !subCfg) return;
      const entries = collectEntries();
      if (!entries) return;
      if (entries.length === 0) {
        showToast('Enter marks for at least one student before saving.', 'warning');
        return;
      }
      erpService.saveMarksBatch({ examId: exam.id, subjectId: selectedSubjectId, entries });
      showToast('Draft marks saved and grades recalculated.', 'success');
      render();
    });

    mount.querySelector('#mrk-submit-btn')?.addEventListener('click', () => {
      if (subCfg && students.length > 0) {
        const entries = collectEntries();
        if (!entries) return;
        if (entries.length > 0) {
          erpService.saveMarksBatch({ examId: exam.id, subjectId: selectedSubjectId, entries });
        }
      }
      erpService.setExamMarksStatus(exam.id, 'Submitted');
      showToast('Marks submitted for approval.', 'success');
      render();
    });

    mount.querySelector('#mrk-lock-btn')?.addEventListener('click', () => {
      erpService.setExamMarksStatus(exam.id, 'Locked');
      showToast('Marks approved and locked.', 'success');
      render();
    });

    mount.querySelector('#mrk-correct-btn')?.addEventListener('click', () => {
      openModal({
        title: `Unlock Marks — ${exam.name}`,
        size: 'sm',
        bodyHtml: `
          <form id="mrk-cor-form" novalidate>
            <p class="text-secondary" style="margin-top:0">Provide a reason to return this examination to <strong>Draft</strong> status. This request will be logged in the audit trail.</p>
            ${fieldInput({ name: 'reason', label: 'Correction Reason', required: true, placeholder: 'e.g. Rechecking script total for Student STU002' })}
          </form>
        `,
        footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="mrk-cor-form" class="btn btn-primary">Unlock to Draft</button>`,
        onMount(overlay, close) {
          overlay.querySelector('#mrk-cor-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const res = validateForm(e.target, { reason: { required: true, label: 'Correction Reason' } });
            if (!res.valid) return;
            erpService.setExamMarksStatus(exam.id, 'Draft', res.data.reason);
            close();
            showToast('Correction logged and marks returned to Draft.', 'info');
            render();
          });
        }
      });
    });
  }

  function showMarksheetsTab(mount, s) {
    const cfg = s.academicConfig;
    if (s.examinations.length === 0 || s.students.length === 0) {
      mount.innerHTML = renderEmptyState({
        icon: 'file-text',
        title: 'Marksheets Unavailable',
        description: 'Configure at least one examination and register students to generate marksheets or attach files.'
      });
      return;
    }

    if (!selectedExamId || !erpService.findById(s.examinations, selectedExamId)) {
      selectedExamId = s.examinations[0].id;
    }
    const exam = erpService.findById(s.examinations, selectedExamId);
    const matchedStudents = s.students.filter((st) => !exam.classId || st.classId === exam.classId);
    const listStudents = matchedStudents.length ? matchedStudents : s.students;

    if (!selectedStudentId || !listStudents.some((st) => st.id === selectedStudentId)) {
      selectedStudentId = listStudents[0].id;
    }
    const stu = erpService.findById(s.students, selectedStudentId);
    const stuMarks = s.marksRecords.filter((m) => m.examId === exam.id && m.studentId === stu.id);
    const result = calculateExamResult(exam, stuMarks, s.settings.gradingRules);
    const ctx = erpService.getAcademicContextLabels(stu);
    const inst = s.institution;
    const dt = s.settings.documentTemplates;
    const uploadedDocs = s.uploadedMarksheets.filter((u) => u.examId === exam.id && u.studentId === stu.id);

    let examOpts = '';
    for (const e of s.examinations) {
      examOpts += `<option value="${e.id}" ${e.id === selectedExamId ? 'selected' : ''}>${escapeHtml(e.name)}</option>`;
    }
    let stuOpts = '';
    for (const st of listStudents) {
      stuOpts += `<option value="${st.id}" ${st.id === selectedStudentId ? 'selected' : ''}>${escapeHtml(st.fullName)} (${escapeHtml(st.studentCode)})</option>`;
    }

    let subjectRowsHtml = '';
    for (const r of result.subjectRows) {
      const pctText = r.marksObtained === null ? '—' : `${r.percentage}%`;
      subjectRowsHtml += `
        <tr>
          <td><strong>${escapeHtml(erpService.getName(cfg.subjects, r.subjectId))}</strong></td>
          <td>${r.maxMarks}</td>
          <td>${r.passingMarks}</td>
          <td><strong>${r.marksObtained ?? '—'}</strong></td>
          <td>${pctText}</td>
          <td>${escapeHtml(r.grade)}</td>
          <td>${renderBadge(r.status)}</td>
        </tr>`;
    }

    let uploadedHtml = '<p class="text-muted" style="margin:0">No external marksheet PDF or image files attached for this student and examination.</p>';
    if (uploadedDocs.length > 0) {
      uploadedHtml = '';
      for (const u of uploadedDocs) {
        const previewImg = u.dataUrl && u.dataUrl.startsWith('data:image')
          ? `<img src="${escapeHtml(u.dataUrl)}" alt="${escapeHtml(u.fileName)}" style="max-height:140px;margin-top:6px;border:1px solid var(--color-border)">`
          : '';
        uploadedHtml += `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--color-border)">
            <div>
              <strong>${escapeHtml(u.fileName)}</strong>
              <div class="text-muted" style="font-size:0.75rem">Uploaded ${formatDateTime(u.uploadedAt)}</div>
              ${previewImg}
            </div>
            <button type="button" class="btn btn-ghost btn-xs" data-del-ums="${u.id}">Remove</button>
          </div>`;
      }
    }

    const finalBadge = renderBadge(result.enteredCount === 0 ? 'pending' : result.passed ? 'pass' : 'fail');

    mount.innerHTML = `
      <div class="table-toolbar">
        <div class="table-filters">
          <select id="ms-exam-sel" class="form-control" style="width:auto;min-width:220px" aria-label="Select examination">${examOpts}</select>
          <select id="ms-stu-sel" class="form-control" style="width:auto;min-width:220px" aria-label="Select student">${stuOpts}</select>
        </div>
        <div class="table-filters">
          <button type="button" class="btn btn-primary btn-sm" id="ms-print-btn">Print / Save PDF</button>
        </div>
      </div>

      <div class="doc-sheet" id="printable-marksheet">
        <div class="doc-sheet-header">
          <div style="display:flex;align-items:center;gap:12px">
            ${inst.logoDataUrl ? `<img src="${escapeHtml(inst.logoDataUrl)}" alt="" width="44" height="44" style="object-fit:contain">` : ''}
            <div>
              <h2 style="margin:0">${escapeHtml(inst.name)}</h2>
              <div class="text-secondary" style="font-size:0.8125rem">${escapeHtml(inst.address || '')} ${escapeHtml(inst.city || '')}</div>
              <div class="doc-sheet-title">${escapeHtml(dt.marksheetHeaderNote)}</div>
            </div>
          </div>
          <div class="text-right" style="font-size:0.8125rem">
            <div><strong>Exam:</strong> ${escapeHtml(exam.name)}</div>
            <div><strong>Session:</strong> ${escapeHtml(erpService.getName(s.academicYears, exam.academicYearId))}</div>
            <div><strong>Type:</strong> ${escapeHtml(erpService.getName(cfg.examTypes, exam.examTypeId))}</div>
            <div><strong>Marks Status:</strong> ${renderBadge(exam.marksStatus || 'Draft')}</div>
          </div>
        </div>

        <div class="kv-grid" style="margin-bottom:16px;padding:12px;background:var(--color-surface-subtle);border:1px solid var(--color-border);border-radius:var(--radius-sm)">
          <div class="kv-item"><span class="kv-label">Student Name</span><span class="kv-value">${escapeHtml(stu.fullName)}</span></div>
          <div class="kv-item"><span class="kv-label">Student ID</span><span class="kv-value mono">${escapeHtml(stu.studentCode)}</span></div>
          <div class="kv-item"><span class="kv-label">Course</span><span class="kv-value">${escapeHtml(ctx.course)}</span></div>
          <div class="kv-item"><span class="kv-label">Class &amp; Section</span><span class="kv-value">${escapeHtml(ctx.className)} — ${escapeHtml(ctx.section)}</span></div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Subject</th><th>Max Marks</th><th>Passing Marks</th><th>Marks Obtained</th><th>%</th><th>Grade</th><th>Result</th></tr>
            </thead>
            <tbody>${subjectRowsHtml}</tbody>
          </table>
        </div>

        <div class="kv-grid" style="margin-top:16px;padding-top:12px;border-top:1px solid var(--color-border)">
          <div class="kv-item"><span class="kv-label">Grand Total</span><span class="kv-value">${result.totalObtained} / ${result.totalMax}</span></div>
          <div class="kv-item"><span class="kv-label">Overall Percentage</span><span class="kv-value">${result.percentage}%</span></div>
          <div class="kv-item"><span class="kv-label">Overall Grade</span><span class="kv-value">${escapeHtml(result.grade)} (${escapeHtml(result.remark)})</span></div>
          <div class="kv-item"><span class="kv-label">Final Status</span><span class="kv-value">${finalBadge}</span></div>
        </div>

        <div class="doc-sheet-footer">
          <span>Generated via LUCENT Institutional Management Platform</span>
          <span>${escapeHtml(dt.marksheetFooterNote)}</span>
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <div class="card-header">
          <h3 class="card-title">Uploaded External Marksheet Attachments (Distinct from Manual Marks)</h3>
          <label class="btn btn-secondary btn-xs" style="cursor:pointer">
            <span>Attach PDF / Image</span>
            <input type="file" id="ms-upload-file" accept=".pdf,image/*" hidden>
          </label>
        </div>
        <div class="card-body">${uploadedHtml}</div>
      </div>
    `;

    mount.querySelector('#ms-exam-sel').addEventListener('change', (e) => { selectedExamId = e.target.value; render(); });
    mount.querySelector('#ms-stu-sel').addEventListener('change', (e) => { selectedStudentId = e.target.value; render(); });
    mount.querySelector('#ms-print-btn').addEventListener('click', () => {
      printHtmlDocument(`Marksheet — ${stu.fullName}`, mount.querySelector('#printable-marksheet').outerHTML);
    });
    mount.querySelector('#ms-upload-file').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const dataUrl = await readFileAsDataUrl(file);
      erpService.addUploadedMarksheet({
        studentId: stu.id,
        examId: exam.id,
        academicYearId: exam.academicYearId,
        title: `${exam.name} Attachment`,
        fileName: file.name,
        fileType: file.type,
        dataUrl
      });
      showToast('External marksheet attachment linked.', 'success');
      render();
    });
    mount.querySelectorAll('[data-del-ums]').forEach((btn) => {
      btn.addEventListener('click', () => {
        erpService.deleteUploadedMarksheet(btn.dataset.delUms);
        showToast('Attachment removed.', 'info');
        render();
      });
    });
  }

  function render() {
    const s = store.getState();
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Examinations &amp; Marksheets</h1>
          <p>Configure examinations, enter subject-wise marks with audit history, generate marksheets, and attach external marksheet files.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="exm-new-btn">Create Examination</button>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'exams' ? 'active' : ''}" data-exm-tab="exams">Examinations</button>
        <button type="button" class="tab-btn ${activeTab === 'marks' ? 'active' : ''}" data-exm-tab="marks">Marks Entry</button>
        <button type="button" class="tab-btn ${activeTab === 'marksheets' ? 'active' : ''}" data-exm-tab="marksheets">Marksheets &amp; Attachments</button>
      </div>

      <div class="card">
        <div class="card-body" id="exm-tab-mount"></div>
      </div>
    `;

    container.querySelector('#exm-new-btn').addEventListener('click', () => openExamModal());
    container.querySelectorAll('[data-exm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.exmTab;
        render();
      });
    });

    const mount = container.querySelector('#exm-tab-mount');
    if (activeTab === 'exams') showExamsTab(mount, s);
    else if (activeTab === 'marks') showMarksEntryTab(mount, s);
    else showMarksheetsTab(mount, s);

    refreshIcons(container);
  }

  render();
}
