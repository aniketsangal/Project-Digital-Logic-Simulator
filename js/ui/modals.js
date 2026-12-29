(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function showModal(title, bodyBuilder, footerButtons) {
    const h = LogicLab.utils.dom.h;
    closeModal();

    const backdrop = h('div', {
      id: 'active-modal',
      className: 'modal-backdrop',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': title
    });

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    const bodyEl = h('div', { className: 'modal-body' });
    bodyBuilder(bodyEl);

    const dialog = h('div', { className: 'modal-dialog' }, [
      h('div', { className: 'modal-header' }, [
        h('h2', { className: 'modal-title' }, title),
        h('button', {
          type: 'button',
          className: 'btn btn-ghost btn-icon',
          'aria-label': 'Close dialog',
          onClick: closeModal
        }, '✕')
      ]),
      bodyEl,
      h('div', { className: 'modal-footer' }, footerButtons || [
        h('button', { type: 'button', className: 'btn', onClick: closeModal }, 'Close')
      ])
    ]);

    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);
  }

  function closeModal() {
    const existing = document.getElementById('active-modal');
    if (existing) existing.remove();
  }

  function openStorageModal(app) {
    const h = LogicLab.utils.dom.h;
    const manager = LogicLab.storage.manager;
    const serializers = LogicLab.storage.serializers;

    showModal('Save, Load & Export Circuits', (body) => {
      const nameInput = h('input', {
        type: 'text',
        className: 'input',
        style: 'flex:1;',
        value: app.circuit.name || 'Untitled Circuit',
        placeholder: 'Circuit name'
      });

      const slotsWrap = h('div', { className: 'slot-list' });

      function refreshSlots() {
        slotsWrap.innerHTML = '';
        const slots = manager.listSlots();
        if (!slots.length) {
          slotsWrap.appendChild(h('div', { className: 'empty-state' }, 'No circuits saved in this browser yet.'));
          return;
        }
        for (const slot of slots) {
          slotsWrap.appendChild(h('div', { className: 'slot-card' }, [
            h('div', { className: 'slot-meta' }, [
              h('div', { className: 'slot-name' }, slot.name),
              h('div', { className: 'slot-sub' }, `${slot.nodeCount} components · ${slot.wireCount} wires · ${LogicLab.utils.dom.formatTimestamp(slot.savedAt)}`)
            ]),
            h('div', { className: 'slot-actions' }, [
              h('button', {
                type: 'button',
                className: 'btn btn-sm btn-primary',
                onClick: () => {
                  try {
                    const loaded = manager.loadSlot(slot.id);
                    app.loadCircuit(loaded, `Loaded "${slot.name}"`);
                    closeModal();
                  } catch (err) {
                    LogicLab.ui.toast.error(err.message);
                  }
                }
              }, 'Load'),
              h('button', {
                type: 'button',
                className: 'btn btn-sm btn-danger',
                onClick: () => {
                  manager.deleteSlot(slot.id);
                  refreshSlots();
                  LogicLab.ui.toast.info(`Deleted "${slot.name}".`);
                }
              }, 'Delete')
            ])
          ]));
        }
      }

      const fileInput = h('input', {
        type: 'file',
        accept: '.json,application/json',
        className: 'hidden'
      });
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const loaded = serializers.deserializeCircuit(String(reader.result));
            app.loadCircuit(loaded, `Imported "${loaded.name}"`);
            closeModal();
          } catch (err) {
            LogicLab.ui.toast.error(err.message);
          }
        };
        reader.readAsText(file);
      });

      body.appendChild(h('div', { className: 'panel-section' }, [
        h('h3', { className: 'panel-section-title' }, 'Save to Browser Storage'),
        h('div', { className: 'field-inline' }, [
          nameInput,
          h('button', {
            type: 'button',
            className: 'btn btn-success',
            onClick: () => {
              const name = nameInput.value.trim() || 'Untitled Circuit';
              app.renameCircuit(name);
              manager.saveSlot(name, app.circuit);
              refreshSlots();
              LogicLab.ui.toast.success(`Saved "${name}" locally.`);
            }
          }, 'Save')
        ]),
        slotsWrap
      ]));

      body.appendChild(h('div', { className: 'panel-section', style: 'margin-bottom:0;' }, [
        h('h3', { className: 'panel-section-title' }, 'File & Share'),
        h('div', { className: 'field-inline', style: 'flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            className: 'btn btn-sm',
            onClick: () => {
              const json = serializers.serializeCircuit(app.circuit);
              const file = `${(app.circuit.name || 'circuit').replace(/\s+/g, '_')}.logiclab.json`;
              LogicLab.utils.dom.downloadFile(file, json, 'application/json');
              LogicLab.ui.toast.success('Circuit exported as JSON.');
            }
          }, 'Export JSON'),
          h('button', {
            type: 'button',
            className: 'btn btn-sm',
            onClick: () => fileInput.click()
          }, 'Import JSON'),
          h('button', {
            type: 'button',
            className: 'btn btn-sm',
            onClick: () => {
              const svgText = serializers.exportSvgSnapshot(app.svg, app.circuit);
              const file = `${(app.circuit.name || 'circuit').replace(/\s+/g, '_')}.svg`;
              LogicLab.utils.dom.downloadFile(file, svgText, 'image/svg+xml');
              LogicLab.ui.toast.success('Diagram exported as SVG.');
            }
          }, 'Export SVG'),
          h('button', {
            type: 'button',
            className: 'btn btn-sm btn-primary',
            onClick: async () => {
              const encoded = serializers.encodeCircuitToHash(app.circuit);
              const shareUrl = `${window.location.origin}${window.location.pathname}#circuit=${encoded}`;
              window.location.hash = `circuit=${encoded}`;
              await LogicLab.utils.dom.copyText(shareUrl);
              LogicLab.ui.toast.success('Shareable circuit link copied!');
            }
          }, 'Copy Share Link'),
          fileInput
        ])
      ]));

      refreshSlots();
    });
  }

  function openShortcutsModal() {
    const h = LogicLab.utils.dom.h;
    const rows = [
      ['Toggle selected / clicked switch', 'Click switch'],
      ['Connect wire', 'Drag or click out → in pin'],
      ['Pan canvas', 'Space + Drag / Middle Drag'],
      ['Zoom canvas', 'Mouse Wheel'],
      ['Multi-select', 'Shift + Click or Drag box'],
      ['Delete selected items / wire', 'Delete / Backspace'],
      ['Duplicate selection', 'Ctrl + D'],
      ['Undo / Redo', 'Ctrl + Z / Ctrl + Y'],
      ['Save modal', 'Ctrl + S'],
      ['Select all components', 'Ctrl + A'],
      ['Rename component', 'Double-click node'],
      ['Fit circuit to view', 'F']
    ];

    showModal('Keyboard & Mouse Shortcuts', (body) => {
      const grid = h('div', { className: 'shortcut-grid' });
      for (const [label, keys] of rows) {
        grid.appendChild(h('span', {}, label));
        grid.appendChild(h('kbd', {}, keys));
      }
      body.appendChild(grid);
    });
  }

  LogicLab.ui.modals = {
    showModal,
    closeModal,
    openStorageModal,
    openShortcutsModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
