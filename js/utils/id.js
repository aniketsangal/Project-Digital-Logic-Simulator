(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;
  let counter = 0;

  function createId(prefix) {
    counter += 1;
    const rand = Math.random().toString(36).slice(2, 6);
    return `${prefix || 'id'}_${Date.now().toString(36)}_${counter}_${rand}`;
  }

  function resetCounter() {
    counter = 0;
  }

  function nextAvailableLabel(nodes, type) {
    const seq = type === 'OUTPUT'
      ? LogicLab.constants.OUTPUT_LABEL_SEQUENCE
      : LogicLab.constants.INPUT_LABEL_SEQUENCE;

    const existing = new Set(
      nodes
        .filter((n) => n.type === type || (type === 'INPUT' && n.type === 'CLOCK'))
        .map((n) => String(n.label || '').trim())
    );

    if (type === 'CLOCK') {
      if (!existing.has('CLK')) return 'CLK';
      let i = 1;
      while (existing.has(`CLK${i}`)) i += 1;
      return `CLK${i}`;
    }

    for (const candidate of seq) {
      if (!existing.has(candidate)) return candidate;
    }

    let idx = 1;
    const base = type === 'OUTPUT' ? 'Y' : 'X';
    while (existing.has(`${base}${idx}`)) idx += 1;
    return `${base}${idx}`;
  }

  LogicLab.utils.id = {
    createId,
    resetCounter,
    nextAvailableLabel
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.utils.id;
  }
})(typeof window !== 'undefined' ? window : globalThis);
