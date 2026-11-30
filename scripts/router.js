import { refreshIcons } from './utils/dom.js';

export function startRouter(routes, container, onRouteChange) {
  let cleanup = null;

  function getRouteKey() {
    const hash = window.location.hash || '#/dashboard';
    const path = hash.replace(/^#\/?/, '').split('?')[0].trim();
    return path || 'dashboard';
  }

  function renderCurrent() {
    const key = getRouteKey();
    const route = routes[key];

    // clear old chart instances before loading the next page
    if (typeof cleanup === 'function') {
      cleanup();
      cleanup = null;
    }

    container.innerHTML = '';

    if (!route) {
      container.innerHTML = `
        <div class="card">
          <div class="card-body">
            <h1 style="margin-top:0">Page not found</h1>
            <p class="text-secondary">Nothing is registered at <code>#/${key.replace(/</g, '&lt;')}</code>.</p>
            <a href="#/dashboard" class="btn btn-primary btn-sm">Back to Dashboard</a>
          </div>
        </div>
      `;
      document.title = 'Page Not Found — LUCENT';
      document.querySelectorAll('.nav-link').forEach((link) => {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      });
      refreshIcons(container);
      container.focus({ preventScroll: true });
      if (onRouteChange) onRouteChange('not-found');
      return;
    }

    const maybeCleanup = route.render(container);
    if (typeof maybeCleanup === 'function') {
      cleanup = maybeCleanup;
    }

    document.title = `${route.title} — LUCENT`;
    document.querySelectorAll('.nav-link').forEach((link) => {
      const isActive = link.dataset.route === key;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    refreshIcons(container);
    container.focus({ preventScroll: true });
    if (onRouteChange) onRouteChange(key);
  }

  window.addEventListener('hashchange', renderCurrent);
  renderCurrent();

  return {
    navigate(key) {
      window.location.hash = `#/${key}`;
    },
    refresh: renderCurrent
  };
}
