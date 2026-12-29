(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function initPalette(rootEl, handlers) {
    const h = LogicLab.utils.dom.h;
    rootEl.innerHTML = '';

    for (const cat of LogicLab.constants.PALETTE_CATEGORIES) {
      const grid = h('div', { className: 'palette-grid' });

      for (const type of cat.types) {
        const meta = LogicLab.constants.GATE_TYPES[type];
        const card = h('button', {
          type: 'button',
          className: 'palette-card',
          draggable: true,
          title: `${meta.label}: ${meta.description} (Click or drag onto canvas)`,
          dataset: { gateType: type }
        }, [
          LogicLab.svg.symbols.createPaletteIcon(type),
          h('span', { className: 'palette-card-label' }, meta.label)
        ]);

        card.addEventListener('click', () => {
          handlers.onAddComponent(type);
        });

        card.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('application/x-logiclab-type', type);
          e.dataTransfer.setData('text/plain', type);
          e.dataTransfer.effectAllowed = 'copy';
        });

        grid.appendChild(card);
      }

      rootEl.appendChild(
        h('section', { className: 'palette-section' }, [
          h('h2', { className: 'palette-title' }, cat.title),
          grid
        ])
      );
    }

    rootEl.appendChild(
      h('div', { className: 'palette-tip' }, [
        h('strong', {}, 'Quick Controls'),
        h('br'),
        '• Click or drag a gate onto the board',
        h('br'),
        '• Click a switch to toggle ',
        h('code', {}, '0 / 1'),
        h('br'),
        '• Drag from an output pin (right) to an input pin (left) to wire',
        h('br'),
        '• Press ',
        h('kbd', {}, 'Del'),
        ' to remove selected items'
      ])
    );
  }

  LogicLab.ui.palette = {
    initPalette
  };
})(typeof window !== 'undefined' ? window : globalThis);
