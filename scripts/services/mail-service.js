import { store } from '../state.js';
import { uid } from '../utils/dom.js';
import { isValidEmail } from '../utils/validators.js';
import { erpService } from './erp-service.js';

export const mailService = {
  resolveRecipients(criteria) {
    const s = store.getState();
    const {
      categories = [],
      studentFilters = {},
      facultyFilters = {},
      staffFilters = {},
      clubOptions = {},
      excludedKeys = []
    } = criteria;

    const list = [];

    if (categories.includes('students')) {
      for (const stu of s.students) {
        if (studentFilters.activeOnly !== false && stu.status !== 'active') continue;
        if (studentFilters.departmentId && stu.departmentId !== studentFilters.departmentId) continue;
        if (studentFilters.courseId && stu.courseId !== studentFilters.courseId) continue;
        if (studentFilters.classId && stu.classId !== studentFilters.classId) continue;
        if (studentFilters.sectionId && stu.sectionId !== studentFilters.sectionId) continue;

        list.push({
          key: `student:${stu.id}`,
          personType: 'student',
          personId: stu.id,
          name: stu.fullName,
          email: (stu.email || '').trim(),
          category: 'Student',
          detail: stu.studentCode
        });
      }
    }

    if (categories.includes('faculty')) {
      for (const fac of s.faculty) {
        if (facultyFilters.activeOnly !== false && fac.status !== 'active') continue;
        if (facultyFilters.departmentId && fac.departmentId !== facultyFilters.departmentId) continue;

        list.push({
          key: `faculty:${fac.id}`,
          personType: 'faculty',
          personId: fac.id,
          name: fac.fullName,
          email: (fac.email || '').trim(),
          category: 'Faculty',
          detail: fac.employeeCode
        });
      }
    }

    if (categories.includes('staff')) {
      for (const st of s.staff) {
        if (staffFilters.activeOnly !== false && st.status !== 'active') continue;
        if (staffFilters.departmentId && st.departmentId !== staffFilters.departmentId) continue;

        list.push({
          key: `staff:${st.id}`,
          personType: 'staff',
          personId: st.id,
          name: st.fullName,
          email: (st.email || '').trim(),
          category: 'Employee',
          detail: st.category || st.employeeCode
        });
      }
    }

    if (categories.includes('clubs')) {
      const mode = clubOptions.mode || 'all_members';
      const selectedClubIds = clubOptions.clubIds || [];
      const selectedMemberKeys = clubOptions.selectedMemberKeys || [];

      const activeClubs = s.clubs.filter((c) => c.status === 'active');
      const targetClubs =
        mode === 'selected_clubs' || mode === 'selected_members'
          ? activeClubs.filter((c) => selectedClubIds.includes(c.id))
          : activeClubs;

      for (const club of targetClubs) {
        if (mode === 'coordinators') {
          if (club.facultyCoordinatorId) {
            const p = erpService.getPerson('faculty', club.facultyCoordinatorId);
            if (p) {
              list.push({
                key: `faculty:${p.id}`,
                personType: 'faculty',
                personId: p.id,
                name: p.fullName,
                email: (p.email || '').trim(),
                category: `Club Coordinator (${club.name})`,
                detail: p.employeeCode
              });
            }
          }
          continue;
        }

        if (mode === 'presidents') {
          const presidents = s.clubMemberships.filter(
            (m) => m.clubId === club.id && m.status === 'active' && m.role === 'President'
          );
          for (const m of presidents) {
            const p = erpService.getPerson(m.personType, m.personId);
            if (p) {
              list.push({
                key: `${m.personType}:${m.personId}`,
                personType: m.personType,
                personId: m.personId,
                name: p.fullName,
                email: (p.email || '').trim(),
                category: `Club President (${club.name})`,
                detail: p.code
              });
            }
          }
          continue;
        }

        const members = s.clubMemberships.filter((m) => m.clubId === club.id && m.status === 'active');
        for (const m of members) {
          const key = `${m.personType}:${m.personId}`;
          if (mode === 'selected_members' && selectedMemberKeys.length > 0 && !selectedMemberKeys.includes(key)) {
            continue;
          }
          const p = erpService.getPerson(m.personType, m.personId);
          if (p) {
            list.push({
              key,
              personType: m.personType,
              personId: m.personId,
              name: p.fullName,
              email: (p.email || '').trim(),
              category: `Club Member (${club.name})`,
              detail: m.role
            });
          }
        }
      }
    }

    // skip duplicates, missing or bad addresses, and manual exclusions
    const seenEmails = new Set();
    const seenKeys = new Set();
    const validRecipients = [];
    const missingEmails = [];
    const invalidEmails = [];
    let duplicateCount = 0;

    for (const item of list) {
      if (excludedKeys.includes(item.key)) continue;

      if (!item.email) {
        if (!seenKeys.has(item.key)) {
          seenKeys.add(item.key);
          missingEmails.push(item);
        }
        continue;
      }

      if (!isValidEmail(item.email)) {
        if (!seenKeys.has(item.key)) {
          seenKeys.add(item.key);
          invalidEmails.push(item);
        }
        continue;
      }

      const normEmail = item.email.toLowerCase();
      if (seenEmails.has(normEmail)) {
        duplicateCount += 1;
        continue;
      }

      seenEmails.add(normEmail);
      seenKeys.add(item.key);
      validRecipients.push(item);
    }

    return {
      validRecipients,
      missingEmails,
      invalidEmails,
      duplicateCount,
      totalMatchedBeforeExclusion: list.length
    };
  },

  saveDraft(draft) {
    const s = store.getState();
    const entry = {
      id: draft.id || uid('drf'),
      savedAt: new Date().toISOString(),
      ...draft
    };
    const idx = s.mailDrafts.findIndex((d) => d.id === entry.id);
    if (idx !== -1) s.mailDrafts[idx] = entry;
    else s.mailDrafts.unshift(entry);
    store.logActivity('Communications', 'Draft Saved', `Saved draft: ${entry.subject || '(No Subject)'}`);
    store.notify();
    return entry;
  },

  simulateSend({
    recipientCategories,
    recipients,
    cc = '',
    bcc = 'Privacy-protected bulk dispatch (BCC)',
    subject,
    body,
    attachments = [],
    scheduledFor = '',
    clubId = ''
  }) {
    const s = store.getState();
    const isScheduled = Boolean(scheduledFor);
    const entry = {
      id: uid('mail'),
      sentAt: new Date().toISOString(),
      scheduledFor,
      status: isScheduled ? 'scheduled' : 'simulated_sent',
      recipientCategories,
      recipientCount: recipients.length,
      recipientsSnapshot: recipients.map((r) => ({ name: r.name, email: r.email, category: r.category })),
      cc,
      bcc,
      subject,
      body,
      attachments,
      clubId
    };
    s.mailHistory.unshift(entry);
    store.logActivity(
      'Communications',
      isScheduled ? 'Scheduled (Simulation)' : 'Simulated Send',
      `${entry.status === 'scheduled' ? 'Scheduled' : 'Simulated dispatch of'} "${subject}" to ${recipients.length} recipient(s)`
    );
    store.notify();
    return entry;
  }
};
