import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, readFileAsDataUrl, refreshIcons, todayISO, uid } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect, fieldTextarea } from '../components/form-field.js';

export function renderAdmissions(container) {
  function openApplicationModal(existing = null) {
    const s = store.getState();
    const cfg = s.academicConfig;
    const activeYear = erpService.getActiveAcademicYear();
    const tempDocs = existing ? [...(existing.documents || [])] : [];
    const courseDocs = existing ? { ...(existing.courseDocuments || {}) } : {};

    let missingSetupHtml = '';
    if (s.academicYears.length === 0 || cfg.classes.length === 0) {
      missingSetupHtml = `
        <div class="alert alert-warning">
          <div>Academic Years or Classes are not yet configured. Add them in <a href="#/academic-configuration">Academic Configuration</a> and <a href="#/academic-years">Academic Years</a> first.</div>
        </div>`;
    }

    openModal({
      title: existing ? `Edit Application ${existing.applicationNo}` : 'New Admission Application',
      size: 'lg',
      bodyHtml: `
        <form id="adm-form" novalidate>
          ${missingSetupHtml}
          <div class="form-grid">
            ${fieldInput({ name: 'applicantName', label: 'Applicant Full Name', value: existing?.applicantName || '', required: true })}
            ${fieldInput({ name: 'applicationDate', label: 'Application Date', type: 'date', value: existing?.applicationDate || todayISO(), required: true })}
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
            ${fieldInput({ name: 'email', label: 'Applicant Email', type: 'email', value: existing?.email || '', required: true })}
            ${fieldInput({ name: 'phone', label: 'Applicant Phone', value: existing?.phone || '', required: true })}
            ${fieldInput({ name: 'guardianName', label: 'Parent / Guardian Name', value: existing?.guardianName || '', required: true })}
            ${fieldInput({ name: 'guardianPhone', label: 'Guardian Phone', value: existing?.guardianPhone || '', required: true })}
            ${fieldSelect({
              name: 'academicYearId',
              label: 'Academic Year',
              value: existing?.academicYearId || activeYear?.id || '',
              required: s.academicYears.length > 0,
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
            ${fieldInput({ name: 'previousInstitution', label: 'Previous School / College', value: existing?.previousInstitution || '' })}
            ${fieldInput({ name: 'previousScore', label: 'Previous Qualification Score / %', value: existing?.previousScore || '' })}
            ${fieldTextarea({ name: 'address', label: 'Residential Address', value: existing?.address || '', rows: 2 })}
            ${fieldTextarea({ name: 'notes', label: 'Admission Remarks', value: existing?.notes || '', rows: 2 })}
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--color-border)">
            <strong style="font-size:0.84375rem;display:block;margin-bottom:8px">Configured Course Documents</strong>
            <div id="adm-course-docs"></div>
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--color-border)">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
              <strong style="font-size:0.84375rem">Additional Documents</strong>
              <label class="btn btn-secondary btn-xs" style="cursor:pointer">
                <span>Attach Document</span>
                <input type="file" id="adm-doc-file" hidden>
              </label>
            </div>
            <div id="adm-doc-list" class="text-secondary" style="font-size:0.8125rem"></div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="submit" form="adm-form" class="btn btn-primary">${existing ? 'Save Application' : 'Submit Application'}</button>
      `,
      onMount(overlay, close) {
        const form = overlay.querySelector('#adm-form');
        const courseDocMount = overlay.querySelector('#adm-course-docs');
        const docListEl = overlay.querySelector('#adm-doc-list');

        function renderCourseDocs() {
          const courseId = form.elements.courseId.value;
          const reqs = erpService.getCourseDocuments(courseId);

          if (reqs.length === 0) {
            courseDocMount.innerHTML = `<p class="text-muted" style="font-size:0.8125rem">No document fields configured for this course yet. Configure them in <a href="#/academic-configuration" data-modal-close>Academic Configuration &rarr; Course Documents</a>.</p>`;
            return;
          }

          let html = '<div class="form-grid">';
          reqs.forEach((reqItem, idx) => {
            const uploaded = courseDocs[reqItem.name];
            const tag = reqItem.required ? '<span class="badge badge-danger">Mandatory</span>' : '<span class="badge badge-neutral">Optional</span>';
            const fileLine = uploaded
              ? `<div class="text-secondary" style="font-size:0.75rem;margin-top:4px">${escapeHtml(uploaded.name)} (${escapeHtml(uploaded.sizeLabel || 'Uploaded')}) <button type="button" class="btn-link" data-clear-cdoc="${escapeHtml(reqItem.name)}">Remove</button></div>`
              : `<div class="text-muted" style="font-size:0.75rem;margin-top:4px">No file uploaded</div>`;

            html += `
              <div class="form-group" style="padding:10px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-surface-subtle)">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px">
                  <span class="form-label">${escapeHtml(reqItem.name)}</span>
                  ${tag}
                </div>
                <input type="file" id="cdoc_${idx}" class="form-control" style="padding:4px" data-cdoc-name="${escapeHtml(reqItem.name)}">
                ${fileLine}
              </div>`;
          });
          html += '</div>';
          courseDocMount.innerHTML = html;

          courseDocMount.querySelectorAll('[data-cdoc-name]').forEach((inp) => {
            inp.addEventListener('change', async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const dataUrl = await readFileAsDataUrl(file);
              courseDocs[inp.dataset.cdocName] = {
                name: file.name,
                sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                dataUrl
              };
              renderCourseDocs();
            });
          });

          courseDocMount.querySelectorAll('[data-clear-cdoc]').forEach((btn) => {
            btn.addEventListener('click', () => {
              delete courseDocs[btn.dataset.clearCdoc];
              renderCourseDocs();
            });
          });
        }

        function renderDocs() {
          if (tempDocs.length === 0) {
            docListEl.innerHTML = 'No additional documents attached yet.';
            return;
          }
          let html = '';
          tempDocs.forEach((d, idx) => {
            html += `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--color-border)">
                <span>${escapeHtml(d.name)} <span class="text-muted">(${escapeHtml(d.sizeLabel || 'Attached')})</span></span>
                <button type="button" class="btn btn-ghost btn-xs" data-rm-doc="${idx}">Remove</button>
              </div>`;
          });
          docListEl.innerHTML = html;
          docListEl.querySelectorAll('[data-rm-doc]').forEach((btn) => {
            btn.addEventListener('click', () => {
              tempDocs.splice(Number(btn.dataset.rmDoc), 1);
              renderDocs();
            });
          });
        }

        form.elements.courseId.addEventListener('change', renderCourseDocs);
        renderCourseDocs();
        renderDocs();

        overlay.querySelector('#adm-doc-file').addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const dataUrl = await readFileAsDataUrl(file);
          tempDocs.push({
            id: uid('doc'),
            name: file.name,
            type: file.type || 'Document',
            sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
            dataUrl
          });
          renderDocs();
        });

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(form, {
            applicantName: { required: true, label: 'Applicant Full Name' },
            applicationDate: { required: true, label: 'Application Date' },
            dob: { required: true, label: 'Date of Birth' },
            email: { required: true, email: true, label: 'Email' },
            phone: { required: true, phone: true, label: 'Phone' },
            guardianName: { required: true, label: 'Guardian Name' },
            guardianPhone: { required: true, phone: true, label: 'Guardian Phone' }
          });
          if (!res.valid) return;

          const dup = erpService.findDuplicatePerson({
            kind: 'admission',
            email: res.data.email,
            excludeId: existing?.id
          });
          if (dup) {
            showToast(dup.reason, 'warning');
            return;
          }

          // check mandatory course documents configured by admin
          const reqs = erpService.getCourseDocuments(res.data.courseId);
          for (const reqItem of reqs) {
            if (reqItem.required && !courseDocs[reqItem.name]) {
              showToast(`Please upload mandatory document: ${reqItem.name}`, 'warning');
              return;
            }
          }

          erpService.saveAdmission({
            ...res.data,
            documents: tempDocs,
            courseDocuments: courseDocs,
            id: existing?.id
          });
          close();
          showToast('Admission application saved.', 'success');
          render();
        });
      }
    });
  }

  function openPreviewModal(adm) {
    const s = store.getState();
    const ctx = erpService.getAcademicContextLabels(adm);
    const docs = adm.documents || [];
    const cDocs = Object.entries(adm.courseDocuments || {});

    let cDocsHtml = '<p class="text-muted">No course documents attached.</p>';
    if (cDocs.length > 0) {
      cDocsHtml = '<ul style="padding-left:18px">';
      for (const [docName, docFile] of cDocs) {
        cDocsHtml += `<li><strong>${escapeHtml(docName)}:</strong> ${escapeHtml(docFile.name)} (${escapeHtml(docFile.sizeLabel || 'File')})</li>`;
      }
      cDocsHtml += '</ul>';
    }

    let docsHtml = '<p class="text-muted">No additional documents uploaded.</p>';
    if (docs.length > 0) {
      docsHtml = '<ul style="padding-left:18px">';
      for (const d of docs) {
        const imgTag = d.dataUrl && d.dataUrl.startsWith('data:image')
          ? `<div style="margin-top:6px"><img src="${escapeHtml(d.dataUrl)}" alt="${escapeHtml(d.name)}" style="max-height:180px;border:1px solid var(--color-border)"></div>`
          : '';
        docsHtml += `<li style="margin-bottom:6px"><strong>${escapeHtml(d.name)}</strong> (${escapeHtml(d.sizeLabel || 'File')})${imgTag}</li>`;
      }
      docsHtml += '</ul>';
    }

    let linkedHtml = '';
    if (adm.linkedStudentId) {
      const stu = erpService.findById(s.students, adm.linkedStudentId);
      linkedHtml = `<div class="alert alert-info" style="margin-top:12px"><div>Enrolled as student record <span class="mono">${escapeHtml(stu?.studentCode || adm.linkedStudentId)}</span>.</div></div>`;
    }

    openModal({
      title: `Application ${adm.applicationNo}`,
      size: 'lg',
      bodyHtml: `
        <div class="kv-grid" style="margin-bottom:16px">
          <div class="kv-item"><span class="kv-label">Applicant</span><span class="kv-value">${escapeHtml(adm.applicantName)}</span></div>
          <div class="kv-item"><span class="kv-label">Status</span><span class="kv-value">${renderBadge(adm.status)}</span></div>
          <div class="kv-item"><span class="kv-label">Academic Year</span><span class="kv-value">${escapeHtml(ctx.year)}</span></div>
          <div class="kv-item"><span class="kv-label">Course</span><span class="kv-value">${escapeHtml(ctx.course)}</span></div>
          <div class="kv-item"><span class="kv-label">Class / Section</span><span class="kv-value">${escapeHtml(ctx.className)} — ${escapeHtml(ctx.section)}</span></div>
          <div class="kv-item"><span class="kv-label">Email</span><span class="kv-value">${escapeHtml(adm.email)}</span></div>
          <div class="kv-item"><span class="kv-label">Guardian</span><span class="kv-value">${escapeHtml(adm.guardianName)} (${escapeHtml(adm.guardianPhone)})</span></div>
          <div class="kv-item"><span class="kv-label">Previous Institution</span><span class="kv-value">${escapeHtml(adm.previousInstitution || '—')} (${escapeHtml(adm.previousScore || '—')})</span></div>
        </div>
        <h3>Course Documents</h3>
        ${cDocsHtml}
        <h3>Additional Documents (${docs.length})</h3>
        ${docsHtml}
        ${linkedHtml}
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Close</button>`
    });
  }

  function render() {
    const s = store.getState();
    const cfg = s.academicConfig;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Admissions</h1>
          <p>Manage admission applications, review course documents, and enroll applicants into the student directory.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="adm-new-btn">New Application</button>
        </div>
      </div>

      <div class="card">
        <div class="card-body" id="adm-table-mount"></div>
      </div>
    `;

    container.querySelector('#adm-new-btn').addEventListener('click', () => openApplicationModal());

    renderDataTable(container.querySelector('#adm-table-mount'), {
      columns: [
        { key: 'applicationNo', label: 'App No.', sortable: true, render: (r) => `<span class="mono">${escapeHtml(r.applicationNo)}</span>` },
        {
          key: 'applicantName',
          label: 'Applicant',
          sortable: true,
          render: (r) => `<strong>${escapeHtml(r.applicantName)}</strong><div class="text-muted" style="font-size:0.75rem">${escapeHtml(r.email)}</div>`
        },
        {
          key: 'courseId',
          label: 'Programme / Class',
          render: (r) => `${escapeHtml(erpService.getName(cfg.courses, r.courseId))}<div class="text-muted" style="font-size:0.75rem">${escapeHtml(erpService.getName(cfg.classes, r.classId))} — ${escapeHtml(erpService.getName(cfg.sections, r.sectionId))}</div>`
        },
        { key: 'applicationDate', label: 'Applied On', sortable: true, render: (r) => formatDate(r.applicationDate) },
        { key: 'status', label: 'Status', sortable: true, render: (r) => renderBadge(r.status) },
        {
          key: 'actions',
          label: 'Actions',
          align: 'right',
          render: (r) => {
            let btns = `<button type="button" class="btn btn-secondary btn-xs" data-action="view" data-id="${r.id}">Review</button>`;
            if (r.status === 'pending') {
              btns += `<button type="button" class="btn btn-primary btn-xs" data-action="approve" data-id="${r.id}">Approve &amp; Enroll</button>`;
              btns += `<button type="button" class="btn btn-secondary btn-xs" data-action="reject" data-id="${r.id}">Reject</button>`;
            }
            btns += `<button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${r.id}">Edit</button>`;
            btns += `<button type="button" class="btn btn-ghost btn-xs" data-action="delete" data-id="${r.id}" aria-label="Delete application"><i data-lucide="trash-2"></i></button>`;
            return `<div class="table-actions">${btns}</div>`;
          }
        }
      ],
      rows: s.admissions,
      searchPlaceholder: 'Search applicant name, number, email...',
      filters: [
        {
          key: 'status',
          label: 'Status',
          options: [
            { value: 'pending', label: 'Pending' },
            { value: 'approved', label: 'Approved' },
            { value: 'rejected', label: 'Rejected' }
          ],
          predicate: (r, val) => r.status === val
        },
        {
          key: 'classId',
          label: 'Class',
          options: cfg.classes.map((c) => ({ value: c.id, label: c.name })),
          predicate: (r, val) => r.classId === val
        }
      ],
      emptyState: {
        icon: 'file-plus-2',
        title: 'No Admission Applications',
        description: 'Submit an admission application to review documents and enroll students into configured classes and sections.',
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="adm-empty-new">Create First Application</button>`
      },
      async onRowAction(action, id) {
        const adm = erpService.findById(s.admissions, id);
        if (!adm) return;
        if (action === 'view') {
          openPreviewModal(adm);
        } else if (action === 'edit') {
          openApplicationModal(adm);
        } else if (action === 'approve') {
          const ok = await confirmDialog({
            title: 'Approve & Enroll Applicant',
            message: `Approve ${adm.applicantName} (${adm.applicationNo}) and create an active student record?`,
            confirmLabel: 'Approve & Enroll',
            variant: 'primary'
          });
          if (!ok) return;
          erpService.approveAdmission(id);
          showToast(`${adm.applicantName} approved and enrolled in Students.`, 'success');
          render();
        } else if (action === 'reject') {
          const ok = await confirmDialog({
            title: 'Reject Application',
            message: `Mark application ${adm.applicationNo} as rejected?`,
            confirmLabel: 'Reject'
          });
          if (!ok) return;
          erpService.rejectAdmission(id);
          showToast('Application marked rejected.', 'info');
          render();
        } else if (action === 'delete') {
          const ok = await confirmDialog({
            title: 'Delete Application',
            message: `Delete application ${adm.applicationNo}?`,
            confirmLabel: 'Delete'
          });
          if (!ok) return;
          erpService.deleteAdmission(id);
          showToast('Application deleted.', 'success');
          render();
        }
      }
    });

    container.querySelector('#adm-empty-new')?.addEventListener('click', () => openApplicationModal());
    refreshIcons(container);
  }

  render();
}
