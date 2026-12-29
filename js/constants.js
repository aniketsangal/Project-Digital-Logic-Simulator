(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  const GRID_SIZE = 20;
  const MIN_ZOOM = 0.35;
  const MAX_ZOOM = 2.5;
  const ZOOM_STEP = 0.15;
  const MAX_TRUTH_TABLE_INPUTS = 8;
  const MAX_SIM_ITERATIONS = 64;
  const MAX_HISTORY_STEPS = 80;

  const SIGNAL = {
    LOW: 0,
    HIGH: 1,
    UNKNOWN: null
  };

  const GATE_TYPES = {
    INPUT: {
      type: 'INPUT',
      label: 'Switch',
      category: 'io',
      description: 'Interactive binary input toggle (0 / 1).',
      inputs: 0,
      outputs: 1,
      width: 76,
      height: 44,
      expression: 'A',
      defaultLabel: 'A'
    },
    CLOCK: {
      type: 'CLOCK',
      label: 'Clock',
      category: 'io',
      description: 'Periodic square-wave pulse generator.',
      inputs: 0,
      outputs: 1,
      width: 76,
      height: 44,
      expression: 'CLK',
      defaultLabel: 'CLK'
    },
    OUTPUT: {
      type: 'OUTPUT',
      label: 'LED',
      category: 'io',
      description: 'Live binary output indicator lamp.',
      inputs: 1,
      outputs: 0,
      width: 76,
      height: 44,
      expression: 'Y',
      defaultLabel: 'Y'
    },
    NOTE: {
      type: 'NOTE',
      label: 'Note',
      category: 'io',
      description: 'Canvas annotation label for documentation.',
      inputs: 0,
      outputs: 0,
      width: 150,
      height: 36,
      expression: '',
      defaultLabel: 'Annotation'
    },
    AND: {
      type: 'AND',
      label: 'AND',
      category: 'basic',
      description: 'Outputs 1 only when all inputs are 1.',
      inputs: 2,
      outputs: 1,
      minInputs: 2,
      maxInputs: 4,
      width: 88,
      height: 56,
      expression: 'A · B',
      defaultLabel: 'AND'
    },
    OR: {
      type: 'OR',
      label: 'OR',
      category: 'basic',
      description: 'Outputs 1 when at least one input is 1.',
      inputs: 2,
      outputs: 1,
      minInputs: 2,
      maxInputs: 4,
      width: 88,
      height: 56,
      expression: 'A + B',
      defaultLabel: 'OR'
    },
    NOT: {
      type: 'NOT',
      label: 'NOT',
      category: 'basic',
      description: 'Inverts the input signal (logic complement).',
      inputs: 1,
      outputs: 1,
      width: 80,
      height: 48,
      expression: "A'",
      defaultLabel: 'NOT'
    },
    BUF: {
      type: 'BUF',
      label: 'BUF',
      category: 'basic',
      description: 'Passes the input signal through unchanged.',
      inputs: 1,
      outputs: 1,
      width: 80,
      height: 48,
      expression: 'A',
      defaultLabel: 'BUF'
    },
    NAND: {
      type: 'NAND',
      label: 'NAND',
      category: 'universal',
      description: 'Universal gate: outputs 0 only when all inputs are 1.',
      inputs: 2,
      outputs: 1,
      minInputs: 2,
      maxInputs: 4,
      width: 92,
      height: 56,
      expression: "(A · B)'",
      defaultLabel: 'NAND'
    },
    NOR: {
      type: 'NOR',
      label: 'NOR',
      category: 'universal',
      description: 'Universal gate: outputs 1 only when all inputs are 0.',
      inputs: 2,
      outputs: 1,
      minInputs: 2,
      maxInputs: 4,
      width: 92,
      height: 56,
      expression: "(A + B)'",
      defaultLabel: 'NOR'
    },
    XOR: {
      type: 'XOR',
      label: 'XOR',
      category: 'universal',
      description: 'Outputs 1 when an odd number of inputs are 1.',
      inputs: 2,
      outputs: 1,
      minInputs: 2,
      maxInputs: 4,
      width: 92,
      height: 56,
      expression: 'A ⊕ B',
      defaultLabel: 'XOR'
    },
    XNOR: {
      type: 'XNOR',
      label: 'XNOR',
      category: 'universal',
      description: 'Equivalence gate: outputs 1 when inputs match (even parity).',
      inputs: 2,
      outputs: 1,
      minInputs: 2,
      maxInputs: 4,
      width: 96,
      height: 56,
      expression: "(A ⊕ B)'",
      defaultLabel: 'XNOR'
    }
  };

  const PALETTE_CATEGORIES = [
    { id: 'io', title: 'Input / Output', types: ['INPUT', 'CLOCK', 'OUTPUT', 'NOTE'] },
    { id: 'basic', title: 'Basic Gates', types: ['AND', 'OR', 'NOT', 'BUF'] },
    { id: 'universal', title: 'Universal & Derived', types: ['NAND', 'NOR', 'XOR', 'XNOR'] }
  ];

  const STORAGE_KEYS = {
    SLOTS: 'logiclab.slots.v1',
    AUTOSAVE: 'logiclab.autosave.v1',
    THEME: 'logiclab.theme.v1',
    PREFS: 'logiclab.prefs.v1'
  };

  const INPUT_LABEL_SEQUENCE = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
  const OUTPUT_LABEL_SEQUENCE = ['Y', 'Z', 'S', 'C', 'Q', 'W', 'F', 'P'];

  LogicLab.constants = {
    GRID_SIZE,
    MIN_ZOOM,
    MAX_ZOOM,
    ZOOM_STEP,
    MAX_TRUTH_TABLE_INPUTS,
    MAX_SIM_ITERATIONS,
    MAX_HISTORY_STEPS,
    SIGNAL,
    GATE_TYPES,
    PALETTE_CATEGORIES,
    STORAGE_KEYS,
    INPUT_LABEL_SEQUENCE,
    OUTPUT_LABEL_SEQUENCE
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.constants;
  }
})(typeof window !== 'undefined' ? window : globalThis);
