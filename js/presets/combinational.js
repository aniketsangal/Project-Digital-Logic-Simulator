(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function buildMux2to1() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit('2:1 Multiplexer');
    c.meta.description = 'Selects I0 when SEL=0, or I1 when SEL=1. Y = I0·SEL\' + I1·SEL.';

    g.addNode(c, 'NOTE', 60, 30, { label: "2:1 MUX:  Y = I0·S' + I1·S" });

    const i0 = g.addNode(c, 'INPUT', 60, 100, { label: 'I0', value: 1 });
    const sel = g.addNode(c, 'INPUT', 60, 200, { label: 'S', value: 0 });
    const i1 = g.addNode(c, 'INPUT', 60, 300, { label: 'I1', value: 0 });

    const notSel = g.addNode(c, 'NOT', 220, 160, { label: 'NOT' });
    const and0 = g.addNode(c, 'AND', 380, 110, { label: 'AND0' });
    const and1 = g.addNode(c, 'AND', 380, 260, { label: 'AND1' });
    const orOut = g.addNode(c, 'OR', 560, 185, { label: 'OR' });
    const y = g.addNode(c, 'OUTPUT', 720, 191, { label: 'Y' });

    g.addWire(c, sel.id, 0, notSel.id, 0);
    g.addWire(c, i0.id, 0, and0.id, 0);
    g.addWire(c, notSel.id, 0, and0.id, 1);
    g.addWire(c, sel.id, 0, and1.id, 0);
    g.addWire(c, i1.id, 0, and1.id, 1);
    g.addWire(c, and0.id, 0, orOut.id, 0);
    g.addWire(c, and1.id, 0, orOut.id, 1);
    g.addWire(c, orOut.id, 0, y.id, 0);

    return c;
  }

  function buildMajorityVoter() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit('3-Input Majority Voter');
    c.meta.description = 'Outputs 1 when two or more inputs are 1: Y = AB + BC + AC.';

    g.addNode(c, 'NOTE', 60, 30, { label: 'Majority Voter:  Y = AB + BC + AC' });

    const a = g.addNode(c, 'INPUT', 60, 100, { label: 'A', value: 1 });
    const b = g.addNode(c, 'INPUT', 60, 200, { label: 'B', value: 1 });
    const d = g.addNode(c, 'INPUT', 60, 300, { label: 'C', value: 0 });

    const ab = g.addNode(c, 'AND', 280, 90, { label: 'AB' });
    const bc = g.addNode(c, 'AND', 280, 200, { label: 'BC' });
    const ac = g.addNode(c, 'AND', 280, 310, { label: 'AC' });

    const orAll = g.addNode(c, 'OR', 500, 190, { label: 'OR', inputCount: 3 });
    const y = g.addNode(c, 'OUTPUT', 680, 202, { label: 'Y' });

    g.addWire(c, a.id, 0, ab.id, 0);
    g.addWire(c, b.id, 0, ab.id, 1);
    g.addWire(c, b.id, 0, bc.id, 0);
    g.addWire(c, d.id, 0, bc.id, 1);
    g.addWire(c, a.id, 0, ac.id, 0);
    g.addWire(c, d.id, 0, ac.id, 1);
    g.addWire(c, ab.id, 0, orAll.id, 0);
    g.addWire(c, bc.id, 0, orAll.id, 1);
    g.addWire(c, ac.id, 0, orAll.id, 2);
    g.addWire(c, orAll.id, 0, y.id, 0);

    return c;
  }

  function buildSrLatch() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit('SR NOR Latch');
    c.meta.description = 'Bistable sequential memory cell using cross-coupled NOR gates.';

    g.addNode(c, 'NOTE', 60, 30, { label: 'SR Latch: Set (S=1) stores Q=1, Reset (R=1) clears Q=0' });

    const r = g.addNode(c, 'INPUT', 80, 120, { label: 'R', value: 0 });
    const s = g.addNode(c, 'INPUT', 80, 280, { label: 'S', value: 1 });

    const nor1 = g.addNode(c, 'NOR', 320, 120, { label: 'NOR1' });
    const nor2 = g.addNode(c, 'NOR', 320, 280, { label: 'NOR2' });

    const q = g.addNode(c, 'OUTPUT', 560, 126, { label: 'Q' });
    const qn = g.addNode(c, 'OUTPUT', 560, 286, { label: "Q'" });

    g.addWire(c, r.id, 0, nor1.id, 0);
    g.addWire(c, nor2.id, 0, nor1.id, 1);
    g.addWire(c, nor1.id, 0, nor2.id, 0);
    g.addWire(c, s.id, 0, nor2.id, 1);
    g.addWire(c, nor1.id, 0, q.id, 0);
    g.addWire(c, nor2.id, 0, qn.id, 0);

    return c;
  }

  LogicLab.presets.combinational = [
    {
      id: 'mux-2to1',
      name: '2:1 Multiplexer',
      group: 'Combinational',
      description: 'Data selector controlled by S.',
      build: buildMux2to1
    },
    {
      id: 'majority-voter',
      name: 'Majority Voter',
      group: 'Combinational',
      description: 'Outputs 1 when at least 2 of 3 inputs are high.',
      build: buildMajorityVoter
    },
    {
      id: 'sr-latch',
      name: 'SR NOR Latch',
      group: 'Sequential',
      description: '1-bit cross-coupled NOR memory latch.',
      build: buildSrLatch
    }
  ];

  LogicLab.presets.getAll = function getAllPresets() {
    return [
      ...(LogicLab.presets.adders || []),
      ...(LogicLab.presets.basic || []),
      ...(LogicLab.presets.combinational || [])
    ];
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.presets.combinational;
  }
})(typeof window !== 'undefined' ? window : globalThis);
