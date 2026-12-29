(function (root) {
  'use strict';

  function boot() {
    if (root.logicLabApp) return;
    root.logicLabApp = new root.LogicLab.LogicLabApp();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
