import { escapeHtml } from '../utils/dom.js';

const badgeTypes = {
  active: 'success',
  approved: 'success',
  paid: 'success',
  present: 'success',
  pass: 'success',
  completed: 'success',
  simulated_sent: 'success',
  enrolled: 'teal',
  graduated: 'teal',
  promoted: 'teal',
  alumni: 'teal',
  locked: 'teal',
  pending: 'warning',
  submitted: 'warning',
  notice_period: 'warning',
  under_review: 'warning',
  scheduled: 'info',
  ongoing: 'info',
  onboarding: 'info',
  reviewed: 'info',
  late: 'warning',
  on_leave: 'warning',
  leave: 'info',
  draft: 'neutral',
  inactive: 'neutral',
  separated: 'neutral',
  archived: 'neutral',
  rejected: 'danger',
  withdrawn: 'danger',
  absent: 'danger',
  fail: 'danger',
  suspended: 'danger'
};

export function renderBadge(status, customLabel) {
  const key = String(status || '').toLowerCase();
  const variant = badgeTypes[key] || 'neutral';
  const label = customLabel || String(status || 'Unknown').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return `<span class="badge badge-${variant}">${escapeHtml(label)}</span>`;
}
