export const TOOLBAR_DOCKS = Object.freeze([
  "bottom-center",
  "bottom-left",
  "bottom-right",
  "top-center",
  "top-left",
  "top-right",
]);

export const DEFAULT_SETTINGS = Object.freeze({
  theme: "dark",
  lang: "auto",
  dock: "bottom-center",
  drawDock: "top-center",
  hideToolbar: false,
  capturePreset: "balanced",
  viewportPresets: [390, 768, 1280, 1440],
  hotkeys: {
    comment: "c",
    adjust: "v",
    draw: "d",
    group: "g",
    ruler: "r",
    audit: "a",
    ledger: "l",
    hidePins: "h",
    escape: "Escape",
  },
  tourSeen: false,
});

const LEGACY_DRAW_DOCK_MAP = Object.freeze({
  left: "top-left",
  top: "top-center",
  right: "top-right",
  bottom: "bottom-center",
});

function stripDockPrefix(value) {
  if (typeof value !== "string") return "";
  return value.startsWith("dock-") ? value.slice(5) : value;
}

export function normalizeViewportPresets(list) {
  const fallback = [390, 768, 1280, 1440];
  if (!Array.isArray(list)) return [...fallback];
  const nums = list
    .map((v) => Math.round(Number(v)))
    .filter((v) => Number.isFinite(v) && v >= 320 && v <= 2560);
  const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
  return unique.length ? unique : [...fallback];
}

export function normalizeToolbarDock(dock) {
  const clean = stripDockPrefix(dock);
  return TOOLBAR_DOCKS.includes(clean) ? clean : DEFAULT_SETTINGS.dock;
}

export function normalizeDrawDock(dock) {
  const clean = stripDockPrefix(dock);
  if (TOOLBAR_DOCKS.includes(clean)) return clean;
  if (Object.prototype.hasOwnProperty.call(LEGACY_DRAW_DOCK_MAP, clean)) {
    return LEGACY_DRAW_DOCK_MAP[clean];
  }
  return DEFAULT_SETTINGS.drawDock;
}

export function normalizeTheme(theme) {
  if (theme === "light" || theme === "hc" || theme === "dark") return theme;
  if (theme === "high-contrast" || theme === "contrast") return "hc";
  return DEFAULT_SETTINGS.theme;
}

export function isOverlaySuspended(state) {
  if (!state) return false;
  return Boolean(state.minimized || state.tourOpen);
}

function mergeNormalizedSettings(base, patch = {}) {
  const src = patch && typeof patch === "object" ? patch : {};
  const merged = {
    ...base,
    ...src,
    hotkeys: {
      ...base.hotkeys,
      ...(src.keys || {}),
      ...(src.hotkeys || {}),
    },
  };
  merged.theme = normalizeTheme(merged.theme);
  const rawDock = src.dock !== undefined ? src.dock : src.toolbarDock !== undefined ? src.toolbarDock : merged.dock;
  merged.dock = normalizeToolbarDock(rawDock);
  const rawDrawDock = src.drawDock !== undefined ? src.drawDock : merged.drawDock;
  merged.drawDock = normalizeDrawDock(rawDrawDock);
  merged.hideToolbar = typeof merged.hideToolbar === "boolean" ? merged.hideToolbar : false;
  if (src.tourDone !== undefined && src.tourSeen === undefined) {
    merged.tourSeen = Boolean(src.tourDone);
  }
  merged.viewportPresets = normalizeViewportPresets(merged.viewportPresets);
  return merged;
}

export function hasPreloadedSettings(cfg) {
  if (!cfg || typeof cfg !== "object") return false;
  const s = cfg.settings;
  return Boolean(s && typeof s === "object" && Object.keys(s).length > 0);
}

export function normalizeSettingsPatch(base, patch = {}) {
  return mergeNormalizedSettings(base || DEFAULT_SETTINGS, patch);
}

export function settingsEqual(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    a.theme !== b.theme ||
    a.lang !== b.lang ||
    a.dock !== b.dock ||
    a.drawDock !== b.drawDock ||
    Boolean(a.hideToolbar) !== Boolean(b.hideToolbar) ||
    a.capturePreset !== b.capturePreset ||
    Boolean(a.tourSeen) !== Boolean(b.tourSeen)
  ) {
    return false;
  }
  const ap = Array.isArray(a.viewportPresets) ? a.viewportPresets : [];
  const bp = Array.isArray(b.viewportPresets) ? b.viewportPresets : [];
  if (ap.length !== bp.length || ap.some((v, i) => v !== bp[i])) return false;
  const ah = a.hotkeys || {};
  const bh = b.hotkeys || {};
  const keys = new Set([...Object.keys(ah), ...Object.keys(bh)]);
  for (const k of keys) {
    if (ah[k] !== bh[k]) return false;
  }
  return true;
}

export function createStore(initial = {}) {
  const mergedSettings = mergeNormalizedSettings(DEFAULT_SETTINGS, initial.settings || {});
  const initialMinimized =
    initial.minimized !== undefined ? Boolean(initial.minimized) : Boolean(mergedSettings.hideToolbar);

  let state = {
    mode: "idle", // idle | comment | adjust | group | draw | audit
    rulerOn: false,
    altMeasure: false,
    pinsHidden: false,
    minimized: initialMinimized,
    tourOpen: false,
    ledgerOpen: false,
    ledgerFilter: "all", // all | open | resolved
    viewportMenuOpen: false,
    viewportWidth: null,
    spotlightPinId: null,
    selectedPinId: null,
    hoveredPinId: null,
    auditFilter: "all",
    auditScanning: false,
    auditProgress: 0,
    auditFindings: [],
    groupSelection: [],
    pins: Array.isArray(initial.pins) ? initial.pins : [],
    settings: mergedSettings,
    toasts: [],
    ...initial,
    minimized: initialMinimized,
    settings: mergedSettings,
  };

  const listeners = new Set();

  function emit(changedKeys) {
    for (const fn of listeners) {
      try {
        fn(state, changedKeys);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  return {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setState(patch) {
      const next = typeof patch === "function" ? patch(state) : patch;
      if (!next || typeof next !== "object") return state;
      const changed = [];
      for (const key of Object.keys(next)) {
        if (state[key] !== next[key]) changed.push(key);
      }
      if (!changed.length) return state;
      state = { ...state, ...next };
      emit(changed);
      return state;
    },
    updateSettings(patch) {
      const merged = mergeNormalizedSettings(state.settings, patch);
      state = { ...state, settings: merged };
      emit(["settings"]);
      return merged;
    },
    upsertPin(pin) {
      const idx = state.pins.findIndex((p) => p.id === pin.id);
      const nextPins = [...state.pins];
      if (idx === -1) {
        nextPins.push(pin);
      } else {
        nextPins[idx] = { ...nextPins[idx], ...pin };
      }
      state = { ...state, pins: nextPins };
      emit(["pins"]);
      return pin;
    },
    removePin(id) {
      const idx = state.pins.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const removed = state.pins[idx];
      const nextPins = state.pins.filter((p) => p.id !== id);
      const nextSelected = state.selectedPinId === id ? null : state.selectedPinId;
      const nextSpot = state.spotlightPinId === id ? null : state.spotlightPinId;
      state = { ...state, pins: nextPins, selectedPinId: nextSelected, spotlightPinId: nextSpot };
      emit(["pins", "selectedPinId", "spotlightPinId"]);
      return { pin: removed, index: idx };
    },
    restorePin(pin, index) {
      if (!pin || state.pins.some((p) => p.id === pin.id)) return;
      const nextPins = [...state.pins];
      const at = Number.isFinite(index) ? Math.max(0, Math.min(nextPins.length, index)) : nextPins.length;
      nextPins.splice(at, 0, pin);
      state = { ...state, pins: nextPins };
      emit(["pins"]);
    },
    resetTransient() {
      state = {
        ...state,
        mode: "idle",
        selectedPinId: null,
        spotlightPinId: null,
        viewportMenuOpen: false,
        groupSelection: [],
      };
      emit(["mode", "selectedPinId", "spotlightPinId", "viewportMenuOpen", "groupSelection"]);
    },
  };
}
