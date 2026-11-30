import { escapeHtml } from '../utils/dom.js';

export function fieldInput(opts) {
  const id = `fld_${opts.name}`;
  const reqStar = opts.required ? '<span class="req" aria-hidden="true">*</span>' : '';
  const reqAttr = opts.required ? 'required' : '';
  const helpHtml = opts.help ? `<div class="form-help">${escapeHtml(opts.help)}</div>` : '';
  const spanClass = opts.spanFull ? 'form-span-full' : '';

  return `
    <div class="form-group ${spanClass}">
      <label class="form-label" for="${id}">${escapeHtml(opts.label)}${reqStar}</label>
      <input id="${id}" name="${escapeHtml(opts.name)}" type="${escapeHtml(opts.type || 'text')}" class="form-control" value="${escapeHtml(opts.value ?? '')}" placeholder="${escapeHtml(opts.placeholder || '')}" ${reqAttr} ${opts.attrs || ''}>
      ${helpHtml}
      <div class="form-error" data-error-for="${escapeHtml(opts.name)}" aria-live="polite"></div>
    </div>
  `;
}

export function fieldSelect(opts) {
  const id = `fld_${opts.name}`;
  const reqStar = opts.required ? '<span class="req" aria-hidden="true">*</span>' : '';
  const reqAttr = opts.required ? 'required' : '';
  const helpHtml = opts.help ? `<div class="form-help">${escapeHtml(opts.help)}</div>` : '';
  const spanClass = opts.spanFull ? 'form-span-full' : '';

  let optionsHtml = `<option value="">${escapeHtml(opts.placeholder || 'Select...')}</option>`;
  for (const item of opts.options || []) {
    const selected = String(item.value) === String(opts.value ?? '') ? 'selected' : '';
    optionsHtml += `<option value="${escapeHtml(item.value)}" ${selected}>${escapeHtml(item.label)}</option>`;
  }

  return `
    <div class="form-group ${spanClass}">
      <label class="form-label" for="${id}">${escapeHtml(opts.label)}${reqStar}</label>
      <select id="${id}" name="${escapeHtml(opts.name)}" class="form-control" ${reqAttr}>
        ${optionsHtml}
      </select>
      ${helpHtml}
      <div class="form-error" data-error-for="${escapeHtml(opts.name)}" aria-live="polite"></div>
    </div>
  `;
}

export function fieldTextarea(opts) {
  const id = `fld_${opts.name}`;
  const reqStar = opts.required ? '<span class="req" aria-hidden="true">*</span>' : '';
  const reqAttr = opts.required ? 'required' : '';
  const spanClass = opts.spanFull === false ? '' : 'form-span-full';

  return `
    <div class="form-group ${spanClass}">
      <label class="form-label" for="${id}">${escapeHtml(opts.label)}${reqStar}</label>
      <textarea id="${id}" name="${escapeHtml(opts.name)}" rows="${opts.rows || 3}" class="form-control" placeholder="${escapeHtml(opts.placeholder || '')}" ${reqAttr}>${escapeHtml(opts.value ?? '')}</textarea>
      <div class="form-error" data-error-for="${escapeHtml(opts.name)}" aria-live="polite"></div>
    </div>
  `;
}
