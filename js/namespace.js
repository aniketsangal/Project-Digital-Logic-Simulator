(function (root) {
  'use strict';

  const LogicLab = root.LogicLab || (root.LogicLab = {});

  LogicLab.utils = LogicLab.utils || {};
  LogicLab.core = LogicLab.core || {};
  LogicLab.storage = LogicLab.storage || {};
  LogicLab.presets = LogicLab.presets || {};
  LogicLab.svg = LogicLab.svg || {};
  LogicLab.ui = LogicLab.ui || {};

  class EventBus {
    constructor() {
      this._listeners = new Map();
    }

    on(event, handler) {
      if (!this._listeners.has(event)) {
        this._listeners.set(event, new Set());
      }
      this._listeners.get(event).add(handler);
      return () => this.off(event, handler);
    }

    once(event, handler) {
      const off = this.on(event, (payload) => {
        off();
        handler(payload);
      });
      return off;
    }

    off(event, handler) {
      const set = this._listeners.get(event);
      if (set) {
        set.delete(handler);
        if (set.size === 0) {
          this._listeners.delete(event);
        }
      }
    }

    emit(event, payload) {
      const set = this._listeners.get(event);
      if (!set) return;
      for (const handler of Array.from(set)) {
        handler(payload);
      }
    }

    clear() {
      this._listeners.clear();
    }
  }

  LogicLab.EventBus = EventBus;
  LogicLab.bus = LogicLab.bus || new EventBus();
  LogicLab.VERSION = '1.0.0';

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab;
  }
})(typeof window !== 'undefined' ? window : globalThis);
