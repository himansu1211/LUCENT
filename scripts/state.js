import { createInitialState } from './data/initial-state.js';

let appState = createInitialState();
const listeners = new Set();

export const store = {
  getState() {
    return appState;
  },

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  notify() {
    for (const fn of listeners) {
      try {
        fn(appState);
      } catch (err) {
        console.error('State listener failed:', err);
      }
    }
  },

  replaceState(nextState) {
    appState = nextState;
    this.notify();
  },

  reset() {
    appState = createInitialState();
    this.notify();
  },

  logActivity(module, action, summary, details = {}) {
    appState.activityLog.unshift({
      id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      user: details.user || appState.auth?.currentUserName || 'Administrator',
      module,
      action,
      summary,
      previousValue: details.previousValue ?? '',
      newValue: details.newValue ?? ''
    });
    if (appState.activityLog.length > 100) {
      appState.activityLog.length = 100;
    }
  }
};
