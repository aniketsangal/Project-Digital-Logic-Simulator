(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function initHeader(app) {
    const presetSelect = document.getElementById('preset-select');
    const titleInput = document.getElementById('circuit-name-input');
    const btnNew = document.getElementById('btn-new');
    const btnUndo = document.getElementById('btn-undo');
    const btnRedo = document.getElementById('btn-redo');
    const btnZoomOut = document.getElementById('btn-zoom-out');
    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomFit = document.getElementById('btn-zoom-fit');
    const btnClockToggle = document.getElementById('btn-clock-toggle');
    const btnClockStep = document.getElementById('btn-clock-step');
    const btnTheme = document.getElementById('btn-theme');
    const btnWireStyle = document.getElementById('btn-wire-style');
    const btnSaveLoad = document.getElementById('btn-save-load');
    const btnHelp = document.getElementById('btn-help');

    // Populate preset selector grouped by category
    const presets = LogicLab.presets.getAll();
    const groups = new Map();
    for (const p of presets) {
      if (!groups.has(p.group)) groups.set(p.group, []);
      groups.get(p.group).push(p);
    }

    presetSelect.innerHTML = '<option value="">Load Preset…</option>';
    for (const [groupName, items] of groups.entries()) {
      const og = document.createElement('optgroup');
      og.label = groupName;
      for (const item of items) {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.name;
        og.appendChild(opt);
      }
      presetSelect.appendChild(og);
    }

    presetSelect.addEventListener('change', () => {
      if (!presetSelect.value) return;
      app.loadPreset(presetSelect.value);
      presetSelect.value = '';
    });

    titleInput.addEventListener('change', () => {
      app.renameCircuit(titleInput.value);
    });

    btnNew.addEventListener('click', () => app.newCircuit());
    btnUndo.addEventListener('click', () => app.undo());
    btnRedo.addEventListener('click', () => app.redo());
    btnZoomOut.addEventListener('click', () => app.zoomStep(-1));
    btnZoomIn.addEventListener('click', () => app.zoomStep(1));
    btnZoomFit.addEventListener('click', () => app.fitToView());
    btnClockToggle.addEventListener('click', () => app.toggleClockRun());
    btnClockStep.addEventListener('click', () => app.stepClock());
    btnTheme.addEventListener('click', () => app.toggleTheme());
    btnWireStyle.addEventListener('click', () => app.toggleWireStyle());
    btnSaveLoad.addEventListener('click', () => app.openStorageModal());
    btnHelp.addEventListener('click', () => app.openShortcutsModal());

    function sync(state) {
      if (document.activeElement !== titleInput) {
        titleInput.value = state.circuit.name || 'Untitled Circuit';
      }
      btnUndo.disabled = !state.canUndo;
      btnRedo.disabled = !state.canRedo;
      btnClockToggle.classList.toggle('is-active', state.clockRunning);
      btnClockToggle.textContent = state.clockRunning ? '⏸ Pause' : '▶ Clock';
      btnWireStyle.textContent = state.wireStyle === 'orthogonal' ? '↳ Ortho' : '〜 Curve';
      btnTheme.textContent = state.theme === 'light' ? '🌙 Dark' : '☀ Light';
      const zoomPct = document.getElementById('zoom-readout');
      if (zoomPct) zoomPct.textContent = `${Math.round(state.zoom * 100)}%`;
    }

    return { sync };
  }

  LogicLab.ui.header = {
    initHeader
  };
})(typeof window !== 'undefined' ? window : globalThis);
