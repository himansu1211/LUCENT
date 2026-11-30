import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, refreshIcons } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect } from '../components/form-field.js';

const tabs = [
  { key: 'departments', label: 'Departments', singular: 'Department' },
  { key: 'courses', label: 'Courses & Programmes', singular: 'Course / Programme' },
  { key: 'courseDocuments', label: 'Course Documents', singular: 'Document Requirement' },
  { key: 'academicLevels', label: 'Academic Levels', singular: 'Academic Level' },
  { key: 'classes', label: 'Classes & Grades', singular: 'Class / Grade' },
  { key: 'sections', label: 'Sections & Divisions', singular: 'Section / Division' },
  { key: 'batches', label: 'Batches', singular: 'Batch' },
  { key: 'semesters', label: 'Semesters / Terms', singular: 'Semester / Term' },
  { key: 'subjects', label: 'Subjects', singular: 'Subject' },
  { key: 'examTypes', label: 'Exam Types', singular: 'Examination Type' },
  { key: 'employeeDepartments', label: 'Employee Depts', singular: 'Employee Department' },
  { key: 'designations', label: 'Designations', singular: 'Designation' }
];

function getExtraFields(tabKey, item, cfg) {
  if (tabKey === 'departments') {
    return fieldInput({ name: 'code', label: 'Department Code', value: item?.code || '', placeholder: 'e.g. CSE-AI' });
  }
  if (tabKey === 'courses') {
    return (
      fieldInput({ name: 'code', label: 'Course Code', value: item?.code || '', placeholder: 'e.g. BTech-AIML' }) +
      fieldSelect({
        name: 'departmentId',
        label: 'Department (Optional)',
        value: item?.departmentId || '',
        placeholder: 'None / Institution-wide',
        options: cfg.departments.map((d) => ({ value: d.id, label: d.name }))
      })
    );
  }
  if (tabKey === 'classes') {
    return (
      fieldSelect({
        name: 'courseId',
        label: 'Course / Programme (Optional)',
        value: item?.courseId || '',
        placeholder: 'None / General',
        options: cfg.courses.map((c) => ({ value: c.id, label: c.name }))
      }) +
      fieldSelect({
        name: 'levelId',
        label: 'Academic Level (Optional)',
        value: item?.levelId || '',
        placeholder: 'None',
        options: cfg.academicLevels.map((l) => ({ value: l.id, label: l.name }))
      })
    );
  }
  if (tabKey === 'sections') {
    return fieldSelect({
      name: 'classId',
      label: 'Restrict to Class (Optional)',
      value: item?.classId || '',
      placeholder: 'Available to all classes',
      options: cfg.classes.map((c) => ({ value: c.id, label: c.name }))
    });
  }
  if (tabKey === 'semesters') {
    return fieldInput({ name: 'order', label: 'Sequence Order', type: 'number', value: item?.order ?? 1, attrs: 'min="1" max="20"' });
  }
  if (tabKey === 'subjects') {
    return (
      fieldInput({ name: 'code', label: 'Subject Code', value: item?.code || '', placeholder: 'e.g. AI101' }) +
      fieldSelect({
        name: 'type',
        label: 'Subject Type',
        value: item?.type || 'Core',
        options: [
          { value: 'Core', label: 'Core' },
          { value: 'Elective', label: 'Elective' },
          { value: 'Practical', label: 'Practical / Lab' }
        ]
      }) +
      fieldSelect({ name: 'departmentId', label: 'Department (Optional)', value: item?.departmentId || '', placeholder: 'Any Department', options: cfg.departments.map((d) => ({ value: d.id, label: d.name })) }) +
      fieldSelect({ name: 'courseId', label: 'Course (Optional)', value: item?.courseId || '', placeholder: 'Any Course', options: cfg.courses.map((c) => ({ value: c.id, label: c.name })) }) +
      fieldSelect({ name: 'classId', label: 'Class (Optional)', value: item?.classId || '', placeholder: 'Any Class', options: cfg.classes.map((c) => ({ value: c.id, label: c.name })) }) +
      fieldSelect({ name: 'semesterId', label: 'Semester / Term (Optional)', value: item?.semesterId || '', placeholder: 'Any Semester', options: cfg.semesters.map((s) => ({ value: s.id, label: s.name })) })
    );
  }
  if (tabKey === 'examTypes') {
    return fieldInput({ name: 'weightage', label: 'Default Weightage (%)', type: 'number', value: item?.weightage ?? 100, attrs: 'min="1" max="100"' });
  }
  if (tabKey === 'designations') {
    return fieldSelect({
      name: 'category',
      label: 'Applicable Category',
      value: item?.category || 'both',
      required: true,
      options: [
        { value: 'faculty', label: 'Faculty (Teaching)' },
        { value: 'staff', label: 'Employees (Non-Teaching)' },
        { value: 'both', label: 'Both Faculty & Staff' }
      ]
    });
  }
  return '';
}

function getExtraColumns(tabKey, cfg) {
  if (tabKey === 'departments') {
    return [{ key: 'code', label: 'Code', render: (r) => `<span class="mono">${escapeHtml(r.code || '—')}</span>` }];
  }
  if (tabKey === 'courses') {
    return [
      { key: 'code', label: 'Code', render: (r) => `<span class="mono">${escapeHtml(r.code || '—')}</span>` },
      { key: 'departmentId', label: 'Department', render: (r) => escapeHtml(erpService.getName(cfg.departments, r.departmentId)) }
    ];
  }
  if (tabKey === 'classes') {
    return [
      { key: 'courseId', label: 'Course', render: (r) => escapeHtml(erpService.getName(cfg.courses, r.courseId, 'General')) },
      { key: 'levelId', label: 'Level', render: (r) => escapeHtml(erpService.getName(cfg.academicLevels, r.levelId)) }
    ];
  }
  if (tabKey === 'sections') {
    return [
      { key: 'classId', label: 'Class Scope', render: (r) => escapeHtml(r.classId ? erpService.getName(cfg.classes, r.classId) : 'All Classes') }
    ];
  }
  if (tabKey === 'semesters') {
    return [{ key: 'order', label: 'Order', sortable: true }];
  }
  if (tabKey === 'subjects') {
    return [
      { key: 'code', label: 'Code', render: (r) => `<span class="mono">${escapeHtml(r.code || '—')}</span>` },
      { key: 'type', label: 'Type' },
      { key: 'classId', label: 'Class', render: (r) => escapeHtml(erpService.getName(cfg.classes, r.classId, 'Any')) },
      { key: 'semesterId', label: 'Semester', render: (r) => escapeHtml(erpService.getName(cfg.semesters, r.semesterId, 'Any')) }
    ];
  }
  if (tabKey === 'examTypes') {
    return [{ key: 'weightage', label: 'Weightage', render: (r) => `${escapeHtml(r.weightage ?? 100)}%` }];
  }
  if (tabKey === 'designations') {
    return [{ key: 'category', label: 'Category', render: (r) => renderBadge(r.category === 'faculty' ? 'teal' : 'neutral', r.category) }];
  }
  return [];
}

export function renderAcademicConfig(container) {
  let activeTab = 'departments';
  let docFilterCourseId = '';

  function openDocumentRuleModal(existing = null) {
    const cfg = store.getState().academicConfig;
    openModal({
      title: existing ? `Edit Document Requirement` : 'Add Document Requirement',
      size: 'sm',
      bodyHtml: `
        <form id="cdr-form" novalidate>
          <div class="form-grid">
            ${fieldInput({ name: 'name', label: 'Document Name', value: existing?.name || '', required: true, placeholder: 'e.g. 10th Marksheet, 12th Marksheet, Transfer Certificate', spanFull: true })}
            ${fieldSelect({
              name: 'courseId',
              label: 'Course',
              value: existing ? existing.courseId : docFilterCourseId,
              placeholder: 'All Courses (Default)',
              options: cfg.courses.map((c) => ({ value: c.id, label: c.name })),
              spanFull: true
            })}
            <div class="form-group form-span-full">
              <label class="checkbox-row">
                <input type="checkbox" name="enabled" ${existing ? (existing.enabled ? 'checked' : '') : 'checked'}>
                <span>Enable this document upload field in Admissions and Student Profiles</span>
              </label>
            </div>
            <div class="form-group form-span-full">
              <label class="checkbox-row">
                <input type="checkbox" name="required" ${existing?.required ? 'checked' : ''}>
                <span>Mark as Mandatory</span>
              </label>
            </div>
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="cdr-form" class="btn btn-primary">Save Requirement</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#cdr-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, { name: { required: true, label: 'Document Name' } });
          if (!res.valid) return;
          erpService.saveCourseDocumentRequirement({
            id: existing?.id,
            name: res.data.name,
            courseId: res.data.courseId || '',
            enabled: Boolean(e.target.elements.enabled.checked),
            required: Boolean(e.target.elements.required.checked)
          });
          close();
          showToast('Document requirement saved.', 'success');
          render();
        });
      }
    });
  }

  function openItemModal(tabMeta, existing = null) {
    if (tabMeta.key === 'courseDocuments') {
      openDocumentRuleModal(existing);
      return;
    }

    const cfg = store.getState().academicConfig;
    const modalTitle = existing ? `Edit ${tabMeta.singular}` : `Add ${tabMeta.singular}`;
    const btnText = existing ? 'Save Changes' : `Create ${tabMeta.singular}`;

    openModal({
      title: modalTitle,
      bodyHtml: `
        <form id="cfg-item-form" novalidate>
          <div class="form-grid">
            ${fieldInput({ name: 'name', label: `${tabMeta.singular} Name`, value: existing?.name || '', required: true, placeholder: `Enter ${tabMeta.singular.toLowerCase()} name` })}
            ${getExtraFields(tabMeta.key, existing, cfg)}
            ${fieldSelect({
              name: 'status',
              label: 'Status',
              value: existing?.status || 'active',
              required: true,
              options: [
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' }
              ]
            })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="submit" form="cfg-item-form" class="btn btn-primary">${btnText}</button>
      `,
      onMount(overlay, close) {
        const form = overlay.querySelector('#cfg-item-form');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(form, {
            name: { required: true, label: 'Name' },
            status: { required: true, label: 'Status' }
          });
          if (!res.valid) return;
          const payload = { ...res.data };
          if (existing) payload.id = existing.id;
          erpService.saveConfigItem(tabMeta.key, payload);
          close();
          showToast(`${tabMeta.singular} saved across all modules.`, 'success');
          render();
        });
      }
    });
  }

  function renderCourseDocsPanel(mount, cfg) {
    const reqs = (cfg.courseDocumentRequirements || []).filter((r) => !docFilterCourseId || r.courseId === docFilterCourseId);

    let courseOpts = '<option value="">All Courses</option>';
    for (const c of cfg.courses) {
      courseOpts += `<option value="${c.id}" ${docFilterCourseId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
    }

    let tableHtml = '<p class="text-muted">No document requirements configured yet. Add 10th Marksheet, 12th Marksheet, or any custom document type.</p>';
    if (reqs.length > 0) {
      let rowsHtml = '';
      for (const r of reqs) {
        const courseLabel = r.courseId ? erpService.getName(cfg.courses, r.courseId) : 'All Courses';
        rowsHtml += `
          <tr>
            <td><strong>${escapeHtml(r.name)}</strong></td>
            <td>${escapeHtml(courseLabel)}</td>
            <td>
              <label class="checkbox-row">
                <input type="checkbox" data-cdr-enable="${r.id}" ${r.enabled ? 'checked' : ''}>
                <span>${r.enabled ? 'Enabled' : 'Disabled'}</span>
              </label>
            </td>
            <td>
              <label class="checkbox-row">
                <input type="checkbox" data-cdr-req="${r.id}" ${r.required ? 'checked' : ''}>
                <span>${r.required ? 'Mandatory' : 'Optional'}</span>
              </label>
            </td>
            <td class="text-right">
              <div class="table-actions">
                <button type="button" class="btn btn-secondary btn-xs" data-cdr-edit="${r.id}">Edit</button>
                <button type="button" class="btn btn-ghost btn-xs" data-cdr-del="${r.id}" aria-label="Delete ${escapeHtml(r.name)}"><i data-lucide="trash-2"></i></button>
              </div>
            </td>
          </tr>`;
      }
      tableHtml = `
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Document Field</th><th>Course</th><th>Field Visibility</th><th>Requirement</th><th class="text-right">Actions</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }

    mount.innerHTML = `
      <div class="table-toolbar">
        <div class="table-filters">
          <label class="form-label" for="cdr-course-filter">Course:</label>
          <select id="cdr-course-filter" class="form-control" style="width:auto;min-width:200px">${courseOpts}</select>
          <button type="button" class="btn btn-secondary btn-sm" id="cdr-quick-10th">Add 10th Marksheet</button>
          <button type="button" class="btn btn-secondary btn-sm" id="cdr-quick-12th">Add 12th Marksheet</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="cdr-add-custom">Add Custom Document</button>
      </div>
      ${tableHtml}
    `;

    mount.querySelector('#cdr-course-filter').addEventListener('change', (e) => {
      docFilterCourseId = e.target.value;
      render();
    });

    mount.querySelector('#cdr-quick-10th').addEventListener('click', () => {
      erpService.saveCourseDocumentRequirement({ name: '10th Marksheet', courseId: docFilterCourseId, enabled: true, required: false });
      showToast('Added 10th Marksheet field. Adjust Mandatory/Optional anytime.', 'success');
      render();
    });

    mount.querySelector('#cdr-quick-12th').addEventListener('click', () => {
      erpService.saveCourseDocumentRequirement({ name: '12th Marksheet', courseId: docFilterCourseId, enabled: true, required: false });
      showToast('Added 12th Marksheet field. Adjust Mandatory/Optional anytime.', 'success');
      render();
    });

    mount.querySelector('#cdr-add-custom').addEventListener('click', () => openDocumentRuleModal());

    mount.querySelectorAll('[data-cdr-enable]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const item = erpService.findById(cfg.courseDocumentRequirements, cb.dataset.cdrEnable);
        if (!item) return;
        erpService.saveCourseDocumentRequirement({ ...item, enabled: cb.checked });
        showToast(`${item.name} ${cb.checked ? 'enabled' : 'disabled'}.`, 'info');
        render();
      });
    });

    mount.querySelectorAll('[data-cdr-req]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const item = erpService.findById(cfg.courseDocumentRequirements, cb.dataset.cdrReq);
        if (!item) return;
        erpService.saveCourseDocumentRequirement({ ...item, required: cb.checked });
        showToast(`${item.name} marked ${cb.checked ? 'Mandatory' : 'Optional'}.`, 'info');
        render();
      });
    });

    mount.querySelectorAll('[data-cdr-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = erpService.findById(cfg.courseDocumentRequirements, btn.dataset.cdrEdit);
        if (item) openDocumentRuleModal(item);
      });
    });

    mount.querySelectorAll('[data-cdr-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = erpService.findById(cfg.courseDocumentRequirements, btn.dataset.cdrDel);
        if (!item) return;
        const ok = await confirmDialog({
          title: 'Delete Document Requirement',
          message: `Remove "${item.name}" requirement?`,
          confirmLabel: 'Delete'
        });
        if (!ok) return;
        erpService.deleteCourseDocumentRequirement(item.id);
        showToast('Document requirement removed.', 'success');
        render();
      });
    });
  }

  function render() {
    const state = store.getState();
    const cfg = state.academicConfig;
    const tabMeta = tabs.find((t) => t.key === activeTab) || tabs[0];

    let totalConfigured = 0;
    let tabsHtml = '';
    for (const t of tabs) {
      const list = t.key === 'courseDocuments' ? (cfg.courseDocumentRequirements || []) : (cfg[t.key] || []);
      totalConfigured += list.length;
      const isActive = t.key === activeTab;
      tabsHtml += `
        <button type="button" role="tab" class="tab-btn ${isActive ? 'active' : ''}" aria-selected="${isActive}" data-cfg-tab="${t.key}">
          <span>${escapeHtml(t.label)}</span>
          <span class="badge ${isActive ? 'badge-teal' : 'badge-neutral'}">${list.length}</span>
        </button>`;
    }

    const activeCount = tabMeta.key === 'courseDocuments'
      ? (cfg.courseDocumentRequirements || []).length
      : (cfg[tabMeta.key] || []).length;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Academic Configuration</h1>
          <p>Define departments, courses, document requirements, classes, sections, semesters, subjects, and designations.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="cfg-add-btn">Add ${escapeHtml(tabMeta.singular)}</button>
        </div>
      </div>


      <div class="tabs-bar" role="tablist" aria-label="Academic configuration categories">
        ${tabsHtml}
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${escapeHtml(tabMeta.label)}</h2>
          <span class="text-muted">${activeCount} configured</span>
        </div>
        <div class="card-body" id="cfg-table-mount"></div>
      </div>
    `;

    container.querySelectorAll('[data-cfg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.cfgTab;
        render();
      });
    });

    container.querySelector('#cfg-add-btn').addEventListener('click', () => openItemModal(tabMeta));

    const mount = container.querySelector('#cfg-table-mount');
    if (tabMeta.key === 'courseDocuments') {
      renderCourseDocsPanel(mount, cfg);
      refreshIcons(container);
      return;
    }

    const items = cfg[tabMeta.key] || [];
    const columns = [
      { key: 'name', label: 'Name', sortable: true, render: (r) => `<strong>${escapeHtml(r.name)}</strong>` },
      ...getExtraColumns(tabMeta.key, cfg),
      { key: 'status', label: 'Status', sortable: true, render: (r) => renderBadge(r.status) },
      {
        key: 'actions',
        label: 'Actions',
        align: 'right',
        render: (r) => {
          const toggleLabel = r.status === 'active' ? 'Deactivate' : 'Activate';
          return `
            <div class="table-actions">
              <button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${escapeHtml(r.id)}">Edit</button>
              <button type="button" class="btn btn-secondary btn-xs" data-action="toggle" data-id="${escapeHtml(r.id)}">${toggleLabel}</button>
              <button type="button" class="btn btn-ghost btn-xs" data-action="delete" data-id="${escapeHtml(r.id)}" aria-label="Delete ${escapeHtml(r.name)}"><i data-lucide="trash-2"></i></button>
            </div>`;
        }
      }
    ];

    renderDataTable(mount, {
      columns,
      rows: items,
      searchPlaceholder: `Search ${tabMeta.label.toLowerCase()}...`,
      emptyState: {
        icon: 'sliders-horizontal',
        title: `No ${tabMeta.label} Configured`,
        description: `Create your first ${tabMeta.singular.toLowerCase()} to use it across student admissions, profiles, attendance, exams, and reports.`,
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="cfg-empty-add">Add ${escapeHtml(tabMeta.singular)}</button>`
      },
      async onRowAction(action, id) {
        const item = erpService.findById(items, id);
        if (!item) return;
        if (action === 'edit') {
          openItemModal(tabMeta, item);
        } else if (action === 'toggle') {
          erpService.toggleConfigStatus(tabMeta.key, id);
          showToast(`${item.name} updated.`, 'info');
          render();
        } else if (action === 'delete') {
          if (erpService.isRecordInUse(id)) {
            showToast(`${item.name} is used by other records. Set status to Inactive instead.`, 'warning');
            return;
          }
          const ok = await confirmDialog({
            title: `Delete ${tabMeta.singular}`,
            message: `Delete "${item.name}"?`,
            confirmLabel: 'Delete'
          });
          if (!ok) return;
          const deleted = erpService.deleteConfigItem(tabMeta.key, id);
          if (!deleted) {
            showToast(`${item.name} is used by other records. Set status to Inactive instead.`, 'warning');
            return;
          }
          showToast(`${item.name} deleted.`, 'success');
          render();
        }
      }
    });

    container.querySelector('#cfg-empty-add')?.addEventListener('click', () => openItemModal(tabMeta));
    refreshIcons(container);
  }

  render();
}
