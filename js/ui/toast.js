(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  let container = null;

  function ensureContainer() {
    if (!container) {
      container = document.getElementById('toast-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
      }
    }
    return container;
  }

  function show(message, kind, durationMs) {
    const wrap = ensureContainer();
    const el = document.createElement('div');
    el.className = `toast toast-${kind || 'info'}`;
    el.setAttribute('role', 'status');
    el.textContent = message;
    wrap.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, durationMs || 2600);
  }

  LogicLab.ui.toast = {
    show,
    info: (m) => show(m, 'info'),
    success: (m) => show(m, 'success'),
    error: (m) => show(m, 'error', 3600)
  };
})(typeof window !== 'undefined' ? window : globalThis);
