import { escapeHtml, refreshIcons } from '../utils/dom.js';

const toastIcons = {
  success: 'check-circle-2',
  warning: 'alert-triangle',
  danger: 'alert-octagon',
  info: 'info'
};

export function showToast(message, type = 'info', duration = 3800) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <i data-lucide="${toastIcons[type] || 'info'}"></i>
    <div class="toast-msg">${escapeHtml(message)}</div>
    <button type="button" class="toast-close" aria-label="Dismiss notification">
      <i data-lucide="x"></i>
    </button>
  `;

  function closeToast() {
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  }

  toast.querySelector('.toast-close').addEventListener('click', closeToast);
  container.appendChild(toast);
  refreshIcons(toast);

  if (duration > 0) {
    setTimeout(closeToast, duration);
  }
}
