(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function renderInspector(container, app) {
    const h = LogicLab.utils.dom.h;
    container.innerHTML = '';

    const selectedIds = Array.from(app.viewState.selectedNodes);
    const circuit = app.circuit;
    const sim = app.simResult;

    if (selectedIds.length === 1) {
      const node = LogicLab.core.graph.findNode(circuit, selectedIds[0]);
      if (node) {
        const meta = LogicLab.constants.GATE_TYPES[node.type];
        const outVal = sim.nodeValues.get(node.id);
        const labelInput = h('input', {
          id: 'inspector-label-input',
          type: 'text',
          className: 'input',
          value: node.label || '',
          placeholder: meta.defaultLabel
        });
        labelInput.addEventListener('change', () => {
          app.updateNodeProps(node.id, { label: labelInput.value.trim() || meta.defaultLabel });
        });

        const propsSection = h('div', { className: 'panel-section' }, [
          h('h3', { className: 'panel-section-title' }, [
            meta.label,
            h('span', { className: `badge ${outVal === 1 ? 'badge-high' : ''}` }, node.type)
          ]),
          h('p', { style: 'margin:0 0 10px;color:var(--text-secondary);font-size:11.5px;' }, meta.description),
          h('div', { className: 'field-row' }, [
            h('label', { for: 'inspector-label-input' }, node.type === 'NOTE' ? 'Annotation Text' : 'Component Label'),
            labelInput
          ])
        ]);

        if (node.type === 'INPUT' || node.type === 'CLOCK') {
          const toggleBtn = h('button', {
            type: 'button',
            className: `btn ${node.value ? 'btn-success' : ''}`,
            onClick: () => app.toggleInputNode(node.id)
          }, node.value ? 'Current: 1 (HIGH) — Toggle' : 'Current: 0 (LOW) — Toggle');
          propsSection.appendChild(h('div', { className: 'field-row' }, [
            h('label', {}, 'Output State'),
            toggleBtn
          ]));
        }

        if (meta.minInputs && meta.maxInputs) {
          const select = h('select', { className: 'select' });
          for (let i = meta.minInputs; i <= meta.maxInputs; i += 1) {
            const opt = h('option', { value: i, selected: (node.inputCount || meta.inputs) === i }, `${i} inputs`);
            select.appendChild(opt);
          }
          select.addEventListener('change', () => {
            app.updateNodeProps(node.id, { inputCount: Number(select.value) });
          });
          propsSection.appendChild(h('div', { className: 'field-row' }, [
            h('label', {}, 'Input Pins'),
            select
          ]));
        }

        const actions = h('div', { className: 'field-inline', style: 'margin-top:10px;' }, [
          h('button', {
            type: 'button',
            className: 'btn btn-sm',
            onClick: () => app.duplicateSelected()
          }, 'Duplicate'),
          h('button', {
            type: 'button',
            className: 'btn btn-sm btn-danger',
            onClick: () => app.deleteSelected()
          }, 'Delete')
        ]);
        propsSection.appendChild(actions);
        container.appendChild(propsSection);

        // Mini truth table for gates
        const mini = LogicLab.core.gates.buildGateMiniTruthTable(node.type, node.inputCount || meta.inputs);
        if (mini) {
          const tbody = h('tbody', {}, mini.rows.map((row) =>
            h('tr', {}, [
              ...row.inputs.map((b) => h('td', { className: b === 1 ? 'bit-1' : 'bit-0' }, String(b))),
              h('td', { className: `col-out ${row.output === 1 ? 'bit-1' : 'bit-0'}` }, String(row.output))
            ])
          ));
          container.appendChild(h('div', { className: 'panel-section' }, [
            h('h3', { className: 'panel-section-title' }, [
              'Gate Reference',
              h('span', { className: 'badge badge-accent' }, meta.expression)
            ]),
            h('table', { className: 'data-table' }, [
              h('thead', {}, h('tr', {}, [
                ...mini.headers.map((lbl) => h('th', {}, lbl)),
                h('th', { className: 'col-out' }, 'OUT')
              ])),
              tbody
            ])
          ]));
        }

        // Live extracted expression for output LED
        if (node.type === 'OUTPUT') {
          try {
            const ext = LogicLab.core.circuitExtractor.extractExpressionForOutput(circuit, node.id);
            container.appendChild(h('div', { className: 'panel-section' }, [
              h('h3', { className: 'panel-section-title' }, 'Boolean Expression'),
              h('div', { className: 'expr-result-box' }, `${ext.outputLabel} = ${ext.expression}`),
              h('button', {
                type: 'button',
                className: 'btn btn-sm btn-primary',
                style: 'margin-top:8px;width:100%;',
                onClick: () => app.sendExpressionToSimplifier(ext.expression)
              }, 'Simplify this Expression →')
            ]));
          } catch (err) {
            container.appendChild(h('div', { className: 'panel-section' }, [
              h('h3', { className: 'panel-section-title' }, 'Boolean Expression'),
              h('p', { style: 'margin:0;color:var(--sig-unknown);font-size:11.5px;' }, err.message)
            ]));
          }
        }
        return;
      }
    }

    if (selectedIds.length > 1) {
      container.appendChild(h('div', { className: 'panel-section' }, [
        h('h3', { className: 'panel-section-title' }, 'Multi-Selection'),
        h('p', { style: 'margin:0 0 10px;' }, `${selectedIds.length} components selected.`),
        h('div', { className: 'field-inline' }, [
          h('button', { type: 'button', className: 'btn btn-sm', onClick: () => app.duplicateSelected() }, 'Duplicate All'),
          h('button', { type: 'button', className: 'btn btn-sm btn-danger', onClick: () => app.deleteSelected() }, 'Delete All')
        ])
      ]));
      return;
    }

    if (app.viewState.selectedWire) {
      container.appendChild(h('div', { className: 'panel-section' }, [
        h('h3', { className: 'panel-section-title' }, 'Selected Wire'),
        h('p', { style: 'margin:0 0 10px;color:var(--text-secondary);' }, 'Press Delete or click below to remove this connection.'),
        h('button', {
          type: 'button',
          className: 'btn btn-sm btn-danger',
          onClick: () => app.deleteSelected()
        }, 'Delete Wire')
      ]));
      return;
    }

    // Circuit overview summary
    const inputs = LogicLab.core.graph.getOrderedInputs(circuit);
    const outputs = LogicLab.core.graph.getOrderedOutputs(circuit);
    const gateCount = circuit.nodes.filter((n) => !['INPUT', 'OUTPUT', 'CLOCK', 'NOTE'].includes(n.type)).length;

    container.appendChild(h('div', { className: 'panel-section' }, [
      h('h3', { className: 'panel-section-title' }, 'Circuit Overview'),
      h('div', { className: 'stats-grid' }, [
        h('div', { className: 'stat-card' }, [
          h('div', { className: 'stat-value' }, String(gateCount)),
          h('div', { className: 'stat-label' }, 'Logic Gates')
        ]),
        h('div', { className: 'stat-card' }, [
          h('div', { className: 'stat-value' }, String(circuit.wires.length)),
          h('div', { className: 'stat-label' }, 'Connections')
        ]),
        h('div', { className: 'stat-card' }, [
          h('div', { className: 'stat-value' }, String(sim.logicDepth || 0)),
          h('div', { className: 'stat-label' }, 'Logic Depth')
        ]),
        h('div', { className: 'stat-card' }, [
          h('div', { className: 'stat-value' }, `${sim.propagationNs || 0}ns`),
          h('div', { className: 'stat-label' }, 'Est. Delay')
        ])
      ])
    ]));

    if (outputs.length > 0) {
      const busRow = h('div', { className: 'panel-section' }, [
        h('h3', { className: 'panel-section-title' }, 'Live Output Monitor'),
        ...outputs.map((out) => {
          const val = sim.nodeValues.get(out.id);
          const cls = val === 1 ? 'badge-high' : (val === null ? 'badge-warn' : '');
          return h('div', { className: 'field-inline', style: 'margin-bottom:6px;' }, [
            h('span', { className: 'mono', style: 'font-weight:700;' }, out.label || 'Y'),
            h('span', { className: `badge ${cls}` }, val === 1 ? '1 HIGH' : (val === 0 ? '0 LOW' : 'X FLOATING'))
          ]);
        })
      ]);
      container.appendChild(busRow);
    }

    if (inputs.length > 0) {
      container.appendChild(h('div', { className: 'panel-section' }, [
        h('h3', { className: 'panel-section-title' }, 'Quick Input Switches'),
        h('div', { className: 'adder-toggle-row', style: 'flex-wrap:wrap;' }, inputs.map((inp) =>
          h('button', {
            type: 'button',
            className: `bit-switch-btn ${inp.value ? 'is-on' : ''}`,
            style: 'min-width:58px;',
            onClick: () => app.toggleInputNode(inp.id)
          }, [
            h('span', { className: 'bit-name' }, inp.label || 'IN'),
            h('span', { className: 'bit-val' }, inp.value ? '1' : '0')
          ])
        ))
      ]));
    }

    container.appendChild(h('div', { className: 'panel-section' }, [
      h('h3', { className: 'panel-section-title' }, 'Display Options'),
      h('div', { className: 'field-inline', style: 'margin-bottom:8px;' }, [
        h('span', {}, 'Snap to Grid (20px)'),
        h('button', {
          type: 'button',
          className: `btn btn-sm ${app.viewState.snapToGrid ? 'is-active' : ''}`,
          onClick: () => app.toggleSnapToGrid()
        }, app.viewState.snapToGrid ? 'On' : 'Off')
      ]),
      h('div', { className: 'field-inline', style: 'margin-bottom:8px;' }, [
        h('span', {}, 'Animate HIGH Signals'),
        h('button', {
          type: 'button',
          className: `btn btn-sm ${app.viewState.animateSignals ? 'is-active' : ''}`,
          onClick: () => app.toggleSignalAnimation()
        }, app.viewState.animateSignals ? 'On' : 'Off')
      ]),
      h('div', { className: 'field-inline' }, [
        h('span', {}, 'Grid Style'),
        h('button', {
          type: 'button',
          className: 'btn btn-sm',
          onClick: () => app.cycleGridMode()
        }, app.viewState.gridMode)
      ])
    ]));
  }

  LogicLab.ui.inspector = {
    renderInspector
  };
})(typeof window !== 'undefined' ? window : globalThis);
