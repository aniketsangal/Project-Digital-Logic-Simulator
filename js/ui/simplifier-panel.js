(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  let currentExpr = "A'B + AB + AB'";
  let highlightedPattern = null;

  function setExpression(expr) {
    currentExpr = expr;
    highlightedPattern = null;
  }

  function buildKMapSvg(kmap, highlightPattern, vars) {
    const svgEl = LogicLab.utils.dom.svgEl;
    const rows = kmap.cells.length;
    const cols = kmap.cells[0].length;
    const cellW = 48;
    const cellH = 42;
    const padL = 56;
    const padT = 36;
    const totalW = padL + cols * cellW + 12;
    const totalH = padT + rows * cellH + 12;

    const svg = svgEl('svg', {
      viewBox: `0 0 ${totalW} ${totalH}`,
      class: 'kmap-svg',
      role: 'img',
      'aria-label': 'Karnaugh map'
    });

    // Corner axis label
    svg.appendChild(svgEl('text', {
      x: padL - 10,
      y: padT - 12,
      class: 'kmap-axis',
      'text-anchor': 'end'
    }, `${kmap.rowVars.join('')}\\${kmap.colVars.join('')}`));

    kmap.colLabels.forEach((lbl, c) => {
      svg.appendChild(svgEl('text', {
        x: padL + c * cellW + cellW / 2,
        y: padT - 10,
        class: 'kmap-axis'
      }, lbl));
    });

    kmap.rowLabels.forEach((lbl, r) => {
      svg.appendChild(svgEl('text', {
        x: padL - 12,
        y: padT + r * cellH + cellH / 2 + 4,
        class: 'kmap-axis',
        'text-anchor': 'end'
      }, lbl));
    });

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cell = kmap.cells[r][c];
        const x = padL + c * cellW;
        const y = padT + r * cellH;
        const isHighlighted = highlightPattern
          ? LogicLab.core.simplifier.patternCovers(highlightPattern, cell.minterm, vars.length)
          : false;

        svg.appendChild(svgEl('rect', {
          x,
          y,
          width: cellW,
          height: cellH,
          class: `kmap-cell ${cell.value === 1 ? 'is-one' : ''} ${isHighlighted ? 'is-highlighted' : ''}`
        }));
        svg.appendChild(svgEl('text', {
          x: x + cellW / 2,
          y: y + cellH / 2 - 2,
          class: 'kmap-text'
        }, String(cell.value)));
        svg.appendChild(svgEl('text', {
          x: x + cellW - 4,
          y: y + cellH - 4,
          class: 'kmap-sub'
        }, `m${cell.minterm}`));
      }
    }

    return svg;
  }

  function renderSimplifierPanel(container, app) {
    const h = LogicLab.utils.dom.h;
    container.innerHTML = '';

    const textarea = h('textarea', {
      id: 'simplifier-input',
      className: 'textarea',
      rows: 2,
      placeholder: "e.g. A'B'C + A'BC + ABC + AB'C",
      style: 'width:100%;'
    });
    textarea.value = currentExpr;

    const resultsHost = h('div', {});

    function runSimplify(exprText) {
      currentExpr = exprText;
      resultsHost.innerHTML = '';

      try {
        const res = LogicLab.core.simplifier.simplifyExpression(exprText);

        // Summary box
        resultsHost.appendChild(h('div', { className: 'panel-section' }, [
          h('h3', { className: 'panel-section-title' }, [
            'Minimized SOP',
            res.literalSaved > 0
              ? h('span', { className: 'badge badge-high' }, `-${res.literalSaved} literals`)
              : h('span', { className: 'badge' }, 'Already minimal')
          ]),
          h('div', { className: 'expr-result-box' }, `F = ${res.sop}`),
          h('div', { style: 'margin-top:8px;font-size:11px;color:var(--text-secondary);' }, [
            h('strong', {}, 'POS: '),
            h('span', { className: 'mono' }, `F = ${res.pos}`)
          ]),
          h('div', { style: 'margin-top:6px;font-size:11px;color:var(--text-muted);' },
            `Original: ${res.originalLiterals} literals · ${res.originalGates} gates  →  Simplified: ${res.simplifiedLiterals} literals · ${res.simplifiedGates} gates`),
          h('div', { className: 'field-inline', style: 'margin-top:10px;flex-wrap:wrap;' }, [
            h('button', {
              type: 'button',
              className: 'btn btn-sm btn-primary',
              onClick: () => app.synthesizeFromExpression(res.sop, 'Y')
            }, 'Build Circuit from SOP'),
            h('button', {
              type: 'button',
              className: 'btn btn-sm',
              onClick: async () => {
                await LogicLab.utils.dom.copyText(res.sop);
                LogicLab.ui.toast.success('Simplified expression copied.');
              }
            }, 'Copy')
          ])
        ]));

        // Interactive K-Map
        if (res.kmap) {
          const kmapWrap = h('div', { className: 'kmap-wrap' });
          const renderMap = () => {
            kmapWrap.innerHTML = '';
            kmapWrap.appendChild(buildKMapSvg(res.kmap, highlightedPattern, res.variables));
          };
          renderMap();

          const chips = res.sopTerms.map((t) => {
            const chip = h('button', {
              type: 'button',
              className: `pi-chip ${highlightedPattern === t.pattern ? 'is-active' : ''}`,
              title: `Covers minterms: ${t.minterms.join(', ')}`,
              onClick: () => {
                highlightedPattern = highlightedPattern === t.pattern ? null : t.pattern;
                runSimplify(currentExpr);
              }
            }, `${t.term} (${t.minterms.length})`);
            return chip;
          });

          resultsHost.appendChild(h('div', { className: 'panel-section' }, [
            h('h3', { className: 'panel-section-title' }, 'Karnaugh Map'),
            kmapWrap,
            chips.length ? h('div', { style: 'margin-top:8px;' }, [
              h('div', { style: 'font-size:10.5px;color:var(--text-muted);margin-bottom:4px;' },
                'Click an implicant to highlight its K-Map group:'),
              ...chips
            ]) : null
          ]));
        }

        // Quine-McCluskey details
        resultsHost.appendChild(h('div', { className: 'panel-section' }, [
          h('h3', { className: 'panel-section-title' }, 'Quine–McCluskey Steps'),
          h('div', { className: 'canonical-item' }, [
            h('strong', {}, 'Minterms: '),
            res.minterms.length ? `Σm(${res.minterms.join(', ')})` : 'none'
          ]),
          h('div', { className: 'canonical-item' }, [
            h('strong', {}, 'Prime Implicants: '),
            res.primeImplicants.length ? res.primeImplicants.map((p) => `${p.term} [${p.pattern}]`).join(', ') : 'none'
          ]),
          h('div', { className: 'canonical-item' }, [
            h('strong', {}, 'Essential PIs: '),
            res.essential.length ? res.essential.map((p) => p.term).join(', ') : 'none'
          ])
        ]));
      } catch (err) {
        resultsHost.appendChild(h('div', { className: 'expr-error' }, err.message));
      }
    }

    // Extract from live circuit outputs
    const outputs = LogicLab.core.graph.getOrderedOutputs(app.circuit);
    const extractRow = outputs.length ? h('div', { className: 'field-inline', style: 'margin-bottom:8px;flex-wrap:wrap;' }, [
      h('span', { style: 'font-size:11px;color:var(--text-muted);' }, 'Extract:'),
      ...outputs.map((out) => h('button', {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => {
          try {
            const ext = LogicLab.core.circuitExtractor.extractExpressionForOutput(app.circuit, out.id);
            textarea.value = ext.expression;
            highlightedPattern = null;
            runSimplify(ext.expression);
            LogicLab.ui.toast.info(`Extracted expression from ${ext.outputLabel}.`);
          } catch (err) {
            LogicLab.ui.toast.error(err.message);
          }
        }
      }, out.label || 'Y'))
    ]) : null;

    const inputSection = h('div', { className: 'panel-section' }, [
      h('h3', { className: 'panel-section-title' }, 'Boolean Expression Input'),
      extractRow,
      textarea,
      h('div', { style: 'font-size:10.5px;color:var(--text-muted);margin:5px 0 8px;' },
        "Syntax: A, B', !A, ·/AND, +/OR, ^/XOR, NAND, NOR, XNOR, ()"),
      h('div', { className: 'field-inline' }, [
        h('button', {
          type: 'button',
          className: 'btn btn-sm btn-primary',
          onClick: () => {
            highlightedPattern = null;
            runSimplify(textarea.value);
          }
        }, 'Simplify'),
        h('button', {
          type: 'button',
          className: 'btn btn-sm',
          onClick: () => {
            const samples = [
              "A'B'C + A'BC + ABC + AB'C",
              "A'B + AB + AB'",
              "(A + B)(A + C)",
              "A'B'C'D' + A'B'C'D + A'B'CD + A'B'CD' + AB'C'D' + AB'CD'"
            ];
            const next = samples[(samples.indexOf(currentExpr) + 1) % samples.length];
            textarea.value = next;
            highlightedPattern = null;
            runSimplify(next);
          }
        }, 'Try Example')
      ])
    ]);

    container.appendChild(inputSection);
    container.appendChild(resultsHost);
    runSimplify(currentExpr);
  }

  LogicLab.ui.simplifierPanel = {
    renderSimplifierPanel,
    setExpression
  };
})(typeof window !== 'undefined' ? window : globalThis);
