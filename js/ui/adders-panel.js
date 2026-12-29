(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  const labState = {
    halfA: 1,
    halfB: 1,
    fullA: 1,
    fullB: 1,
    fullCin: 0
  };

  function renderAddersPanel(container, app) {
    const h = LogicLab.utils.dom.h;
    container.innerHTML = '';

    // Half-Adder interactive lab
    const haSum = labState.halfA ^ labState.halfB;
    const haCarry = labState.halfA & labState.halfB;
    const haDec = labState.halfA + labState.halfB;

    const haTableRows = [];
    for (let a = 0; a <= 1; a += 1) {
      for (let b = 0; b <= 1; b += 1) {
        const active = a === labState.halfA && b === labState.halfB;
        const s = a ^ b;
        const c = a & b;
        haTableRows.push(h('tr', {
          className: active ? 'is-active-row' : '',
          onClick: () => {
            labState.halfA = a;
            labState.halfB = b;
            renderAddersPanel(container, app);
          }
        }, [
          h('td', { className: a ? 'bit-1' : 'bit-0' }, String(a)),
          h('td', { className: b ? 'bit-1' : 'bit-0' }, String(b)),
          h('td', { className: `col-out ${s ? 'bit-1' : 'bit-0'}` }, String(s)),
          h('td', { className: c ? 'bit-1' : 'bit-0' }, String(c))
        ]));
      }
    }

    container.appendChild(h('div', { className: 'panel-section' }, [
      h('h3', { className: 'panel-section-title' }, [
        'Half-Adder Simulation',
        h('button', {
          type: 'button',
          className: 'btn btn-sm btn-primary',
          onClick: () => app.loadPreset('half-adder')
        }, 'Load on Canvas')
      ]),
      h('div', { style: 'font-size:11px;color:var(--text-secondary);' }, 'S = A ⊕ B   |   C = A · B'),
      h('div', { className: 'adder-toggle-row' }, [
        h('button', {
          type: 'button',
          className: `bit-switch-btn ${labState.halfA ? 'is-on' : ''}`,
          onClick: () => {
            labState.halfA ^= 1;
            renderAddersPanel(container, app);
          }
        }, [h('span', { className: 'bit-name' }, 'A'), h('span', { className: 'bit-val' }, String(labState.halfA))]),
        h('span', { className: 'mono', style: 'font-weight:800;' }, '+'),
        h('button', {
          type: 'button',
          className: `bit-switch-btn ${labState.halfB ? 'is-on' : ''}`,
          onClick: () => {
            labState.halfB ^= 1;
            renderAddersPanel(container, app);
          }
        }, [h('span', { className: 'bit-name' }, 'B'), h('span', { className: 'bit-val' }, String(labState.halfB))])
      ]),
      h('div', { className: 'adder-equation' }, `${labState.halfA} + ${labState.halfB} = (${haCarry}${haSum})₂ = ${haDec}`),
      h('div', { className: 'adder-outputs' }, [
        h('div', { className: `adder-led-box ${haSum ? 'is-on' : ''}` }, [
          h('div', { className: 'stat-label' }, 'SUM (S)'),
          h('div', { className: 'adder-led-val' }, String(haSum))
        ]),
        h('div', { className: `adder-led-box ${haCarry ? 'is-on' : ''}` }, [
          h('div', { className: 'stat-label' }, 'CARRY (C)'),
          h('div', { className: 'adder-led-val' }, String(haCarry))
        ])
      ]),
      h('table', { className: 'data-table' }, [
        h('thead', {}, h('tr', {}, [
          h('th', {}, 'A'),
          h('th', {}, 'B'),
          h('th', { className: 'col-out' }, 'S'),
          h('th', {}, 'C')
        ])),
        h('tbody', {}, haTableRows)
      ])
    ]));

    // Full-Adder interactive lab
    const faXor1 = labState.fullA ^ labState.fullB;
    const faSum = faXor1 ^ labState.fullCin;
    const faCout = (labState.fullA & labState.fullB) | (labState.fullCin & faXor1);
    const faDec = labState.fullA + labState.fullB + labState.fullCin;

    const faTableRows = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i >> 2) & 1;
      const b = (i >> 1) & 1;
      const cin = i & 1;
      const s = a ^ b ^ cin;
      const co = (a & b) | (cin & (a ^ b));
      const active = a === labState.fullA && b === labState.fullB && cin === labState.fullCin;
      faTableRows.push(h('tr', {
        className: active ? 'is-active-row' : '',
        onClick: () => {
          labState.fullA = a;
          labState.fullB = b;
          labState.fullCin = cin;
          renderAddersPanel(container, app);
        }
      }, [
        h('td', { className: a ? 'bit-1' : 'bit-0' }, String(a)),
        h('td', { className: b ? 'bit-1' : 'bit-0' }, String(b)),
        h('td', { className: cin ? 'bit-1' : 'bit-0' }, String(cin)),
        h('td', { className: `col-out ${s ? 'bit-1' : 'bit-0'}` }, String(s)),
        h('td', { className: co ? 'bit-1' : 'bit-0' }, String(co))
      ]));
    }

    container.appendChild(h('div', { className: 'panel-section' }, [
      h('h3', { className: 'panel-section-title' }, [
        'Full-Adder Simulation',
        h('button', {
          type: 'button',
          className: 'btn btn-sm btn-primary',
          onClick: () => app.loadPreset('full-adder')
        }, 'Load on Canvas')
      ]),
      h('div', { style: 'font-size:11px;color:var(--text-secondary);' }, 'S = A ⊕ B ⊕ Cin   |   Cout = AB + Cin(A ⊕ B)'),
      h('div', { className: 'adder-toggle-row' }, [
        h('button', {
          type: 'button',
          className: `bit-switch-btn ${labState.fullA ? 'is-on' : ''}`,
          onClick: () => {
            labState.fullA ^= 1;
            renderAddersPanel(container, app);
          }
        }, [h('span', { className: 'bit-name' }, 'A'), h('span', { className: 'bit-val' }, String(labState.fullA))]),
        h('button', {
          type: 'button',
          className: `bit-switch-btn ${labState.fullB ? 'is-on' : ''}`,
          onClick: () => {
            labState.fullB ^= 1;
            renderAddersPanel(container, app);
          }
        }, [h('span', { className: 'bit-name' }, 'B'), h('span', { className: 'bit-val' }, String(labState.fullB))]),
        h('button', {
          type: 'button',
          className: `bit-switch-btn ${labState.fullCin ? 'is-on' : ''}`,
          onClick: () => {
            labState.fullCin ^= 1;
            renderAddersPanel(container, app);
          }
        }, [h('span', { className: 'bit-name' }, 'Cin'), h('span', { className: 'bit-val' }, String(labState.fullCin))])
      ]),
      h('div', { className: 'adder-equation' }, `${labState.fullA} + ${labState.fullB} + ${labState.fullCin} = (${faCout}${faSum})₂ = ${faDec}`),
      h('div', { className: 'adder-outputs' }, [
        h('div', { className: `adder-led-box ${faSum ? 'is-on' : ''}` }, [
          h('div', { className: 'stat-label' }, 'SUM (S)'),
          h('div', { className: 'adder-led-val' }, String(faSum))
        ]),
        h('div', { className: `adder-led-box ${faCout ? 'is-on' : ''}` }, [
          h('div', { className: 'stat-label' }, 'CARRY OUT'),
          h('div', { className: 'adder-led-val' }, String(faCout))
        ])
      ]),
      h('table', { className: 'data-table' }, [
        h('thead', {}, h('tr', {}, [
          h('th', {}, 'A'),
          h('th', {}, 'B'),
          h('th', {}, 'Cin'),
          h('th', { className: 'col-out' }, 'S'),
          h('th', {}, 'Cout')
        ])),
        h('tbody', {}, faTableRows)
      ]),
      h('button', {
        type: 'button',
        className: 'btn btn-sm',
        style: 'width:100%;margin-top:10px;',
        onClick: () => app.loadPreset('ripple-2bit')
      }, 'Explore 2-Bit Ripple Carry Adder →')
    ]));
  }

  LogicLab.ui.addersPanel = {
    renderAddersPanel
  };
})(typeof window !== 'undefined' ? window : globalThis);
