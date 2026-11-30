import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, todayISO } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { renderDataTable } from '../components/data-table.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect, fieldTextarea } from '../components/form-field.js';

export function renderAcademicCalendar(container) {
  function openEventForm(existing = null) {
    const state = store.getState();
    const yearOptions = state.academicYears.map((year) => ({ value: year.id, label: year.name }));

    openModal({
      title: existing ? 'Edit Calendar Entry' : 'Add Calendar Entry',
      bodyHtml: `
        <form id="calendar-form" novalidate>
          <div class="form-grid">
            ${fieldInput({ name: 'title', label: 'Title', value: existing?.title || '', required: true, spanFull: true })}
            ${fieldSelect({
              name: 'type',
              label: 'Entry Type',
              value: existing?.type || 'Holiday',
              required: true,
              options: ['Holiday', 'Term', 'Event', 'Examination'].map((type) => ({ value: type, label: type }))
            })}
            ${fieldSelect({ name: 'academicYearId', label: 'Academic Year', value: existing?.academicYearId || '', options: yearOptions })}
            ${fieldInput({ name: 'startDate', label: 'Start Date', type: 'date', value: existing?.startDate || '', required: true })}
            ${fieldInput({ name: 'endDate', label: 'End Date', type: 'date', value: existing?.endDate || '', required: true })}
            ${fieldTextarea({ name: 'description', label: 'Notes', value: existing?.description || '', spanFull: true })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="submit" form="calendar-form" class="btn btn-primary">Save Entry</button>
      `,
      onMount(overlay, close) {
        const form = overlay.querySelector('#calendar-form');
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const result = validateForm(form, {
            title: { required: true, label: 'Title' },
            type: { required: true, label: 'Entry Type' },
            startDate: { required: true, label: 'Start Date' },
            endDate: {
              required: true,
              label: 'End Date',
              custom(value, data) {
                if (value < data.get('startDate')) return 'End date must be on or after the start date.';
                return '';
              }
            }
          });
          if (!result.valid) return;

          erpService.saveCalendarEvent({ ...result.data, id: existing?.id });
          close();
          showToast('Calendar entry saved.', 'success');
          render();
        });
      }
    });
  }

  async function handleRowAction(action, id) {
    const event = erpService.findById(store.getState().academicCalendar || [], id);
    if (!event) return;

    if (action === 'edit') {
      openEventForm(event);
      return;
    }

    const confirmed = await confirmDialog({
      title: 'Delete Calendar Entry',
      message: `Delete "${event.title}" from the academic calendar?`
    });
    if (!confirmed) return;

    erpService.deleteCalendarEvent(id);
    showToast('Calendar entry deleted.', 'success');
    render();
  }

  function render() {
    const state = store.getState();
    const entries = [...(state.academicCalendar || [])].sort((a, b) => a.startDate.localeCompare(b.startDate));
    const upcomingCount = entries.filter((item) => item.endDate >= todayISO()).length;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Academic Calendar &amp; Holidays</h1>
          <p>Plan academic terms, events, examinations, and institutional holidays.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="calendar-add-btn">Add Calendar Entry</button>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Calendar Entries</h2>
          <span class="badge badge-teal">${upcomingCount} upcoming</span>
        </div>
        <div class="card-body" id="calendar-table"></div>
      </div>
    `;

    container.querySelector('#calendar-add-btn').addEventListener('click', () => openEventForm());
    renderDataTable(container.querySelector('#calendar-table'), {
      rows: entries.map((item) => ({
        ...item,
        academicYear: erpService.getName(state.academicYears, item.academicYearId, 'All years'),
        _searchText: `${item.title} ${item.type} ${item.description || ''}`
      })),
      searchPlaceholder: 'Search calendar entries...',
      filters: [{
        key: 'type',
        label: 'Entry Type',
        options: ['Holiday', 'Term', 'Event', 'Examination'].map((type) => ({ value: type, label: type })),
        predicate: (item, type) => item.type === type
      }],
      emptyState: {
        icon: 'calendar-days',
        title: 'No Calendar Entries',
        description: 'Add academic dates, events, examinations, and holidays for your institution.'
      },
      columns: [
        { key: 'title', label: 'Title', sortable: true, render: (item) => `<strong>${escapeHtml(item.title)}</strong>` },
        { key: 'type', label: 'Type', sortable: true },
        { key: 'startDate', label: 'Starts', sortable: true, render: (item) => formatDate(item.startDate) },
        { key: 'endDate', label: 'Ends', sortable: true, render: (item) => formatDate(item.endDate) },
        { key: 'academicYear', label: 'Academic Year', sortable: true },
        { key: 'description', label: 'Notes', render: (item) => escapeHtml(item.description || '—') },
        {
          key: 'actions',
          label: 'Actions',
          align: 'right',
          render: (item) => `
            <button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${escapeHtml(item.id)}">Edit</button>
            <button type="button" class="btn btn-ghost btn-xs" data-action="delete" data-id="${escapeHtml(item.id)}">Delete</button>`
        }
      ],
      onRowAction: handleRowAction
    });
  }

  render();
}
