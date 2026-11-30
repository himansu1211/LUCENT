import { escapeHtml, refreshIcons } from '../utils/dom.js';

let currentModal = null;
let lastFocused = null;

export function closeModal() {
  if (currentModal && currentModal.parentNode) {
    currentModal.parentNode.removeChild(currentModal);
  }
  currentModal = null;
  document.removeEventListener('keydown', onEscPress);
  if (lastFocused && typeof lastFocused.focus === 'function') {
    lastFocused.focus();
  }
  lastFocused = null;
}

function onEscPress(e) {
  if (e.key === 'Escape') closeModal();
}

export function openModal({ title, bodyHtml, footerHtml = '', size = 'md', onMount }) {
  closeModal();
  lastFocused = document.activeElement;

  const root = document.getElementById('modal-root');
  if (!root) return null;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-dialog modal-${size}" role="dialog" aria-modal="true" aria-labelledby="lucent-modal-title">
      <div class="modal-header">
        <h2 class="modal-title" id="lucent-modal-title">${escapeHtml(title)}</h2>
        <button type="button" class="icon-btn" data-modal-close aria-label="Close dialog">
          <i data-lucide="x"></i>
        </button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
    </div>
  `;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  root.appendChild(overlay);
  currentModal = overlay;
  document.addEventListener('keydown', onEscPress);
  refreshIcons(overlay);

  const firstInput = overlay.querySelector('input, select, textarea, button:not([data-modal-close])');
  if (firstInput) firstInput.focus();

  if (typeof onMount === 'function') {
    onMount(overlay, closeModal);
  }
  return overlay;
}

export function confirmDialog({
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger'
}) {
  return new Promise((resolve) => {
    let done = false;
    function finish(val) {
      if (done) return;
      done = true;
      closeModal();
      resolve(val);
    }

    const overlay = openModal({
      title,
      size: 'sm',
      bodyHtml: `<p style="margin-bottom:0">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-confirm-cancel>${escapeHtml(cancelLabel)}</button>
        <button type="button" class="btn btn-${variant}" data-confirm-ok>${escapeHtml(confirmLabel)}</button>
      `,
      onMount(el) {
        el.querySelector('[data-confirm-cancel]').addEventListener('click', () => finish(false));
        el.querySelector('[data-confirm-ok]').addEventListener('click', () => finish(true));
        el.querySelectorAll('[data-modal-close]').forEach((btn) =>
          btn.addEventListener('click', () => finish(false))
        );
      }
    });

    if (!overlay) resolve(false);
  });
}
