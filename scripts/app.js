import { store } from './state.js';
import { startRouter } from './router.js';
import { erpService } from './services/erp-service.js';
import { escapeHtml, refreshIcons } from './utils/dom.js';
import { showToast } from './components/toast.js';
import { confirmDialog } from './components/modal.js';

import { renderDashboard } from './modules/dashboard.js';
import { renderAcademicConfig } from './modules/academic-config.js';
import { renderAcademicYears } from './modules/academic-years.js';
import { renderAcademicCalendar } from './modules/academic-calendar.js';
import { renderAdmissions } from './modules/admissions.js';
import { renderStudents } from './modules/students.js';
import { renderAttendance } from './modules/attendance.js';
import { renderExaminations } from './modules/examinations.js';
import { renderFaculty } from './modules/faculty.js';
import { renderStaff } from './modules/staff.js';
import { renderPayroll } from './modules/payroll.js';
import { renderClubs } from './modules/clubs.js';
import { renderMail } from './modules/mail.js';
import { renderReports } from './modules/reports.js';
import { renderSettings } from './modules/settings.js';

const routes = {
  dashboard: { group: 'Overview', title: 'Dashboard', render: renderDashboard },
  'academic-configuration': { group: 'Academics & Students', title: 'Academic Configuration', render: renderAcademicConfig },
  'academic-years': { group: 'Academics & Students', title: 'Academic Years', render: renderAcademicYears },
  'academic-calendar': { group: 'Academics & Students', title: 'Academic Calendar & Holidays', render: renderAcademicCalendar },
  admissions: { group: 'Academics & Students', title: 'Admissions', render: renderAdmissions },
  students: { group: 'Academics & Students', title: 'Students', render: renderStudents },
  attendance: { group: 'Academics & Students', title: 'Attendance', render: renderAttendance },
  examinations: { group: 'Academics & Students', title: 'Examinations & Marksheets', render: renderExaminations },
  faculty: { group: 'People & Operations', title: 'Faculty', render: renderFaculty },
  employees: { group: 'People & Operations', title: 'Staff', render: renderStaff },
  staff: { group: 'People & Operations', title: 'Staff', render: renderStaff },
  payroll: { group: 'People & Operations', title: 'Payroll & Salary', render: renderPayroll },
  clubs: { group: 'People & Operations', title: 'Clubs & Societies', render: renderClubs },
  mail: { group: 'Communication & System', title: 'Mail & Communications', render: renderMail },
  reports: { group: 'Communication & System', title: 'Reports & Analytics', render: renderReports },
  settings: { group: 'Communication & System', title: 'Institution Settings', render: renderSettings }
};

let currentRouteKey = 'dashboard';

function updateTopbar(state, routeKey = currentRouteKey) {
  currentRouteKey = routeKey || currentRouteKey;
  const nameEl = document.getElementById('topbar-institution-name');
  const sessionEl = document.getElementById('topbar-active-session');
  const crumbEl = document.getElementById('topbar-breadcrumb');
  const demoBtn = document.getElementById('topbar-demo-btn');

  if (nameEl) {
    nameEl.textContent = state.institution.name || 'LUCENT Workspace';
  }

  if (crumbEl) {
    const route = routes[currentRouteKey];
    crumbEl.textContent = route ? `${route.group} / ${route.title}` : 'Not Found';
  }

  if (sessionEl) {
    const activeYear = erpService.getActiveAcademicYear();
    sessionEl.classList.toggle('is-empty', !activeYear);
    sessionEl.textContent = activeYear ? `Session: ${activeYear.name}` : 'No Active Academic Year';
  }

  if (demoBtn) {
    const loaded = erpService.isDemoDataLoaded();
    demoBtn.disabled = loaded;
    demoBtn.textContent = loaded ? 'Sample Data Loaded' : 'Load Sample Data';
    demoBtn.title = loaded
      ? 'Fictional demonstration records are already loaded.'
      : 'Populate the application with fictional demonstration records.';
  }
}

function setupMenu() {
  const app = document.getElementById('app-shell');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const openBtn = document.getElementById('mobile-menu-btn');
  const closeBtn = document.getElementById('sidebar-close-btn');
  const isMobile = () => window.innerWidth <= 960;

  // sync mobile drawer state
  function setOpen(open) {
    if (!sidebar || !backdrop) return;
    sidebar.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    backdrop.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('sidebar-open', open);
    openBtn?.setAttribute('aria-expanded', String(open));
    openBtn?.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    if (open) closeBtn?.focus();
    else if (isMobile()) openBtn?.focus();
  }

  // open or collapse sidebar by screen size
  function toggleSidebar(open) {
    if (isMobile()) {
      setOpen(open);
      return;
    }
    if (!app) return;
    app.classList.toggle('sidebar-collapsed', !open);
    openBtn?.setAttribute('aria-expanded', String(open));
    openBtn?.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  }

  if (!isMobile() && openBtn) {
    const isOpen = !app?.classList.contains('sidebar-collapsed');
    openBtn.setAttribute('aria-expanded', String(isOpen));
    openBtn.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  }

  openBtn?.addEventListener('click', () => {
    if (isMobile()) {
      setOpen(!sidebar?.classList.contains('is-open'));
    } else {
      toggleSidebar(Boolean(app?.classList.contains('sidebar-collapsed')));
    }
  });

  closeBtn?.addEventListener('click', () => toggleSidebar(false));
  backdrop?.addEventListener('click', () => setOpen(false));
  sidebar?.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      if (isMobile()) setOpen(false);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar?.classList.contains('is-open')) setOpen(false);
  });

  window.addEventListener('resize', () => {
    if (!isMobile()) {
      setOpen(false);
      const isOpen = !app?.classList.contains('sidebar-collapsed');
      openBtn?.setAttribute('aria-expanded', String(isOpen));
      openBtn?.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    } else {
      const isOpen = Boolean(sidebar?.classList.contains('is-open'));
      openBtn?.setAttribute('aria-expanded', String(isOpen));
      openBtn?.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    }
  });

  // close drawer on mobile route change
  return () => {
    if (isMobile()) setOpen(false);
  };
}

function setupSearch(router) {
  const input = document.getElementById('global-quick-search');
  const box = document.getElementById('quick-search-results');
  if (!input || !box) return;

  const modules = Object.entries(routes).filter(([key]) => key !== 'employees').map(([key, item]) => ({
    type: 'Module',
    title: item.title,
    sub: 'Go to page',
    route: key
  }));

  function showResults() {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }

    const s = store.getState();
    const hits = [];

    for (const m of modules) {
      if (m.title.toLowerCase().includes(q)) hits.push(m);
    }
    for (const st of s.students) {
      if (st.fullName.toLowerCase().includes(q) || st.studentCode.toLowerCase().includes(q)) {
        hits.push({ type: 'Student', title: st.fullName, sub: st.studentCode, route: 'students' });
      }
    }
    for (const f of s.faculty) {
      if (f.fullName.toLowerCase().includes(q) || f.employeeCode.toLowerCase().includes(q)) {
        hits.push({ type: 'Faculty', title: f.fullName, sub: f.employeeCode, route: 'faculty' });
      }
    }
    for (const sf of s.staff) {
      if (sf.fullName.toLowerCase().includes(q) || sf.employeeCode.toLowerCase().includes(q)) {
        hits.push({ type: 'Staff', title: sf.fullName, sub: sf.employeeCode, route: 'staff' });
      }
    }
    for (const c of s.clubs) {
      if (c.name.toLowerCase().includes(q)) {
        hits.push({ type: 'Club', title: c.name, sub: c.category, route: 'clubs' });
      }
    }

    const top = hits.slice(0, 8);
    if (top.length === 0) {
      box.innerHTML = `<div class="quick-search-item"><span class="quick-search-sub">No matching records</span></div>`;
    } else {
      let html = '';
      for (const item of top) {
        html += `
          <button type="button" class="quick-search-item" data-qs-route="${escapeHtml(item.route)}">
            <div>
              <div class="quick-search-title">${escapeHtml(item.title)}</div>
              <div class="quick-search-sub">${escapeHtml(item.sub)}</div>
            </div>
            <span class="badge badge-neutral">${escapeHtml(item.type)}</span>
          </button>`;
      }
      box.innerHTML = html;
    }
    box.hidden = false;
  }

  input.addEventListener('input', showResults);
  box.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-qs-route]');
    if (!btn) return;
    router.navigate(btn.dataset.qsRoute);
    input.value = '';
    box.hidden = true;
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.topbar-search-wrap')) {
      box.hidden = true;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const main = document.getElementById('main-content');
  const closeMenu = setupMenu();
  const router = startRouter(routes, main, (routeKey) => {
    closeMenu();
    updateTopbar(store.getState(), routeKey);
  });

  store.subscribe(updateTopbar);

  let isLoadingDemo = false;

  async function loadDemo() {
    if (isLoadingDemo) return;
    if (erpService.isDemoDataLoaded()) {
      showToast('Fictional demonstration records are already loaded.', 'info');
      return;
    }
    const s = store.getState();
    const hasData =
      s.students.length > 0 ||
      s.academicYears.length > 0 ||
      s.academicConfig.departments.length > 0 ||
      s.clubs.length > 0;

    isLoadingDemo = true;
    try {
      if (hasData) {
        const ok = await confirmDialog({
          title: 'Load Sample Data',
          message: 'Populate the application with fictional demonstration records? This replaces current in-memory workspace records.',
          confirmLabel: 'Load Sample Data',
          variant: 'primary'
        });
        if (!ok) return;
      }

      erpService.loadDemoData();
      router.refresh();
      updateTopbar(store.getState());
      showToast('Fictional demonstration records loaded.', 'success');
    } finally {
      isLoadingDemo = false;
    }
  }

  function setupThemeToggle() {
    const btn = document.getElementById('topbar-theme-btn');
    if (!btn) return;
    let saved = 'light';
    try {
      saved = localStorage.getItem('lucent_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      saved = 'light';
    }
    function applyTheme(mode) {
      document.documentElement.dataset.theme = mode;
      btn.innerHTML = `<i data-lucide="${mode === 'dark' ? 'sun' : 'moon'}"></i>`;
      btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
      refreshIcons(btn);
      try {
        localStorage.setItem('lucent_theme', mode);
      } catch {
        // ignore storage errors in restricted browsing modes
      }
    }
    applyTheme(saved);
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  function setupMenus() {
    const notifBtn = document.getElementById('topbar-notif-btn');
    const notifMenu = document.getElementById('topbar-notif-menu');
    const notifCount = document.getElementById('topbar-notif-count');
    const settingsBtn = document.getElementById('topbar-settings-btn');

    function closePopovers() {
      if (notifMenu) notifMenu.hidden = true;
      notifBtn?.setAttribute('aria-expanded', 'false');
    }

    function renderAlerts() {
      if (!notifMenu || !notifCount) return;
      const s = store.getState();
      const items = [];
      const pendingAdm = s.admissions.filter((a) => a.status === 'pending' || a.status === 'under_review').length;
      const pendingPay = s.payrollRecords.filter((p) => p.status !== 'paid').length;
      const submittedExams = s.examinations.filter((e) => e.marksStatus === 'Submitted').length;

      if (pendingAdm > 0) items.push({ title: `${pendingAdm} admission(s) awaiting review`, sub: 'Open Admissions', route: 'admissions' });
      if (submittedExams > 0) items.push({ title: `${submittedExams} exam(s) awaiting marks lock`, sub: 'Open Examinations', route: 'examinations' });
      if (pendingPay > 0) items.push({ title: `${pendingPay} payroll record(s) unpaid`, sub: 'Open Payroll & Salary', route: 'payroll' });

      notifCount.textContent = String(items.length);
      notifCount.hidden = items.length === 0;

      if (items.length === 0) {
        notifMenu.innerHTML = `<div class="topbar-popover-header">Notifications</div><div class="topbar-popover-item"><span class="text-muted">No pending alerts right now.</span></div>`;
        return;
      }

      notifMenu.innerHTML =
        `<div class="topbar-popover-header">Notifications (${items.length})</div>` +
        items
          .map(
            (it) => `<button type="button" class="topbar-popover-item" data-notif-route="${it.route}"><strong>${escapeHtml(it.title)}</strong><span class="text-muted">${escapeHtml(it.sub)}</span></button>`
          )
          .join('');
    }

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = notifMenu.hidden;
      closePopovers();
      if (willOpen) {
        renderAlerts();
        notifMenu.hidden = false;
        notifBtn.setAttribute('aria-expanded', 'true');
      }
    });

    notifMenu?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-notif-route]');
      if (!btn) return;
      closePopovers();
      router.navigate(btn.dataset.notifRoute);
    });

    settingsBtn?.addEventListener('click', () => {
      closePopovers();
      router.navigate('settings');
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.topbar-popover-wrap')) closePopovers();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePopovers();
    });

    store.subscribe(renderAlerts);
    renderAlerts();
  }

  document.getElementById('topbar-demo-btn')?.addEventListener('click', loadDemo);

  setupSearch(router);
  setupThemeToggle();
  setupMenus();
  updateTopbar(store.getState());
  refreshIcons(document);
});
