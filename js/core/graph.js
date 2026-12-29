(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function createCircuit(name) {
    return {
      version: 1,
      name: name || 'Untitled Circuit',
      nodes: [],
      wires: [],
      meta: {
        createdAt: Date.now(),
        updatedAt: Date.now(),
        description: ''
      }
    };
  }

  function cloneCircuit(circuit) {
    return {
      version: circuit.version || 1,
      name: circuit.name || 'Untitled Circuit',
      nodes: (circuit.nodes || []).map((n) => ({ ...n })),
      wires: (circuit.wires || []).map((w) => ({ ...w })),
      meta: { ...(circuit.meta || {}) }
    };
  }

  function findNode(circuit, nodeId) {
    return circuit.nodes.find((n) => n.id === nodeId) || null;
  }

  function findWire(circuit, wireId) {
    return circuit.wires.find((w) => w.id === wireId) || null;
  }

  function addNode(circuit, type, x, y, options) {
    const meta = LogicLab.constants.GATE_TYPES[type];
    if (!meta) {
      throw new Error(`Unknown component type: ${type}`);
    }
    const opts = options || {};
    const autoLabel =
      type === 'INPUT' || type === 'OUTPUT' || type === 'CLOCK'
        ? LogicLab.utils.id.nextAvailableLabel(circuit.nodes, type)
        : meta.defaultLabel;

    const node = {
      id: opts.id || LogicLab.utils.id.createId(type.toLowerCase()),
      type,
      x: Math.round(x),
      y: Math.round(y),
      label: opts.label !== undefined ? String(opts.label) : autoLabel,
      value: opts.value ? 1 : 0,
      inputCount: opts.inputCount || meta.inputs
    };

    if (opts.note !== undefined) node.note = opts.note;
    if (opts.width) node.width = opts.width;
    if (opts.height) node.height = opts.height;

    circuit.nodes.push(node);
    touchCircuit(circuit);
    return node;
  }

  function removeNode(circuit, nodeId) {
    const idx = circuit.nodes.findIndex((n) => n.id === nodeId);
    if (idx === -1) return false;
    circuit.nodes.splice(idx, 1);
    circuit.wires = circuit.wires.filter((w) => w.from !== nodeId && w.to !== nodeId);
    touchCircuit(circuit);
    return true;
  }

  function removeNodes(circuit, nodeIds) {
    const set = new Set(nodeIds);
    const before = circuit.nodes.length;
    circuit.nodes = circuit.nodes.filter((n) => !set.has(n.id));
    circuit.wires = circuit.wires.filter((w) => !set.has(w.from) && !set.has(w.to));
    if (circuit.nodes.length !== before) {
      touchCircuit(circuit);
      return true;
    }
    return false;
  }

  function updateNode(circuit, nodeId, patch) {
    const node = findNode(circuit, nodeId);
    if (!node) return null;
    Object.assign(node, patch);
    // If inputCount shrunk, prune wires targeting removed pins
    const maxInputs = LogicLab.utils.geometry.getNodeInputCount(node);
    circuit.wires = circuit.wires.filter((w) => w.to !== nodeId || w.toPin < maxInputs);
    touchCircuit(circuit);
    return node;
  }

  function addWire(circuit, fromId, fromPin, toId, toPin) {
    if (fromId === toId) {
      return { error: 'A gate cannot connect directly to itself.' };
    }
    const source = findNode(circuit, fromId);
    const target = findNode(circuit, toId);
    if (!source || !target) {
      return { error: 'Invalid source or target component.' };
    }
    const outCount = LogicLab.utils.geometry.getNodeOutputCount(source);
    const inCount = LogicLab.utils.geometry.getNodeInputCount(target);
    if (outCount <= 0) {
      return { error: 'Source component has no output pin.' };
    }
    if (toPin < 0 || toPin >= inCount) {
      return { error: 'Target input pin index is out of range.' };
    }

    // Check duplicate exact wire
    const exists = circuit.wires.some(
      (w) => w.from === fromId && w.fromPin === (fromPin || 0) && w.to === toId && w.toPin === toPin
    );
    if (exists) {
      return { error: 'Wire already exists.' };
    }

    // Replace existing driver on the same input pin
    circuit.wires = circuit.wires.filter((w) => !(w.to === toId && w.toPin === toPin));

    const wire = {
      id: LogicLab.utils.id.createId('wire'),
      from: fromId,
      fromPin: fromPin || 0,
      to: toId,
      toPin
    };

    circuit.wires.push(wire);
    touchCircuit(circuit);
    return { wire };
  }

  function removeWire(circuit, wireId) {
    const idx = circuit.wires.findIndex((w) => w.id === wireId);
    if (idx === -1) return false;
    circuit.wires.splice(idx, 1);
    touchCircuit(circuit);
    return true;
  }

  function duplicateSelection(circuit, nodeIds, offset) {
    const dx = offset || 40;
    const dy = offset || 40;
    const idSet = new Set(nodeIds);
    const idMap = new Map();
    const newNodes = [];

    for (const node of circuit.nodes) {
      if (!idSet.has(node.id)) continue;
      const copy = addNode(circuit, node.type, node.x + dx, node.y + dy, {
        label: node.type === 'INPUT' || node.type === 'OUTPUT' || node.type === 'CLOCK'
          ? undefined
          : node.label,
        value: node.value,
        inputCount: node.inputCount,
        note: node.note
      });
      idMap.set(node.id, copy.id);
      newNodes.push(copy);
    }

    for (const wire of circuit.wires) {
      if (idMap.has(wire.from) && idMap.has(wire.to)) {
        addWire(circuit, idMap.get(wire.from), wire.fromPin, idMap.get(wire.to), wire.toPin);
      }
    }

    touchCircuit(circuit);
    return newNodes;
  }

  function validateCircuit(circuit) {
    const errors = [];
    const warnings = [];
    const nodeIds = new Set();

    if (!circuit || !Array.isArray(circuit.nodes) || !Array.isArray(circuit.wires)) {
      return { valid: false, errors: ['Circuit must include nodes and wires arrays.'], warnings };
    }

    for (const node of circuit.nodes) {
      if (!node.id || nodeIds.has(node.id)) {
        errors.push(`Duplicate or missing node id: ${node.id}`);
      }
      nodeIds.add(node.id);
      if (!LogicLab.constants.GATE_TYPES[node.type]) {
        errors.push(`Unsupported node type: ${node.type}`);
      }
    }

    const usedPins = new Set();
    for (const wire of circuit.wires) {
      if (!nodeIds.has(wire.from) || !nodeIds.has(wire.to)) {
        errors.push(`Wire ${wire.id} references missing node.`);
        continue;
      }
      const pinKey = `${wire.to}:${wire.toPin}`;
      if (usedPins.has(pinKey)) {
        warnings.push(`Multiple wires target input pin ${pinKey}.`);
      }
      usedPins.add(pinKey);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  function getOrderedInputs(circuit) {
    return circuit.nodes
      .filter((n) => n.type === 'INPUT' || n.type === 'CLOCK')
      .slice()
      .sort((a, b) => (a.y - b.y) || (a.x - b.x) || String(a.label).localeCompare(String(b.label)));
  }

  function getOrderedOutputs(circuit) {
    return circuit.nodes
      .filter((n) => n.type === 'OUTPUT')
      .slice()
      .sort((a, b) => (a.y - b.y) || (a.x - b.x) || String(a.label).localeCompare(String(b.label)));
  }

  function touchCircuit(circuit) {
    if (!circuit.meta) circuit.meta = {};
    circuit.meta.updatedAt = Date.now();
  }

  LogicLab.core.graph = {
    createCircuit,
    cloneCircuit,
    findNode,
    findWire,
    addNode,
    removeNode,
    removeNodes,
    updateNode,
    addWire,
    removeWire,
    duplicateSelection,
    validateCircuit,
    getOrderedInputs,
    getOrderedOutputs
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.graph;
  }
})(typeof window !== 'undefined' ? window : globalThis);
