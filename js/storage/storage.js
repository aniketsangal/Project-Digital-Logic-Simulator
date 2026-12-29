(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function safeStorage(store) {
    if (store) return store;
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (_) {
      return null;
    }
  }

  function listSlots(store) {
    const s = safeStorage(store);
    if (!s) return [];
    try {
      const raw = s.getItem(LogicLab.constants.STORAGE_KEYS.SLOTS);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.sort((a, b) => b.savedAt - a.savedAt) : [];
    } catch (_) {
      return [];
    }
  }

  function writeSlots(slots, store) {
    const s = safeStorage(store);
    if (!s) return false;
    s.setItem(LogicLab.constants.STORAGE_KEYS.SLOTS, JSON.stringify(slots));
    return true;
  }

  function saveSlot(name, circuit, store) {
    const slots = listSlots(store);
    const trimmed = String(name || circuit.name || 'Untitled Circuit').trim();
    const existingIdx = slots.findIndex((item) => item.name.toLowerCase() === trimmed.toLowerCase());
    const entry = {
      id: existingIdx >= 0 ? slots[existingIdx].id : LogicLab.utils.id.createId('slot'),
      name: trimmed,
      savedAt: Date.now(),
      nodeCount: circuit.nodes.length,
      wireCount: circuit.wires.length,
      data: LogicLab.storage.serializers.serializeCircuit({ ...circuit, name: trimmed })
    };

    if (existingIdx >= 0) {
      slots[existingIdx] = entry;
    } else {
      slots.unshift(entry);
    }

    writeSlots(slots, store);
    return entry;
  }

  function loadSlot(slotId, store) {
    const slot = listSlots(store).find((item) => item.id === slotId);
    if (!slot) throw new Error('Saved circuit not found.');
    return LogicLab.storage.serializers.deserializeCircuit(slot.data);
  }

  function deleteSlot(slotId, store) {
    const slots = listSlots(store).filter((item) => item.id !== slotId);
    return writeSlots(slots, store);
  }

  function saveAutosave(circuit, store) {
    const s = safeStorage(store);
    if (!s) return false;
    try {
      s.setItem(LogicLab.constants.STORAGE_KEYS.AUTOSAVE, LogicLab.storage.serializers.serializeCircuit(circuit));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadAutosave(store) {
    const s = safeStorage(store);
    if (!s) return null;
    try {
      const raw = s.getItem(LogicLab.constants.STORAGE_KEYS.AUTOSAVE);
      if (!raw) return null;
      return LogicLab.storage.serializers.deserializeCircuit(raw);
    } catch (_) {
      return null;
    }
  }

  function getTheme(store) {
    const s = safeStorage(store);
    if (!s) return 'dark';
    return s.getItem(LogicLab.constants.STORAGE_KEYS.THEME) || 'dark';
  }

  function setTheme(theme, store) {
    const s = safeStorage(store);
    if (!s) return;
    s.setItem(LogicLab.constants.STORAGE_KEYS.THEME, theme);
  }

  LogicLab.storage.manager = {
    listSlots,
    saveSlot,
    loadSlot,
    deleteSlot,
    saveAutosave,
    loadAutosave,
    getTheme,
    setTheme
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.storage.manager;
  }
})(typeof window !== 'undefined' ? window : globalThis);
