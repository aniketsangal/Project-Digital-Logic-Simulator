(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function buildIncomingMap(circuit) {
    const incoming = new Map();
    for (const node of circuit.nodes) {
      incoming.set(node.id, new Map());
    }
    for (const wire of circuit.wires) {
      const targetMap = incoming.get(wire.to);
      if (targetMap) {
        targetMap.set(wire.toPin, wire);
      }
    }
    return incoming;
  }

  function topologicalOrder(circuit) {
    const inDegree = new Map();
    const adj = new Map();
    for (const node of circuit.nodes) {
      inDegree.set(node.id, 0);
      adj.set(node.id, []);
    }
    for (const wire of circuit.wires) {
      if (!inDegree.has(wire.to) || !adj.has(wire.from)) continue;
      adj.get(wire.from).push(wire.to);
      inDegree.set(wire.to, inDegree.get(wire.to) + 1);
    }

    const queue = [];
    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) queue.push(id);
    }

    const order = [];
    while (queue.length) {
      const current = queue.shift();
      order.push(current);
      for (const next of adj.get(current) || []) {
        const deg = inDegree.get(next) - 1;
        inDegree.set(next, deg);
        if (deg === 0) queue.push(next);
      }
    }

    return {
      order,
      hasCycle: order.length < circuit.nodes.length
    };
  }

  function simulate(circuit, options) {
    const opts = options || {};
    const prevValues = opts.previousValues || new Map();
    const maxIter = opts.maxIterations || LogicLab.constants.MAX_SIM_ITERATIONS;
    const evaluateGate = LogicLab.core.gates.evaluateGate;
    const getNodeInputCount = LogicLab.utils.geometry.getNodeInputCount;

    const nodeMap = new Map(circuit.nodes.map((n) => [n.id, n]));
    const incoming = buildIncomingMap(circuit);
    const { order, hasCycle } = topologicalOrder(circuit);

    const values = new Map();
    const inputPinValues = new Map();

    // Seed initial values (retain previous values for feedback loops such as SR Latch)
    for (const node of circuit.nodes) {
      if (node.type === 'INPUT' || node.type === 'CLOCK') {
        values.set(node.id, node.value ? 1 : 0);
      } else if (prevValues.has(node.id)) {
        values.set(node.id, prevValues.get(node.id));
      } else {
        values.set(node.id, null);
      }
    }

    const evalList = hasCycle ? circuit.nodes.map((n) => n.id) : order;
    let iterations = 0;
    let stabilized = false;

    for (let iter = 0; iter < (hasCycle ? maxIter : 1); iter += 1) {
      iterations = iter + 1;
      let changed = false;

      for (const nodeId of evalList) {
        const node = nodeMap.get(nodeId);
        if (!node || node.type === 'NOTE') continue;

        if (node.type === 'INPUT' || node.type === 'CLOCK') {
          const v = node.value ? 1 : 0;
          if (values.get(node.id) !== v) {
            values.set(node.id, v);
            changed = true;
          }
          continue;
        }

        const inCount = getNodeInputCount(node);
        const pinMap = incoming.get(node.id);
        const pinVals = [];
        for (let p = 0; p < inCount; p += 1) {
          const wire = pinMap.get(p);
          const v = wire ? (values.has(wire.from) ? values.get(wire.from) : null) : null;
          pinVals.push(v);
        }
        inputPinValues.set(node.id, pinVals);

        const nextVal = evaluateGate(node.type, pinVals, node.value);
        if (values.get(node.id) !== nextVal) {
          values.set(node.id, nextVal);
          changed = true;
        }
      }

      if (!changed) {
        stabilized = true;
        break;
      }
    }

    if (!hasCycle) stabilized = true;

    const wireValues = new Map();
    for (const wire of circuit.wires) {
      wireValues.set(wire.id, values.has(wire.from) ? values.get(wire.from) : null);
    }

    // Compute logic depth (longest path from inputs to any output)
    const depths = new Map();
    for (const id of order) {
      const pinMap = incoming.get(id);
      let maxPrev = 0;
      for (const wire of pinMap.values()) {
        maxPrev = Math.max(maxPrev, depths.get(wire.from) || 0);
      }
      depths.set(id, maxPrev + 1);
    }
    let logicDepth = 0;
    for (const node of circuit.nodes) {
      if (node.type === 'OUTPUT') {
        logicDepth = Math.max(logicDepth, Math.max(0, (depths.get(node.id) || 1) - 1));
      }
    }

    return {
      nodeValues: values,
      inputPinValues,
      wireValues,
      hasCycle,
      oscillating: hasCycle && !stabilized,
      iterations,
      logicDepth,
      propagationNs: logicDepth * 10,
      timestamp: Date.now()
    };
  }

  function stepClocks(circuit) {
    let toggled = 0;
    for (const node of circuit.nodes) {
      if (node.type === 'CLOCK') {
        node.value = node.value ? 0 : 1;
        toggled += 1;
      }
    }
    return toggled;
  }

  function evaluateWithInputs(circuit, inputAssignment) {
    const cloned = LogicLab.core.graph.cloneCircuit(circuit);
    for (const node of cloned.nodes) {
      if (node.type === 'INPUT' || node.type === 'CLOCK') {
        if (Object.prototype.hasOwnProperty.call(inputAssignment, node.id)) {
          node.value = inputAssignment[node.id] ? 1 : 0;
        }
      }
    }
    return simulate(cloned, { maxIterations: 24 });
  }

  LogicLab.core.simulator = {
    topologicalOrder,
    simulate,
    stepClocks,
    evaluateWithInputs
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.simulator;
  }
})(typeof window !== 'undefined' ? window : globalThis);
