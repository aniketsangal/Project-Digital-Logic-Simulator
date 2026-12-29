(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function buildBasicShowcase() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit('All Gates Showcase');
    c.meta.description = 'Compare AND, OR, NAND, NOR, XOR, and NOT outputs live on shared inputs A and B.';

    const a = g.addNode(c, 'INPUT', 80, 140, { label: 'A', value: 1 });
    const b = g.addNode(c, 'INPUT', 80, 260, { label: 'B', value: 0 });
    g.addNode(c, 'NOTE', 60, 40, { label: 'Toggle A & B to observe every basic gate' });

    const rows = [
      { type: 'AND', label: 'AND', y: 60 },
      { type: 'OR', label: 'OR', y: 140 },
      { type: 'NAND', label: 'NAND', y: 220 },
      { type: 'NOR', label: 'NOR', y: 300 },
      { type: 'XOR', label: 'XOR', y: 380 }
    ];

    rows.forEach((r) => {
      const gate = g.addNode(c, r.type, 300, r.y, { label: r.type });
      const out = g.addNode(c, 'OUTPUT', 520, r.y + 6, { label: r.label });
      g.addWire(c, a.id, 0, gate.id, 0);
      g.addWire(c, b.id, 0, gate.id, 1);
      g.addWire(c, gate.id, 0, out.id, 0);
    });

    const inv = g.addNode(c, 'NOT', 300, 460, { label: 'NOT' });
    const outNot = g.addNode(c, 'OUTPUT', 520, 462, { label: "A'" });
    g.addWire(c, a.id, 0, inv.id, 0);
    g.addWire(c, inv.id, 0, outNot.id, 0);

    return c;
  }

  function buildDeMorganDemo() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit("De Morgan's Law");
    c.meta.description = "Verify (A · B)' ≡ A' + B' for every input combination.";

    const a = g.addNode(c, 'INPUT', 80, 140, { label: 'A', value: 0 });
    const b = g.addNode(c, 'INPUT', 80, 260, { label: 'B', value: 1 });
    g.addNode(c, 'NOTE', 80, 40, { label: "De Morgan: (A·B)' = A' + B' (LHS ≡ RHS)" });

    const nand = g.addNode(c, 'NAND', 300, 110, { label: 'NAND' });
    const lhs = g.addNode(c, 'OUTPUT', 520, 116, { label: 'LHS' });
    g.addWire(c, a.id, 0, nand.id, 0);
    g.addWire(c, b.id, 0, nand.id, 1);
    g.addWire(c, nand.id, 0, lhs.id, 0);

    const notA = g.addNode(c, 'NOT', 260, 240, { label: 'NOT' });
    const notB = g.addNode(c, 'NOT', 260, 320, { label: 'NOT' });
    const orG = g.addNode(c, 'OR', 420, 270, { label: 'OR' });
    const rhs = g.addNode(c, 'OUTPUT', 600, 276, { label: 'RHS' });
    g.addWire(c, a.id, 0, notA.id, 0);
    g.addWire(c, b.id, 0, notB.id, 0);
    g.addWire(c, notA.id, 0, orG.id, 0);
    g.addWire(c, notB.id, 0, orG.id, 1);
    g.addWire(c, orG.id, 0, rhs.id, 0);

    return c;
  }

  LogicLab.presets.basic = [
    {
      id: 'all-gates',
      name: 'All Gates Showcase',
      group: 'Basics',
      description: 'Side-by-side AND, OR, NAND, NOR, XOR, and NOT gates.',
      build: buildBasicShowcase
    },
    {
      id: 'demorgan',
      name: "De Morgan's Law",
      group: 'Basics',
      description: "Proves (A·B)' = A' + B' live.",
      build: buildDeMorganDemo
    }
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.presets.basic;
  }
})(typeof window !== 'undefined' ? window : globalThis);
