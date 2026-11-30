import { escapeHtml } from '../utils/dom.js';

export function renderEmptyState({ icon = 'folder-open', title, description, actionsHtml = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-state-icon" aria-hidden="true">
        <i data-lucide="${escapeHtml(icon)}"></i>
      </div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
      ${actionsHtml ? `<div class="empty-state-actions">${actionsHtml}</div>` : ''}
    </div>
  `;
}
