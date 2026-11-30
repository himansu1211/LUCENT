import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, readFileAsDataUrl, refreshIcons } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { showToast } from '../components/toast.js';
import { confirmDialog, openModal } from '../components/modal.js';
import { fieldInput } from '../components/form-field.js';

export function renderSettings(container) {
  let activeTab = 'profile';

  function render() {
    const s = store.getState();
    const inst = s.institution;
    const set = s.settings;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Institution Settings</h1>
          <p>Configure institution identity, grading bands, attendance thresholds, payroll currency, and document templates. Use Load Sample Data in the top bar to populate the application with fictional demonstration records.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="set-reset-all">Reset to Clean Empty State</button>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'profile' ? 'active' : ''}" data-set-tab="profile">Institution Profile</button>
        <button type="button" class="tab-btn ${activeTab === 'grading' ? 'active' : ''}" data-set-tab="grading">Grading Rules</button>
        <button type="button" class="tab-btn ${activeTab === 'rules' ? 'active' : ''}" data-set-tab="rules">Attendance &amp; Payroll</button>
        <button type="button" class="tab-btn ${activeTab === 'templates' ? 'active' : ''}" data-set-tab="templates">Document Templates</button>
      </div>

      <div class="card">
        <div class="card-body" id="set-body"></div>
      </div>
    `;

    container.querySelectorAll('[data-set-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.setTab;
        render();
      });
    });

    container.querySelector('#set-reset-all').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Reset Workspace to Empty State',
        message: 'Clear all in-memory records and restore an empty academic configuration?',
        confirmLabel: 'Reset Everything'
      });
      if (!ok) return;
      erpService.resetAllData();
      showToast('Workspace reset to clean empty state.', 'info');
      render();
    });

    const body = container.querySelector('#set-body');

    if (activeTab === 'profile') {
      const logoImg = inst.logoDataUrl
        ? `<img src="${escapeHtml(inst.logoDataUrl)}" alt="Institution logo" style="width:100%;height:100%;object-fit:contain">`
        : `<span class="text-muted" style="font-size:0.75rem">No Logo</span>`;
      const clearBtn = inst.logoDataUrl ? `<button type="button" class="btn btn-ghost btn-sm" id="inst-logo-clear">Remove Logo</button>` : '';

      body.innerHTML = `
        <form id="inst-profile-form" novalidate>
          <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;flex-wrap:wrap">
            <div style="width:68px;height:68px;border:1px solid var(--color-border-strong);border-radius:var(--radius-md);display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--color-surface-subtle)">
              ${logoImg}
            </div>
            <div>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer">
                <span>Upload Institution Logo</span>
                <input type="file" id="inst-logo-input" accept="image/*" hidden>
              </label>
              ${clearBtn}
              <div class="form-help" style="margin-top:4px">Logo appears on marksheets and official documents when uploaded.</div>
            </div>
          </div>

          <div class="form-grid">
            ${fieldInput({ name: 'name', label: 'Institution Name', value: inst.name, required: true })}
            ${fieldInput({ name: 'code', label: 'Institution Code', value: inst.code, required: true })}
            ${fieldInput({ name: 'type', label: 'Institution Category / Type', value: inst.type })}
            ${fieldInput({ name: 'email', label: 'Official Email', type: 'email', value: inst.email })}
            ${fieldInput({ name: 'phone', label: 'Official Phone', value: inst.phone })}
            ${fieldInput({ name: 'website', label: 'Website URL', value: inst.website })}
            ${fieldInput({ name: 'address', label: 'Street Address', value: inst.address })}
            ${fieldInput({ name: 'city', label: 'City', value: inst.city })}
            ${fieldInput({ name: 'state', label: 'State / Province', value: inst.state })}
            ${fieldInput({ name: 'postalCode', label: 'Postal Code', value: inst.postalCode })}
            ${fieldInput({ name: 'country', label: 'Country', value: inst.country })}
          </div>
          <div style="margin-top:16px;display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">Save Institution Profile</button>
          </div>
        </form>
      `;

      body.querySelector('#inst-logo-input').addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const dataUrl = await readFileAsDataUrl(file);
        erpService.updateInstitution({ logoDataUrl: dataUrl });
        showToast('Institution logo updated.', 'success');
        render();
      });

      body.querySelector('#inst-logo-clear')?.addEventListener('click', () => {
        erpService.updateInstitution({ logoDataUrl: '' });
        render();
      });

      body.querySelector('#inst-profile-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = validateForm(e.target, {
          name: { required: true, label: 'Institution Name' },
          code: { required: true, label: 'Institution Code' },
          email: { email: true, label: 'Official Email' }
        });
        if (!res.valid) return;
        erpService.updateInstitution(res.data);
        showToast('Institution profile updated.', 'success');
      });
    } else if (activeTab === 'grading') {
      let rowsHtml = '';
      set.gradingRules.forEach((g, idx) => {
        rowsHtml += `
          <tr>
            <td><strong>${escapeHtml(g.grade)}</strong></td>
            <td>${g.minPct}%</td>
            <td>${g.maxPct}%</td>
            <td>${g.points}</td>
            <td>${escapeHtml(g.remark)}</td>
            <td class="text-right">
              <button type="button" class="btn btn-ghost btn-xs" data-del-grade="${idx}" aria-label="Remove grade ${escapeHtml(g.grade)}"><i data-lucide="trash-2"></i></button>
            </td>
          </tr>`;
      });

      body.innerHTML = `
        <div class="table-toolbar">
          <p class="text-secondary" style="margin:0">Configured grade bands automatically calculate grades on examination marksheets.</p>
          <button type="button" class="btn btn-primary btn-sm" id="add-grade-band-btn">Add Grade Band</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Grade</th><th>Min %</th><th>Max %</th><th>Grade Points</th><th>Remark</th><th class="text-right">Action</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;

      body.querySelectorAll('[data-del-grade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.delGrade);
          const next = set.gradingRules.filter((_, i) => i !== idx);
          erpService.updateSettings('gradingRules', next);
          showToast('Grade band removed.', 'info');
          render();
        });
      });

      body.querySelector('#add-grade-band-btn').addEventListener('click', () => {
        openModal({
          title: 'Add Grade Band',
          size: 'sm',
          bodyHtml: `
            <form id="grade-band-form" novalidate>
              <div class="form-grid">
                ${fieldInput({ name: 'grade', label: 'Grade Label', required: true, placeholder: 'e.g. A+' })}
                ${fieldInput({ name: 'points', label: 'Grade Points', type: 'number', value: '8', required: true, attrs: 'step="0.5" min="0" max="10"' })}
                ${fieldInput({ name: 'minPct', label: 'Min Percentage', type: 'number', required: true, attrs: 'step="0.01" min="0" max="100"' })}
                ${fieldInput({ name: 'maxPct', label: 'Max Percentage', type: 'number', required: true, attrs: 'step="0.01" min="0" max="100"' })}
                ${fieldInput({ name: 'remark', label: 'Remark', required: true, placeholder: 'e.g. Very Good', spanFull: true })}
              </div>
            </form>
          `,
          footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="grade-band-form" class="btn btn-primary">Add Band</button>`,
          onMount(overlay, close) {
            overlay.querySelector('#grade-band-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const res = validateForm(e.target, {
                grade: { required: true, label: 'Grade' },
                points: { required: true, min: 0, label: 'Points' },
                minPct: { required: true, min: 0, max: 100, label: 'Min %' },
                maxPct: { required: true, min: 0, max: 100, label: 'Max %' },
                remark: { required: true, label: 'Remark' }
              });
              if (!res.valid) return;
              const next = [
                ...set.gradingRules,
                {
                  grade: res.data.grade,
                  minPct: Number(res.data.minPct),
                  maxPct: Number(res.data.maxPct),
                  points: Number(res.data.points),
                  remark: res.data.remark
                }
              ].sort((a, b) => b.minPct - a.minPct);
              erpService.updateSettings('gradingRules', next);
              close();
              showToast('Grade band added.', 'success');
              render();
            });
          }
        });
      });
    } else if (activeTab === 'rules') {
      body.innerHTML = `
        <form id="rules-form" novalidate>
          <h3>Attendance Rules</h3>
          <div class="form-grid" style="margin-bottom:20px">
            ${fieldInput({
              name: 'minimumPercentage',
              label: 'Minimum Attendance Threshold (%)',
              type: 'number',
              value: set.attendanceRules.minimumPercentage,
              required: true,
              attrs: 'min="1" max="100"',
              help: 'Students below this percentage trigger low-attendance indicators.'
            })}
            ${fieldInput({
              name: 'lateWeight',
              label: 'Late Arrival Weight (0 to 1)',
              type: 'number',
              value: set.attendanceRules.lateWeight,
              required: true,
              attrs: 'step="0.05" min="0" max="1"'
            })}
            <div class="form-group form-span-full">
              <label class="checkbox-row">
                <input type="checkbox" name="lateCountsAsPresent" ${set.attendanceRules.lateCountsAsPresent ? 'checked' : ''}>
                <span>Count "Late" status towards attendance percentage using configured weight</span>
              </label>
            </div>
          </div>

          <h3>Payroll Configuration</h3>
          <div class="form-grid">
            ${fieldInput({ name: 'currencySymbol', label: 'Currency Symbol', value: set.payrollRules.currencySymbol, required: true })}
            ${fieldInput({ name: 'currencyCode', label: 'Currency Code', value: set.payrollRules.currencyCode, required: true })}
          </div>
          <div style="margin-top:16px;display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">Save Rules</button>
          </div>
        </form>
      `;

      body.querySelector('#rules-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = validateForm(e.target, {
          minimumPercentage: { required: true, min: 1, max: 100, label: 'Minimum Percentage' },
          lateWeight: { required: true, min: 0, max: 1, label: 'Late Weight' },
          currencySymbol: { required: true, label: 'Currency Symbol' },
          currencyCode: { required: true, label: 'Currency Code' }
        });
        if (!res.valid) return;
        erpService.updateSettings('attendanceRules', {
          minimumPercentage: Number(res.data.minimumPercentage),
          lateWeight: Number(res.data.lateWeight),
          lateCountsAsPresent: Boolean(e.target.elements.lateCountsAsPresent.checked)
        });
        erpService.updateSettings('payrollRules', {
          ...set.payrollRules,
          currencySymbol: res.data.currencySymbol,
          currencyCode: res.data.currencyCode
        });
        showToast('Attendance and payroll rules updated.', 'success');
      });
    } else if (activeTab === 'templates') {
      const dt = set.documentTemplates;
      body.innerHTML = `
        <form id="tpl-form" novalidate>
          <div class="form-grid">
            <div class="form-group">
              <label class="checkbox-row">
                <input type="checkbox" name="idCardShowPhoto" ${dt.idCardShowPhoto ? 'checked' : ''}>
                <span>Show Student Photograph on ID Cards</span>
              </label>
            </div>
            <div class="form-group">
              <label class="checkbox-row">
                <input type="checkbox" name="idCardShowGuardian" ${dt.idCardShowGuardian ? 'checked' : ''}>
                <span>Show Guardian Contact on ID Cards</span>
              </label>
            </div>
            ${fieldInput({ name: 'idCardFooterNote', label: 'ID Card Footer Note', value: dt.idCardFooterNote, spanFull: true })}
            ${fieldInput({ name: 'marksheetHeaderNote', label: 'Marksheet Sub-Header', value: dt.marksheetHeaderNote, spanFull: true })}
            ${fieldInput({ name: 'marksheetFooterNote', label: 'Marksheet Signatory Title', value: dt.marksheetFooterNote, spanFull: true })}
          </div>
          <div style="margin-top:16px;display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">Save Document Templates</button>
          </div>
        </form>
      `;

      body.querySelector('#tpl-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        erpService.updateSettings('documentTemplates', {
          idCardShowPhoto: Boolean(e.target.elements.idCardShowPhoto.checked),
          idCardShowGuardian: Boolean(e.target.elements.idCardShowGuardian.checked),
          idCardFooterNote: String(fd.get('idCardFooterNote') || ''),
          marksheetHeaderNote: String(fd.get('marksheetHeaderNote') || ''),
          marksheetFooterNote: String(fd.get('marksheetFooterNote') || '')
        });
        showToast('Document template preferences saved.', 'success');
      });
    }

    refreshIcons(container);
  }

  render();
}
