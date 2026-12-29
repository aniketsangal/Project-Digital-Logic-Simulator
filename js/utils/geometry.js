(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function snap(value, gridSize) {
    const size = gridSize || LogicLab.constants.GRID_SIZE;
    return Math.round(value / size) * size;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function getNodeSize(node) {
    const meta = LogicLab.constants.GATE_TYPES[node.type] || { width: 88, height: 56 };
    const inputCount = getNodeInputCount(node);
    const extraHeight = inputCount > 2 ? (inputCount - 2) * 18 : 0;
    return {
      width: node.width || meta.width,
      height: node.height || (meta.height + extraHeight)
    };
  }

  function getNodeInputCount(node) {
    const meta = LogicLab.constants.GATE_TYPES[node.type];
    if (!meta) return 0;
    if (typeof node.inputCount === 'number' && meta.minInputs) {
      return clamp(node.inputCount, meta.minInputs, meta.maxInputs);
    }
    return meta.inputs;
  }

  function getNodeOutputCount(node) {
    const meta = LogicLab.constants.GATE_TYPES[node.type];
    return meta ? meta.outputs : 0;
  }

  function getPinPosition(node, kind, index) {
    const { width, height } = getNodeSize(node);
    if (kind === 'out') {
      return {
        x: node.x + width,
        y: node.y + height / 2
      };
    }

    const count = Math.max(1, getNodeInputCount(node));
    const spacing = height / (count + 1);
    return {
      x: node.x,
      y: node.y + spacing * (index + 1)
    };
  }

  function computeBezierPath(p1, p2) {
    const dx = p2.x - p1.x;
    const absDx = Math.abs(dx);
    const offset = dx >= 0
      ? clamp(absDx * 0.5, 40, 140)
      : clamp(Math.max(80, Math.abs(p2.y - p1.y) * 0.6), 80, 180);
    const c1x = p1.x + offset;
    const c2x = p2.x - offset;
    return `M ${p1.x} ${p1.y} C ${c1x} ${p1.y}, ${c2x} ${p2.y}, ${p2.x} ${p2.y}`;
  }

  function computeOrthogonalPath(p1, p2) {
    const stub = 20;
    if (p2.x >= p1.x + stub * 2) {
      const midX = (p1.x + p2.x) / 2;
      return `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
    }
    const midY = p1.y === p2.y ? p1.y - 44 : (p1.y + p2.y) / 2;
    return [
      `M ${p1.x} ${p1.y}`,
      `L ${p1.x + stub} ${p1.y}`,
      `L ${p1.x + stub} ${midY}`,
      `L ${p2.x - stub} ${midY}`,
      `L ${p2.x - stub} ${p2.y}`,
      `L ${p2.x} ${p2.y}`
    ].join(' ');
  }

  function computeWirePath(p1, p2, style) {
    return style === 'orthogonal' ? computeOrthogonalPath(p1, p2) : computeBezierPath(p1, p2);
  }

  function rectFromPoints(a, b) {
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    return {
      x,
      y,
      width: Math.abs(b.x - a.x),
      height: Math.abs(b.y - a.y)
    };
  }

  function rectsIntersect(r1, r2) {
    return !(
      r2.x > r1.x + r1.width ||
      r2.x + r2.width < r1.x ||
      r2.y > r1.y + r1.height ||
      r2.y + r2.height < r1.y
    );
  }

  function computeBounds(nodes, padding) {
    const pad = typeof padding === 'number' ? padding : 60;
    if (!nodes.length) {
      return { x: 0, y: 0, width: 800, height: 500 };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const node of nodes) {
      const { width, height } = getNodeSize(node);
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x + width);
      maxY = Math.max(maxY, node.y + height);
    }
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(200, maxX - minX + pad * 2),
      height: Math.max(160, maxY - minY + pad * 2)
    };
  }

  LogicLab.utils.geometry = {
    snap,
    clamp,
    getNodeSize,
    getNodeInputCount,
    getNodeOutputCount,
    getPinPosition,
    computeBezierPath,
    computeOrthogonalPath,
    computeWirePath,
    rectFromPoints,
    rectsIntersect,
    computeBounds
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.utils.geometry;
  }
})(typeof window !== 'undefined' ? window : globalThis);
