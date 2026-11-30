import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { mailService } from '../services/mail-service.js';
import { escapeHtml, formatDateTime, refreshIcons } from '../utils/dom.js';
import { renderBadge } from '../components/badge.js';
import { renderEmptyState } from '../components/empty-state.js';
import { showToast } from '../components/toast.js';

export function renderMail(container) {
  let activeTab = 'compose';
  const composer = {
    draftId: '',
    categories: ['students'],
    studentFilters: { activeOnly: true, departmentId: '', courseId: '', classId: '', sectionId: '' },
    facultyFilters: { activeOnly: true, departmentId: '' },
    staffFilters: { activeOnly: true, departmentId: '' },
    clubOptions: { mode: 'all_members', clubIds: [], selectedMemberKeys: [] },
    excludedKeys: [],
    cc: '',
    bcc: 'Privacy-protected bulk dispatch (BCC)',
    subject: '',
    body: '',
    includeSignature: true,
    scheduledFor: '',
    attachments: []
  };

  function toggleValue(arr, val) {
    const idx = arr.indexOf(val);
    if (idx === -1) arr.push(val);
    else arr.splice(idx, 1);
  }

  function showComposeTab(mount, s) {
    const cfg = s.academicConfig;
    const resolved = mailService.resolveRecipients(composer);
    const sigText = `\n\n--\n${s.institution.name}\n${s.institution.email || ''} ${s.institution.phone ? '| ' + s.institution.phone : ''}`;

    const fromValue = s.auth?.authenticated && s.auth?.institutionalEmail
      ? s.auth.institutionalEmail
      : 'Locked — uses authenticated institutional email once login is enabled';

    const categoryList = [
      { key: 'students', label: `Students (${s.students.length})` },
      { key: 'faculty', label: `Faculty (${s.faculty.length})` },
      { key: 'staff', label: `Staff (${s.staff.length})` },
      { key: 'clubs', label: `Clubs & Members (${s.clubs.length} clubs)` }
    ];

    let catCheckboxes = '';
    for (const cat of categoryList) {
      const checked = composer.categories.includes(cat.key) ? 'checked' : '';
      catCheckboxes += `
        <label class="checkbox-row">
          <input type="checkbox" data-mail-cat="${cat.key}" ${checked}>
          <span><strong>${escapeHtml(cat.label)}</strong></span>
        </label>`;
    }

    let studentFiltersHtml = '';
    if (composer.categories.includes('students')) {
      let clsOpts = '<option value="">All Classes</option>';
      for (const c of cfg.classes) {
        clsOpts += `<option value="${c.id}" ${composer.studentFilters.classId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
      }
      let secOpts = '<option value="">All Sections</option>';
      for (const sec of cfg.sections) {
        secOpts += `<option value="${sec.id}" ${composer.studentFilters.sectionId === sec.id ? 'selected' : ''}>${escapeHtml(sec.name)}</option>`;
      }
      studentFiltersHtml = `
        <div style="padding-top:10px;border-top:1px solid var(--color-border);margin-bottom:12px">
          <div class="form-label" style="margin-bottom:6px">Student Filters</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <select class="form-control" id="mf-stu-class" aria-label="Filter students by class">${clsOpts}</select>
            <select class="form-control" id="mf-stu-sec" aria-label="Filter students by section">${secOpts}</select>
          </div>
        </div>`;
    }

    let facultyFiltersHtml = '';
    if (composer.categories.includes('faculty')) {
      let opts = '<option value="">All Faculty Departments</option>';
      for (const d of cfg.employeeDepartments) {
        opts += `<option value="${d.id}" ${composer.facultyFilters.departmentId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`;
      }
      facultyFiltersHtml = `
        <div style="padding-top:10px;border-top:1px solid var(--color-border);margin-bottom:12px">
          <div class="form-label" style="margin-bottom:6px">Faculty Department Filter</div>
          <select class="form-control" id="mf-fac-dept" aria-label="Filter faculty by department">${opts}</select>
        </div>`;
    }

    let staffFiltersHtml = '';
    if (composer.categories.includes('staff')) {
      let opts = '<option value="">All Employee Departments</option>';
      for (const d of cfg.employeeDepartments) {
        opts += `<option value="${d.id}" ${composer.staffFilters.departmentId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`;
      }
      staffFiltersHtml = `
        <div style="padding-top:10px;border-top:1px solid var(--color-border);margin-bottom:12px">
          <div class="form-label" style="margin-bottom:6px">Employee Department Filter</div>
          <select class="form-control" id="mf-stf-dept" aria-label="Filter employees by department">${opts}</select>
        </div>`;
    }

    let clubFiltersHtml = '';
    if (composer.categories.includes('clubs')) {
      let clubChecks = '';
      if (composer.clubOptions.mode === 'selected_clubs') {
        if (s.clubs.length === 0) {
          clubChecks = '<span class="text-muted">No clubs available.</span>';
        } else {
          clubChecks = '<div style="display:flex;flex-direction:column;gap:4px">';
          for (const c of s.clubs) {
            const checked = composer.clubOptions.clubIds.includes(c.id) ? 'checked' : '';
            clubChecks += `<label class="checkbox-row"><input type="checkbox" data-mf-club-id="${c.id}" ${checked}><span>${escapeHtml(c.name)}</span></label>`;
          }
          clubChecks += '</div>';
        }
      }

      clubFiltersHtml = `
        <div style="padding-top:10px;border-top:1px solid var(--color-border);margin-bottom:12px">
          <div class="form-label" style="margin-bottom:6px">Club Targeting</div>
          <select class="form-control" id="mf-club-mode" style="margin-bottom:8px" aria-label="Club recipient mode">
            <option value="all_members" ${composer.clubOptions.mode === 'all_members' ? 'selected' : ''}>All Club Members</option>
            <option value="selected_clubs" ${composer.clubOptions.mode === 'selected_clubs' ? 'selected' : ''}>Selected Clubs</option>
            <option value="presidents" ${composer.clubOptions.mode === 'presidents' ? 'selected' : ''}>Club Presidents Only</option>
            <option value="coordinators" ${composer.clubOptions.mode === 'coordinators' ? 'selected' : ''}>Faculty Coordinators Only</option>
          </select>
          ${clubChecks}
        </div>`;
    }

    let previewRowsHtml = '<div style="padding:12px" class="text-muted">No valid recipients matched.</div>';
    if (resolved.validRecipients.length > 0) {
      previewRowsHtml = '';
      for (const r of resolved.validRecipients) {
        previewRowsHtml += `
          <div class="recipient-chip-row">
            <div style="min-width:0">
              <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.name)}</div>
              <div class="text-muted" style="font-size:0.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.email)} · ${escapeHtml(r.category)}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-xs" data-excl-key="${escapeHtml(r.key)}" title="Exclude recipient">×</button>
          </div>`;
      }
    }

    let exclNote = '';
    if (composer.excludedKeys.length > 0) {
      exclNote = `· Excluded: <strong>${composer.excludedKeys.length}</strong> <button type="button" class="btn-link" id="mf-clear-excl">Reset</button>`;
    }

    let tplOpts = '<option value="">Load Template...</option>';
    for (const t of s.mailTemplates) {
      tplOpts += `<option value="${t.id}">${escapeHtml(t.name)}</option>`;
    }

    let attBadges = '';
    composer.attachments.forEach((a, i) => {
      attBadges += `<span class="badge badge-neutral">${escapeHtml(a.name)} <button type="button" class="btn-link" data-rm-att="${i}">×</button></span>`;
    });

    const sendBtnText = composer.scheduledFor ? 'Schedule Simulated Send' : 'Simulate Send to All Selected';
    const sendDisabled = resolved.validRecipients.length === 0 ? 'disabled' : '';

    mount.innerHTML = `
      <div class="mail-layout">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Recipient Categories</h2></div>
          <div class="card-body">
            <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">${catCheckboxes}</div>
            ${studentFiltersHtml}
            ${facultyFiltersHtml}
            ${staffFiltersHtml}
            ${clubFiltersHtml}

            <div style="padding-top:12px;border-top:1px solid var(--color-border)">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <strong style="font-size:0.84375rem">Recipient Preview</strong>
                <span class="badge badge-teal">${resolved.validRecipients.length} ready</span>
              </div>
              <div class="text-muted" style="font-size:0.75rem;margin-bottom:8px">
                Duplicates removed: <strong>${resolved.duplicateCount}</strong> ·
                Invalid: <strong>${resolved.invalidEmails.length}</strong> ·
                Missing: <strong>${resolved.missingEmails.length}</strong>
                ${exclNote}
              </div>
              <div class="recipient-preview-list">${previewRowsHtml}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Compose Institutional Message</h2>
            <select id="mc-template" class="form-control" style="width:auto;min-width:200px" aria-label="Load message template">${tplOpts}</select>
          </div>
          <div class="card-body">
            <form id="mail-compose-form" novalidate>
              <div class="form-grid">
                <div class="form-group form-span-full">
                  <label class="form-label" for="mc-from">From</label>
                  <input id="mc-from" type="text" class="form-control" readonly disabled value="${escapeHtml(fromValue)}">
                  <div class="form-help">Direct sending uses your authenticated institutional email once institutional login is enabled.</div>
                </div>
                <div class="form-group form-span-full">
                  <label class="form-label">To (Recipients)</label>
                  <input type="text" class="form-control" readonly value="${resolved.validRecipients.length} unique verified recipient(s) across ${composer.categories.join(', ') || 'none'}">
                </div>
                <div class="form-group">
                  <label class="form-label" for="mc-cc">CC (Optional)</label>
                  <input id="mc-cc" type="text" class="form-control" value="${escapeHtml(composer.cc)}" placeholder="principal@example.test">
                </div>
                <div class="form-group">
                  <label class="form-label" for="mc-bcc">Privacy / BCC Mode</label>
                  <input id="mc-bcc" type="text" class="form-control" value="${escapeHtml(composer.bcc)}">
                </div>
                <div class="form-group form-span-full">
                  <label class="form-label" for="mc-subject">Subject <span class="req">*</span></label>
                  <input id="mc-subject" type="text" class="form-control" value="${escapeHtml(composer.subject)}" placeholder="Enter message subject..." required>
                </div>
                <div class="form-group form-span-full">
                  <label class="form-label" for="mc-body">Message Content <span class="req">*</span></label>
                  <textarea id="mc-body" class="form-control" rows="8" placeholder="Write your institutional communication..." required>${escapeHtml(composer.body)}</textarea>
                </div>
                <div class="form-group">
                  <label class="checkbox-row">
                    <input type="checkbox" id="mc-sig" ${composer.includeSignature ? 'checked' : ''}>
                    <span>Append Institutional Signature</span>
                  </label>
                </div>
                <div class="form-group">
                  <label class="form-label" for="mc-sched">Schedule Send (Optional)</label>
                  <input id="mc-sched" type="datetime-local" class="form-control" value="${escapeHtml(composer.scheduledFor)}">
                </div>
                <div class="form-group form-span-full">
                  <label class="form-label">Attachments (${composer.attachments.length})</label>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <label class="btn btn-secondary btn-xs" style="cursor:pointer">
                      <span>Attach File</span>
                      <input type="file" id="mc-attach-inp" hidden>
                    </label>
                    ${attBadges}
                  </div>
                </div>
              </div>
              <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn btn-secondary" id="mc-save-draft-btn">Save Draft</button>
                <button type="submit" class="btn btn-primary" ${sendDisabled}>${sendBtnText}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    function saveTypedFields() {
      composer.cc = mount.querySelector('#mc-cc')?.value || '';
      composer.bcc = mount.querySelector('#mc-bcc')?.value || '';
      composer.subject = mount.querySelector('#mc-subject')?.value || '';
      composer.body = mount.querySelector('#mc-body')?.value || '';
      composer.includeSignature = Boolean(mount.querySelector('#mc-sig')?.checked);
      composer.scheduledFor = mount.querySelector('#mc-sched')?.value || '';
    }

    mount.querySelectorAll('[data-mail-cat]').forEach((cb) => {
      cb.addEventListener('change', () => {
        saveTypedFields();
        toggleValue(composer.categories, cb.dataset.mailCat);
        render();
      });
    });

    mount.querySelector('#mf-stu-class')?.addEventListener('change', (e) => { saveTypedFields(); composer.studentFilters.classId = e.target.value; render(); });
    mount.querySelector('#mf-stu-sec')?.addEventListener('change', (e) => { saveTypedFields(); composer.studentFilters.sectionId = e.target.value; render(); });
    mount.querySelector('#mf-fac-dept')?.addEventListener('change', (e) => { saveTypedFields(); composer.facultyFilters.departmentId = e.target.value; render(); });
    mount.querySelector('#mf-stf-dept')?.addEventListener('change', (e) => { saveTypedFields(); composer.staffFilters.departmentId = e.target.value; render(); });
    mount.querySelector('#mf-club-mode')?.addEventListener('change', (e) => { saveTypedFields(); composer.clubOptions.mode = e.target.value; render(); });

    mount.querySelectorAll('[data-mf-club-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        saveTypedFields();
        toggleValue(composer.clubOptions.clubIds, cb.dataset.mfClubId);
        render();
      });
    });

    mount.querySelectorAll('[data-excl-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveTypedFields();
        composer.excludedKeys.push(btn.dataset.exclKey);
        render();
      });
    });

    mount.querySelector('#mf-clear-excl')?.addEventListener('click', () => {
      saveTypedFields();
      composer.excludedKeys = [];
      render();
    });

    mount.querySelector('#mc-template').addEventListener('change', (e) => {
      const tpl = erpService.findById(s.mailTemplates, e.target.value);
      if (!tpl) return;
      composer.subject = tpl.subject;
      composer.body = tpl.body;
      render();
    });

    mount.querySelector('#mc-attach-inp').addEventListener('change', (e) => {
      saveTypedFields();
      const file = e.target.files?.[0];
      if (!file) return;
      composer.attachments.push({ name: file.name, size: `${Math.max(1, Math.round(file.size / 1024))} KB` });
      render();
    });

    mount.querySelectorAll('[data-rm-att]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveTypedFields();
        composer.attachments.splice(Number(btn.dataset.rmAtt), 1);
        render();
      });
    });

    mount.querySelector('#mc-sched').addEventListener('change', () => {
      saveTypedFields();
      render();
    });

    mount.querySelector('#mc-save-draft-btn').addEventListener('click', () => {
      saveTypedFields();
      const saved = mailService.saveDraft({ ...composer, id: composer.draftId || undefined });
      composer.draftId = saved.id;
      showToast('Draft saved in Phase 1 memory.', 'success');
    });

    mount.querySelector('#mail-compose-form').addEventListener('submit', (e) => {
      e.preventDefault();
      saveTypedFields();
      if (!composer.subject.trim() || !composer.body.trim()) {
        showToast('Enter both subject and message body.', 'warning');
        return;
      }
      if (resolved.validRecipients.length === 0) {
        showToast('Select at least one valid recipient.', 'warning');
        return;
      }
      const finalBody = composer.includeSignature ? `${composer.body}${sigText}` : composer.body;
      const categoryLabels = composer.categories.map((c) => (c === 'clubs' ? 'Clubs & Members' : c.charAt(0).toUpperCase() + c.slice(1)));

      mailService.simulateSend({
        recipientCategories: categoryLabels,
        recipients: resolved.validRecipients,
        cc: composer.cc,
        bcc: composer.bcc,
        subject: composer.subject.trim(),
        body: finalBody,
        attachments: composer.attachments,
        scheduledFor: composer.scheduledFor,
        clubId: composer.clubOptions.clubIds[0] || ''
      });

      showToast(`Simulated send complete for ${resolved.validRecipients.length} recipient(s).`, 'success');
      composer.subject = '';
      composer.body = '';
      composer.scheduledFor = '';
      composer.attachments = [];
      activeTab = 'history';
      render();
    });
  }

  function showDraftsTab(mount, s) {
    if (s.mailDrafts.length === 0) {
      mount.innerHTML = renderEmptyState({ icon: 'file-edit', title: 'No Saved Drafts', description: 'Save a draft from the composer to resume editing later.' });
      return;
    }

    let rowsHtml = '';
    for (const d of s.mailDrafts) {
      rowsHtml += `
        <tr>
          <td><strong>${escapeHtml(d.subject || '(No Subject)')}</strong></td>
          <td>${escapeHtml((d.categories || []).join(', '))}</td>
          <td>${formatDateTime(d.savedAt)}</td>
          <td class="text-right"><button type="button" class="btn btn-primary btn-xs" data-load-draft="${d.id}">Open in Composer</button></td>
        </tr>`;
    }

    mount.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>Subject</th><th>Categories</th><th>Saved</th><th class="text-right">Action</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    mount.querySelectorAll('[data-load-draft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = erpService.findById(s.mailDrafts, btn.dataset.loadDraft);
        if (!d) return;
        Object.assign(composer, JSON.parse(JSON.stringify(d)), { draftId: d.id });
        activeTab = 'compose';
        render();
      });
    });
  }

  function showHistoryTab(mount, s) {
    if (s.mailHistory.length === 0) {
      mount.innerHTML = renderEmptyState({ icon: 'mail-check', title: 'No Communications Dispatched', description: 'Simulated and scheduled institutional communications will appear here.' });
      return;
    }

    let rowsHtml = '';
    for (const h of s.mailHistory) {
      const label = h.status === 'simulated_sent' ? 'Simulated Sent' : 'Scheduled';
      rowsHtml += `
        <tr>
          <td><strong>${escapeHtml(h.subject)}</strong></td>
          <td>${escapeHtml((h.recipientCategories || []).join(', '))}</td>
          <td><span class="badge badge-teal">${h.recipientCount}</span></td>
          <td>${formatDateTime(h.scheduledFor || h.sentAt)}</td>
          <td>${renderBadge(h.status, label)}</td>
        </tr>`;
    }

    mount.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>Subject</th><th>Categories</th><th>Recipients</th><th>Timestamp</th><th>Status</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  function render() {
    const s = store.getState();
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Mail &amp; Communications</h1>
          <p>Unified multi-category institutional mailing composer (Students, Faculty, Employees, and Clubs &amp; Members).</p>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'compose' ? 'active' : ''}" data-mail-tab="compose">Compose</button>
        <button type="button" class="tab-btn ${activeTab === 'drafts' ? 'active' : ''}" data-mail-tab="drafts">Drafts (${s.mailDrafts.length})</button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-mail-tab="history">Simulated History (${s.mailHistory.length})</button>
      </div>

      <div id="mail-tab-mount"></div>
    `;

    container.querySelectorAll('[data-mail-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.mailTab;
        render();
      });
    });

    const mount = container.querySelector('#mail-tab-mount');
    if (activeTab === 'compose') showComposeTab(mount, s);
    else if (activeTab === 'drafts') showDraftsTab(mount, s);
    else showHistoryTab(mount, s);

    refreshIcons(container);
  }

  render();
}
