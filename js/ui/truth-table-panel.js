(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function renderTruthTablePanel(container, app) {
    const h = LogicLab.utils.dom.h;
    const tt = LogicLab.core.truthTable;
    container.innerHTML = '';

    const table = tt.generateTruthTable(app.circuit);
    if (!table.ok) {
      container.appendChild(h('div', { className: 'empty-state' }, table.reason));
      return;
    }

    const toolbar = h('div', { className: 'tt-toolbar' }, [
      h('span', { className: 'badge badge-accent' }, `${table.rows.length} rows`),
      h('button', {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => {
          const csv = tt.toCSV(table);
          LogicLab.utils.dom.downloadFile(`${(app.circuit.name || 'circuit').replace(/\s+/g, '_')}_truth_table.csv`, csv, 'text/csv');
          LogicLab.ui.toast.success('Truth table exported as CSV.');
        }
      }, 'Export CSV'),
      h('button', {
        type: 'button',
        className: 'btn btn-sm',
        onClick: async () => {
          await LogicLab.utils.dom.copyText(tt.toMarkdown(table));
          LogicLab.ui.toast.success('Markdown table copied to clipboard.');
        }
      }, 'Copy MD')
    ]);

    container.appendChild(toolbar);

    if (table.hasCycle) {
      container.appendChild(
        h('div', { className: 'badge badge-warn', style: 'margin-bottom:8px;width:100%;justify-content:center;' },
          'Feedback loop detected — values depend on prior state.')
      );
    }

    const thead = h('thead', {}, h('tr', {}, [
      h('th', {}, '#'),
      ...table.inputs.map((inp) => h('th', {}, inp.label || 'IN')),
      ...table.outputs.map((out, idx) => h('th', { className: idx === 0 ? 'col-out' : '' }, out.label || 'OUT'))
    ]));

    const tbody = h('tbody', {}, table.rows.map((row) => {
      const tr = h('tr', {
        className: row.index === table.activeRowIndex ? 'is-active-row' : '',
        title: 'Click to apply these inputs to the circuit',
        onClick: () => app.applyInputAssignment(row.assignment)
      }, [
        h('td', { style: 'color:var(--text-muted);' }, String(row.index)),
        ...row.inputs.map((bit) => h('td', { className: bit === 1 ? 'bit-1' : 'bit-0' }, String(bit))),
        ...row.outputs.map((bit, idx) => {
          const cls = bit === 1 ? 'bit-1' : (bit === 0 ? 'bit-0' : 'bit-x');
          return h('td', { className: `${idx === 0 ? 'col-out ' : ''}${cls}` }, tt.formatBit(bit));
        })
      ]);
      return tr;
    }));

    container.appendChild(h('p', { style: 'margin:0 0 8px;font-size:11px;color:var(--text-muted);' },
      'Click any row to drive the live circuit with those input values.'));

    container.appendChild(h('div', { className: 'tt-scroll' }, [
      h('table', { className: 'data-table' }, [thead, tbody])
    ]));

    if (table.canonical.length > 0) {
      container.appendChild(
        h('div', { className: 'panel-section', style: 'margin-top:12px;' }, [
          h('h3', { className: 'panel-section-title' }, 'Canonical Forms'),
          ...table.canonical.map((c) => h('div', { className: 'canonical-item' }, [
            h('strong', { style: 'color:var(--accent);' }, `${c.label}: `),
            `${c.sumOfMinterms}  |  ${c.productOfMaxterms}`
          ]))
        ])
      );
    }
  }

  LogicLab.ui.truthTablePanel = {
    renderTruthTablePanel
  };
})(typeof window !== 'undefined' ? window : globalThis);
