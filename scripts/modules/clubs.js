import { store } from '../state.js';
import { erpService } from '../services/erp-service.js';
import { escapeHtml, formatDate, readFileAsDataUrl, refreshIcons, renderAvatar, todayISO } from '../utils/dom.js';
import { validateForm } from '../utils/validators.js';
import { renderBadge } from '../components/badge.js';
import { renderDataTable } from '../components/data-table.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { fieldInput, fieldSelect, fieldTextarea } from '../components/form-field.js';

const officerRoles = ['Member', 'President', 'Vice President', 'Secretary', 'Treasurer', 'Coordinator'];

export function renderClubs(container) {
  let selectedClubId = null;
  let clubTab = 'members';

  function openClubModal(existing = null) {
    const s = store.getState();
    let logoDataUrl = existing?.logoDataUrl || '';

    openModal({
      title: existing ? `Edit Club — ${existing.name}` : 'Create Club or Society',
      size: 'lg',
      bodyHtml: `
        <form id="club-form" novalidate>
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
            <div id="club-logo-prev">${renderAvatar(existing?.name || 'CL', logoDataUrl, true)}</div>
            <label class="btn btn-secondary btn-xs" style="cursor:pointer">
              <span>Upload Club Logo</span>
              <input type="file" id="club-logo-inp" accept="image/*" hidden>
            </label>
          </div>
          <div class="form-grid">
            ${fieldInput({ name: 'name', label: 'Club / Society Name', value: existing?.name || '', required: true })}
            ${fieldInput({ name: 'code', label: 'Club ID / Code', value: existing?.code || '', placeholder: 'Auto-generated if blank' })}
            ${fieldInput({ name: 'category', label: 'Category', value: existing?.category || '', required: true, placeholder: 'e.g. Technical, Cultural, Sports, Literary' })}
            ${fieldInput({ name: 'establishedDate', label: 'Establishment Date', type: 'date', value: existing?.establishedDate || todayISO() })}
            ${fieldInput({ name: 'email', label: 'Club Official Email', type: 'email', value: existing?.email || '' })}
            ${fieldInput({ name: 'capacity', label: 'Member Capacity', type: 'number', value: existing?.capacity ?? 50, attrs: 'min="1"' })}
            ${fieldSelect({
              name: 'facultyCoordinatorId',
              label: 'Faculty Coordinator',
              value: existing?.facultyCoordinatorId || '',
              placeholder: 'Assign Faculty Member (Optional)',
              options: s.faculty.map((f) => ({ value: f.id, label: `${f.fullName} (${f.employeeCode})` }))
            })}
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
            ${fieldInput({ name: 'eligibility', label: 'Eligibility Criteria', value: existing?.eligibility || 'Open to all enrolled students', spanFull: true })}
            ${fieldTextarea({ name: 'description', label: 'Description', value: existing?.description || '', rows: 3 })}
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="club-form" class="btn btn-primary">${existing ? 'Save Changes' : 'Create Club'}</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#club-logo-inp').addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          logoDataUrl = await readFileAsDataUrl(file);
          overlay.querySelector('#club-logo-prev').innerHTML = renderAvatar('CL', logoDataUrl, true);
        });

        overlay.querySelector('#club-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, {
            name: { required: true, label: 'Club Name' },
            category: { required: true, label: 'Category' },
            email: { email: true, label: 'Club Email' }
          });
          if (!res.valid) return;
          const saved = erpService.saveClub({
            ...res.data,
            capacity: Number(res.data.capacity) || 50,
            logoDataUrl,
            id: existing?.id
          });
          if (res.data.facultyCoordinatorId) {
            erpService.addClubMember({
              clubId: saved.id,
              personType: 'faculty',
              personId: res.data.facultyCoordinatorId,
              role: 'Coordinator'
            });
          }
          close();
          showToast(`Club "${saved.name}" saved.`, 'success');
          render();
        });
      }
    });
  }

  function openAddMemberModal(club) {
    const s = store.getState();
    const peopleOptions = [
      ...s.students.map((st) => ({ value: `student:${st.id}`, label: `Student: ${st.fullName} (${st.studentCode})` })),
      ...s.faculty.map((f) => ({ value: `faculty:${f.id}`, label: `Faculty: ${f.fullName} (${f.employeeCode})` })),
      ...s.staff.map((sf) => ({ value: `staff:${sf.id}`, label: `Employee: ${sf.fullName} (${sf.employeeCode})` }))
    ];

    if (peopleOptions.length === 0) {
      showToast('Register Students, Faculty, or Employees first to add club members.', 'warning');
      return;
    }

    openModal({
      title: `Add Member to ${club.name}`,
      size: 'sm',
      bodyHtml: `
        <form id="club-mem-form" novalidate>
          <div class="form-grid">
            ${fieldSelect({ name: 'personRef', label: 'Select Institutional Person', required: true, options: peopleOptions, spanFull: true })}
            ${fieldSelect({ name: 'role', label: 'Club Role / Officer Position', value: 'Member', required: true, options: officerRoles.map((r) => ({ value: r, label: r })), spanFull: true })}
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="club-mem-form" class="btn btn-primary">Add Member</button>`,
      onMount(overlay, close) {
        overlay.querySelector('#club-mem-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = validateForm(e.target, {
            personRef: { required: true, label: 'Person' },
            role: { required: true, label: 'Role' }
          });
          if (!res.valid) return;
          const [personType, personId] = res.data.personRef.split(':');
          const added = erpService.addClubMember({ clubId: club.id, personType, personId, role: res.data.role });
          if (!added.ok) {
            showToast(added.error, 'warning');
            return;
          }
          close();
          showToast('Member added to club.', 'success');
          render();
        });
      }
    });
  }

  function showClubDetail(club) {
    const s = store.getState();
    const members = s.clubMemberships.filter((m) => m.clubId === club.id && m.status === 'active' && !m.leftDate);
    const pastMembers = s.clubMemberships.filter((m) => m.clubId === club.id && (m.status !== 'active' || m.leftDate));
    const coordinator = club.facultyCoordinatorId ? erpService.getPerson('faculty', club.facultyCoordinatorId) : null;
    const president = members.find((m) => m.role === 'President');
    const secretary = members.find((m) => m.role === 'Secretary');
    const presPerson = president ? erpService.getPerson(president.personType, president.personId) : null;
    const secPerson = secretary ? erpService.getPerson(secretary.personType, secretary.personId) : null;
    const clubMails = s.mailHistory.filter((h) => h.clubId === club.id || (h.recipientCategories || []).includes('Clubs & Members'));

    let tabHtml = '';

    if (clubTab === 'members') {
      let memberRows = '<tr><td colspan="6" class="text-muted">No active members enrolled in this club yet.</td></tr>';
      if (members.length > 0) {
        memberRows = '';
        for (const m of members) {
          const p = erpService.getPerson(m.personType, m.personId);
          const roleBadge = m.role === 'Member' ? 'badge-neutral' : 'badge-teal';
          memberRows += `
            <tr>
              <td><strong>${escapeHtml(p?.fullName || 'Unknown')}</strong><div class="text-muted" style="font-size:0.75rem">${escapeHtml(p?.email || 'No email')}</div></td>
              <td><span class="badge badge-neutral">${escapeHtml(m.personType)}</span></td>
              <td class="mono">${escapeHtml(p?.code || '—')}</td>
              <td><span class="badge ${roleBadge}">${escapeHtml(m.role)}</span></td>
              <td>${formatDate(m.joinedDate)}</td>
              <td class="text-right"><button type="button" class="btn btn-ghost btn-xs" data-rm-mem="${m.id}">Remove</button></td>
            </tr>`;
        }
      }

      let pastHtml = '';
      if (pastMembers.length > 0) {
        let pastRows = '';
        for (const m of pastMembers) {
          const p = erpService.getPerson(m.personType, m.personId);
          pastRows += `
            <tr>
              <td><strong>${escapeHtml(p?.fullName || 'Unknown')}</strong></td>
              <td><span class="badge badge-neutral">${escapeHtml(m.role)}</span></td>
              <td>${formatDate(m.joinedDate)}</td>
              <td>${formatDate(m.leftDate)}</td>
            </tr>`;
        }
        pastHtml = `
          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--color-border)">
            <h4 style="margin:0 0 10px 0;font-size:0.875rem">Past Members</h4>
            <div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Name</th><th>Former Role</th><th>Joined</th><th>Left</th></tr></thead>
                <tbody>${pastRows}</tbody>
              </table>
            </div>
          </div>`;
      }

      tabHtml = `
        <div class="table-toolbar">
          <div class="text-secondary">Members: <strong>${members.length}</strong> / ${club.capacity} capacity</div>
          <button type="button" class="btn btn-primary btn-sm" id="club-add-mem-btn">Add Existing Person</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Person Type</th><th>Code</th><th>Role</th><th>Joined</th><th class="text-right">Action</th></tr></thead>
            <tbody>${memberRows}</tbody>
          </table>
        </div>
        ${pastHtml}
      `;
    } else if (clubTab === 'events') {
      let eventsHtml = '<p class="text-muted">No events scheduled.</p>';
      if (club.events && club.events.length > 0) {
        eventsHtml = '';
        for (const ev of club.events) {
          eventsHtml += `<div style="padding:6px 0;border-bottom:1px solid var(--color-border)"><strong>${escapeHtml(ev.title)}</strong> — ${formatDate(ev.date)} (${escapeHtml(ev.venue || 'TBA')})</div>`;
        }
      }

      let meetingsHtml = '<p class="text-muted">No meetings logged.</p>';
      if (club.meetings && club.meetings.length > 0) {
        meetingsHtml = '';
        for (const mt of club.meetings) {
          meetingsHtml += `<div style="padding:6px 0;border-bottom:1px solid var(--color-border)"><strong>${escapeHtml(mt.title)}</strong> — ${formatDate(mt.date)}</div>`;
        }
      }

      tabHtml = `
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Events &amp; Activities</h3></div>
            <div class="card-body">
              <form id="club-event-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
                <input type="text" name="title" class="form-control" style="flex:1;min-width:140px" placeholder="Event title..." required>
                <input type="date" name="date" class="form-control" style="width:auto" value="${todayISO()}" required>
                <input type="text" name="venue" class="form-control" style="width:120px" placeholder="Venue">
                <button type="submit" class="btn btn-primary btn-sm">Add</button>
              </form>
              ${eventsHtml}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3 class="card-title">Meetings</h3></div>
            <div class="card-body">
              <form id="club-meet-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
                <input type="text" name="title" class="form-control" style="flex:1;min-width:140px" placeholder="Meeting title..." required>
                <input type="date" name="date" class="form-control" style="width:auto" value="${todayISO()}" required>
                <button type="submit" class="btn btn-primary btn-sm">Log</button>
              </form>
              ${meetingsHtml}
            </div>
          </div>
        </div>
      `;
    } else if (clubTab === 'announcements') {
      let annHtml = '<p class="text-muted">No announcements posted.</p>';
      if (club.announcements && club.announcements.length > 0) {
        annHtml = '';
        for (const an of club.announcements) {
          annHtml += `<div style="padding:8px 0;border-bottom:1px solid var(--color-border)"><strong>${escapeHtml(an.title)}</strong> (${formatDate(an.date)})<div class="text-secondary">${escapeHtml(an.content)}</div></div>`;
        }
      }

      tabHtml = `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Club Announcements</h3></div>
          <div class="card-body">
            <form id="club-ann-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
              <input type="text" name="title" class="form-control" style="width:200px" placeholder="Title..." required>
              <input type="text" name="content" class="form-control" style="flex:1;min-width:200px" placeholder="Announcement message..." required>
              <button type="submit" class="btn btn-primary btn-sm">Post</button>
            </form>
            ${annHtml}
          </div>
        </div>
      `;
    } else {
      let mailListHtml = '<p class="text-muted">No club communications recorded yet.</p>';
      if (clubMails.length > 0) {
        mailListHtml = '';
        for (const m of clubMails) {
          mailListHtml += `<div style="padding:8px 0;border-bottom:1px solid var(--color-border)"><strong>${escapeHtml(m.subject)}</strong> · ${m.recipientCount} recipient(s) · ${renderBadge(m.status)}</div>`;
        }
      }

      tabHtml = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Club Mailing History</h3>
            <a href="#/mail" class="btn btn-primary btn-xs">Compose Club Mail</a>
          </div>
          <div class="card-body">${mailListHtml}</div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="page-header">
        <div style="display:flex;align-items:center;gap:14px">
          <button type="button" class="btn btn-secondary btn-sm" id="club-back-btn">All Clubs</button>
          ${renderAvatar(club.name, club.logoDataUrl)}
          <div>
            <h1 style="margin:0">${escapeHtml(club.name)}</h1>
            <div class="text-muted" style="font-size:0.8125rem">
              <span class="mono">${escapeHtml(club.code)}</span> · ${escapeHtml(club.category)} · ${renderBadge(club.status)}
            </div>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="club-edit-btn">Edit Club</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-body kv-grid">
          <div class="kv-item"><span class="kv-label">Faculty Coordinator</span><span class="kv-value">${escapeHtml(coordinator?.fullName || 'Not Assigned')}</span></div>
          <div class="kv-item"><span class="kv-label">President</span><span class="kv-value">${escapeHtml(presPerson?.fullName || 'Not Assigned')}</span></div>
          <div class="kv-item"><span class="kv-label">Secretary</span><span class="kv-value">${escapeHtml(secPerson?.fullName || 'Not Assigned')}</span></div>
          <div class="kv-item"><span class="kv-label">Club Email</span><span class="kv-value">${escapeHtml(club.email || '—')}</span></div>
          <div class="kv-item" style="grid-column:1/-1"><span class="kv-label">Description &amp; Eligibility</span><span class="kv-value">${escapeHtml(club.description || '—')} (${escapeHtml(club.eligibility || 'All')})</span></div>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        <button type="button" class="tab-btn ${clubTab === 'members' ? 'active' : ''}" data-ctab="members">Members &amp; Officers</button>
        <button type="button" class="tab-btn ${clubTab === 'events' ? 'active' : ''}" data-ctab="events">Events &amp; Meetings</button>
        <button type="button" class="tab-btn ${clubTab === 'announcements' ? 'active' : ''}" data-ctab="announcements">Announcements</button>
        <button type="button" class="tab-btn ${clubTab === 'mailing' ? 'active' : ''}" data-ctab="mailing">Mailing History</button>
      </div>

      <div class="card"><div class="card-body">${tabHtml}</div></div>
    `;

    container.querySelector('#club-back-btn').addEventListener('click', () => { selectedClubId = null; render(); });
    container.querySelector('#club-edit-btn').addEventListener('click', () => openClubModal(club));
    container.querySelectorAll('[data-ctab]').forEach((btn) => {
      btn.addEventListener('click', () => { clubTab = btn.dataset.ctab; render(); });
    });

    container.querySelector('#club-add-mem-btn')?.addEventListener('click', () => openAddMemberModal(club));
    container.querySelectorAll('[data-rm-mem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        erpService.removeClubMember(btn.dataset.rmMem);
        showToast('Member marked as left.', 'info');
        render();
      });
    });

    container.querySelector('#club-event-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      erpService.addClubSubItem(club.id, 'events', { title: fd.get('title'), date: fd.get('date'), venue: fd.get('venue') });
      showToast('Club event added.', 'success');
      render();
    });
    container.querySelector('#club-meet-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      erpService.addClubSubItem(club.id, 'meetings', { title: fd.get('title'), date: fd.get('date') });
      showToast('Club meeting logged.', 'success');
      render();
    });
    container.querySelector('#club-ann-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      erpService.addClubSubItem(club.id, 'announcements', { title: fd.get('title'), date: todayISO(), content: fd.get('content') });
      showToast('Announcement posted.', 'success');
      render();
    });

    refreshIcons(container);
  }

  function render() {
    const s = store.getState();
    if (selectedClubId) {
      const club = erpService.findById(s.clubs, selectedClubId);
      if (club) {
        showClubDetail(club);
        return;
      }
      selectedClubId = null;
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-meta">
          <h1>Clubs &amp; Societies</h1>
          <p>Create institutional clubs and societies, assign officer roles, and connect existing Students, Faculty, and Employees without duplicate profiles.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="club-new-btn">Create Club</button>
        </div>
      </div>

      <div class="card">
        <div class="card-body" id="club-table-mount"></div>
      </div>
    `;

    container.querySelector('#club-new-btn').addEventListener('click', () => openClubModal());

    renderDataTable(container.querySelector('#club-table-mount'), {
      columns: [
        { key: 'code', label: 'Club ID', sortable: true, render: (r) => `<span class="mono">${escapeHtml(r.code)}</span>` },
        {
          key: 'name',
          label: 'Club / Society',
          sortable: true,
          render: (r) => `<div style="display:flex;align-items:center;gap:10px">${renderAvatar(r.name, r.logoDataUrl)}<div><strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:0.75rem">${escapeHtml(r.category)}</div></div></div>`
        },
        {
          key: 'coordinator',
          label: 'Faculty Coordinator',
          render: (r) => escapeHtml(r.facultyCoordinatorId ? erpService.getName(s.faculty, r.facultyCoordinatorId) : 'Not Assigned')
        },
        {
          key: 'members',
          label: 'Members',
          render: (r) => {
            const count = s.clubMemberships.filter((m) => m.clubId === r.id && m.status === 'active').length;
            return `<span class="badge badge-teal">${count} / ${r.capacity}</span>`;
          }
        },
        { key: 'status', label: 'Status', render: (r) => renderBadge(r.status) },
        {
          key: 'actions',
          label: 'Actions',
          align: 'right',
          render: (r) => `
            <div class="table-actions">
              <button type="button" class="btn btn-primary btn-xs" data-action="open" data-id="${r.id}">Manage</button>
              <button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${r.id}">Edit</button>
              <button type="button" class="btn btn-ghost btn-xs" data-action="delete" data-id="${r.id}" aria-label="Delete ${escapeHtml(r.name)}"><i data-lucide="trash-2"></i></button>
            </div>`
        }
      ],
      rows: s.clubs,
      searchPlaceholder: 'Search club name, category...',
      emptyState: {
        icon: 'award',
        title: 'No Clubs or Societies Created',
        description: 'No clubs are predefined by default. Create your institution\'s clubs and add existing students, faculty, or employees as members.',
        actionsHtml: `<button type="button" class="btn btn-primary btn-sm" id="club-empty-new">Create First Club</button>`
      },
      async onRowAction(action, id) {
        const club = erpService.findById(s.clubs, id);
        if (!club) return;
        if (action === 'open') {
          selectedClubId = id;
          clubTab = 'members';
          render();
        } else if (action === 'edit') {
          openClubModal(club);
        } else if (action === 'delete') {
          const ok = await confirmDialog({
            title: 'Delete Club',
            message: `Delete "${club.name}" and its membership links?`,
            confirmLabel: 'Delete'
          });
          if (!ok) return;
          erpService.deleteClub(id);
          showToast('Club deleted.', 'success');
          render();
        }
      }
    });

    container.querySelector('#club-empty-new')?.addEventListener('click', () => openClubModal());
    refreshIcons(container);
  }

  render();
}
