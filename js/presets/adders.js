(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function buildHalfAdder() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit('Half-Adder');
    c.meta.description = 'Adds two 1-bit binary numbers A and B. Sum = A ⊕ B, Carry = A · B.';

    g.addNode(c, 'NOTE', 80, 40, { label: 'Half-Adder:  S = A ⊕ B   |   C = A · B' });
    const a = g.addNode(c, 'INPUT', 80, 140, { label: 'A', value: 1 });
    const b = g.addNode(c, 'INPUT', 80, 260, { label: 'B', value: 1 });

    const xorGate = g.addNode(c, 'XOR', 300, 130, { label: 'XOR' });
    const andGate = g.addNode(c, 'AND', 300, 250, { label: 'AND' });

    const sumOut = g.addNode(c, 'OUTPUT', 520, 136, { label: 'S' });
    const carryOut = g.addNode(c, 'OUTPUT', 520, 256, { label: 'C' });

    g.addWire(c, a.id, 0, xorGate.id, 0);
    g.addWire(c, b.id, 0, xorGate.id, 1);
    g.addWire(c, a.id, 0, andGate.id, 0);
    g.addWire(c, b.id, 0, andGate.id, 1);
    g.addWire(c, xorGate.id, 0, sumOut.id, 0);
    g.addWire(c, andGate.id, 0, carryOut.id, 0);

    return c;
  }

  function buildFullAdder() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit('Full-Adder');
    c.meta.description = 'Adds A, B, and Carry-In (Cin). S = A ⊕ B ⊕ Cin, Cout = AB + Cin(A ⊕ B).';

    g.addNode(c, 'NOTE', 60, 30, { label: 'Full-Adder:  S = A ⊕ B ⊕ Cin   |   Cout = AB + Cin(A ⊕ B)' });

    const a = g.addNode(c, 'INPUT', 60, 100, { label: 'A', value: 1 });
    const b = g.addNode(c, 'INPUT', 60, 200, { label: 'B', value: 1 });
    const cin = g.addNode(c, 'INPUT', 60, 320, { label: 'Cin', value: 0 });

    const xor1 = g.addNode(c, 'XOR', 240, 120, { label: 'XOR1' });
    const and1 = g.addNode(c, 'AND', 240, 240, { label: 'AND1' });

    const xor2 = g.addNode(c, 'XOR', 440, 130, { label: 'XOR2' });
    const and2 = g.addNode(c, 'AND', 440, 240, { label: 'AND2' });

    const or1 = g.addNode(c, 'OR', 620, 260, { label: 'OR' });

    const sumOut = g.addNode(c, 'OUTPUT', 780, 136, { label: 'S' });
    const coutOut = g.addNode(c, 'OUTPUT', 780, 266, { label: 'Cout' });

    g.addWire(c, a.id, 0, xor1.id, 0);
    g.addWire(c, b.id, 0, xor1.id, 1);
    g.addWire(c, a.id, 0, and1.id, 0);
    g.addWire(c, b.id, 0, and1.id, 1);

    g.addWire(c, xor1.id, 0, xor2.id, 0);
    g.addWire(c, cin.id, 0, xor2.id, 1);

    g.addWire(c, xor1.id, 0, and2.id, 0);
    g.addWire(c, cin.id, 0, and2.id, 1);

    g.addWire(c, and2.id, 0, or1.id, 0);
    g.addWire(c, and1.id, 0, or1.id, 1);

    g.addWire(c, xor2.id, 0, sumOut.id, 0);
    g.addWire(c, or1.id, 0, coutOut.id, 0);

    return c;
  }

  function buildRippleCarry2Bit() {
    const g = LogicLab.core.graph;
    const c = g.createCircuit('2-Bit Ripple Carry Adder');
    c.meta.description = 'Cascades a Half-Adder (LSB) into a Full-Adder (MSB) to add two 2-bit numbers.';

    g.addNode(c, 'NOTE', 60, 20, { label: '2-Bit Adder:  (A1 A0) + (B1 B0) = C2 S1 S0' });

    const a0 = g.addNode(c, 'INPUT', 60, 80, { label: 'A0', value: 1 });
    const b0 = g.addNode(c, 'INPUT', 60, 160, { label: 'B0', value: 1 });
    const a1 = g.addNode(c, 'INPUT', 60, 280, { label: 'A1', value: 1 });
    const b1 = g.addNode(c, 'INPUT', 60, 360, { label: 'B1', value: 0 });

    // Stage 0 (Half-Adder)
    const haXor = g.addNode(c, 'XOR', 240, 70, { label: 'HA-S' });
    const haAnd = g.addNode(c, 'AND', 240, 160, { label: 'HA-C' });
    const s0 = g.addNode(c, 'OUTPUT', 860, 76, { label: 'S0' });

    g.addWire(c, a0.id, 0, haXor.id, 0);
    g.addWire(c, b0.id, 0, haXor.id, 1);
    g.addWire(c, a0.id, 0, haAnd.id, 0);
    g.addWire(c, b0.id, 0, haAnd.id, 1);
    g.addWire(c, haXor.id, 0, s0.id, 0);

    // Stage 1 (Full-Adder)
    const faXor1 = g.addNode(c, 'XOR', 240, 280, { label: 'XOR1' });
    const faAnd1 = g.addNode(c, 'AND', 240, 380, { label: 'AND1' });
    const faXor2 = g.addNode(c, 'XOR', 460, 240, { label: 'XOR2' });
    const faAnd2 = g.addNode(c, 'AND', 460, 340, { label: 'AND2' });
    const faOr = g.addNode(c, 'OR', 660, 360, { label: 'OR' });

    const s1 = g.addNode(c, 'OUTPUT', 860, 246, { label: 'S1' });
    const c2 = g.addNode(c, 'OUTPUT', 860, 366, { label: 'C2' });

    g.addWire(c, a1.id, 0, faXor1.id, 0);
    g.addWire(c, b1.id, 0, faXor1.id, 1);
    g.addWire(c, a1.id, 0, faAnd1.id, 0);
    g.addWire(c, b1.id, 0, faAnd1.id, 1);

    g.addWire(c, faXor1.id, 0, faXor2.id, 0);
    g.addWire(c, haAnd.id, 0, faXor2.id, 1);
    g.addWire(c, faXor1.id, 0, faAnd2.id, 0);
    g.addWire(c, haAnd.id, 0, faAnd2.id, 1);

    g.addWire(c, faAnd2.id, 0, faOr.id, 0);
    g.addWire(c, faAnd1.id, 0, faOr.id, 1);

    g.addWire(c, faXor2.id, 0, s1.id, 0);
    g.addWire(c, faOr.id, 0, c2.id, 0);

    return c;
  }

  LogicLab.presets.adders = [
    {
      id: 'half-adder',
      name: 'Half-Adder',
      group: 'Adders',
      description: 'Adds A + B → Sum (S) and Carry (C).',
      build: buildHalfAdder
    },
    {
      id: 'full-adder',
      name: 'Full-Adder',
      group: 'Adders',
      description: 'Adds A + B + Cin → Sum (S) and Cout.',
      build: buildFullAdder
    },
    {
      id: 'ripple-2bit',
      name: '2-Bit Ripple Carry Adder',
      group: 'Adders',
      description: 'Cascades Half-Adder and Full-Adder for 2-bit sums.',
      build: buildRippleCarry2Bit
    }
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.presets.adders;
  }
})(typeof window !== 'undefined' ? window : globalThis);
