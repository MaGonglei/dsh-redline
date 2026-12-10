import { OVERLAY_HOST_ID, isOverlayNode, locate, cssPath, quickLabel, captureViewport } from "./core/dom.js";
import { hotkeyMatches, isEditableEventTarget } from "./core/hotkeys.js";
import { createTranslator, resolveUiLanguage } from "./core/i18n.js";
import { captureElementCrop, captureViewportWithSketch, pickPointAt, releasePinShots } from "./core/capture.js";
import { applyAuditFixLive } from "./core/color-a11y.js";
import {
  createStore,
  isOverlaySuspended,
  hasPreloadedSettings,
  normalizeSettingsPatch,
  settingsEqual,
} from "./core/store.js";
import { createFrameScheduler } from "./core/raf.js";
import { createToastManager, createTour } from "./ui/tour-toasts.js";
import { createReticle } from "./ui/reticle.js";
import { createDock } from "./ui/dock.js";
import { createPinsLayer } from "./ui/pins.js";
import { createPinLedger } from "./ui/pin-ledger.js";
import { createComposer } from "./ui/composer.js";
import { createPinInspector } from "./ui/pin-inspector.js";
import { createStyleInspector } from "./ui/style-inspector.js";
import { createAuditDrawer } from "./ui/audit-drawer.js";
import { createDrawStudio } from "./ui/draw-studio.js";

const THEMES = ["dark", "light", "hc"];

function createBridgeClient() {
  return {
    async send(type, payload) {
      try {
        if (window.__LR_BRIDGE__ && typeof window.__LR_BRIDGE__.send === "function") {
          return await window.__LR_BRIDGE__.send(type, payload);
        }
      } catch {
      }
      return null;
    },
  };
}

export function bootRedlineOverlay({ cssText = "", locales = {} } = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  if (window.__LR_LOADED__) return null;
  window.__LR_LOADED__ = true;

  const cfg = window.__LR__ || {};
  const bridge = createBridgeClient();

  const initialLang = resolveUiLanguage(cfg.settings?.lang || "auto", navigator.language);
  const t = createTranslator(locales, initialLang);

  const store = createStore({
    settings: cfg.settings || {},
    pins: [],
  });

  let host = document.getElementById(OVERLAY_HOST_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = OVERLAY_HOST_ID;
    document.documentElement.appendChild(host);
  }
  const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
  const styleEl = document.createElement("style");
  styleEl.textContent = cssText;
  shadow.appendChild(styleEl);

  const root = document.createElement("div");
  root.id = "rl-root";
  root.dataset.theme = store.getState().settings.theme;
  const preloadedSettings = hasPreloadedSettings(cfg);
  let revealTimer = 0;
  function revealRoot() {
    if (revealTimer) {
      clearTimeout(revealTimer);
      revealTimer = 0;
    }
    if (root.style.visibility === "hidden") {
      root.style.visibility = "";
    }
  }
  if (!preloadedSettings && window.__LR_BRIDGE__) {
    root.style.visibility = "hidden";
    revealTimer = window.setTimeout(revealRoot, 180);
  }
  shadow.appendChild(root);

  let pinSeq = 1;
  let lastHoverEl = null;
  let lockedRefEl = null;
  const hoverScheduler = createFrameScheduler(updateHover, 60);
  let lastPointer = { x: 0, y: 0 };

  const toasts = createToastManager(root);
  const reticle = createReticle(root);

  function syncTheme() {
    root.dataset.theme = store.getState().settings.theme;
  }

  function persistSettings(patch) {
    const next = store.updateSettings(patch);
    syncTheme();
    bridge.send("settings.update", {
      ...next,
      toolbarDock: `dock-${next.dock}`,
      drawDock: `dock-${next.drawDock}`,
      theme: next.theme === "hc" ? "contrast" : next.theme,
      tourDone: Boolean(next.tourSeen),
    });
  }

  function persistAnnotations(pinsOverride, { cleared = false } = {}) {
    const pins = pinsOverride || store.getState().pins;
    const payload = {
      pageUrl: cfg.pageUrl || window.location.href,
      viewport: captureViewport(),
      cleared: cleared && pins.length === 0,
      annotations: pins.map((p) => ({
        id: p.id,
        index: p.index,
        kind: p.kind,
        selector: p.selector,
        selectors: p.selectors,
        label: p.label,
        component: p.component,
        pseudo: p.pseudo,
        comment: p.comment,
        changes: p.changes,
        edits: p.edits,
        resolved: Boolean(p.resolved),
        relX: p.relX,
        relY: p.relY,
        pageX: p.pageX,
        pageY: p.pageY,
        screenshot: p.screenshot || p.attachment || null,
        createdAt: p.createdAt,
      })),
    };
    return bridge.send("annotations.submit", payload);
  }

  function nextPinIndex() {
    let max = 0;
    for (const p of store.getState().pins) {
      if (p.kind === "draw") continue;
      max = Math.max(max, p.index || 0);
    }
    return max + 1;
  }

  async function addPinFromDraft(draft) {
    const id = `pin_${Date.now()}_${pinSeq++}`;
    const index = nextPinIndex();
    const pin = {
      id,
      index,
      kind: draft.kind || "comment",
      tag: typeof draft.tag === "string" ? draft.tag : undefined,
      selector: draft.selector,
      selectors: draft.selectors || [draft.selector],
      label: draft.label,
      component: draft.component || null,
      pseudo: draft.pseudo || "",
      comment: draft.comment || "",
      changes: draft.changes || [],
      edits: draft.edits || {},
      attachment: draft.attachment || null,
      thumb: draft.thumb || null,
      screenshot: draft.attachment || null,
      resolved: false,
      relX: draft.relX ?? 0.92,
      relY: draft.relY ?? 0.14,
      pageX: draft.pageX ?? 0,
      pageY: draft.pageY ?? 0,
      createdAt: new Date().toISOString(),
    };

    store.upsertPin(pin);
    ensureDeliveredPoll();
    if (!draft.silentToast) {
      toasts.show(t("pinSaved", "Pin #{n} sent to agent", { n: index }));
    }

    if (!pin.screenshot && draft.target) {
      const shot = await captureElementCrop(draft.target, {
        apiBase: cfg.apiBase || "",
        preset: store.getState().settings.capturePreset,
      });
      if (shot) {
        store.upsertPin({ id, screenshot: shot.dataUrl, thumb: shot.thumbUrl });
      }
    }

    await persistAnnotations();
    return pin;
  }

  function applyViewportWidth(width) {
    store.setState({ viewportWidth: width });
    if (width) {
      host.setAttribute("data-lr-viewport", String(width));
      document.documentElement.style.maxWidth = `${width}px`;
      document.documentElement.style.marginInline = "auto";
      document.documentElement.style.boxShadow = "0 0 0 1px rgba(225, 29, 46, 0.35)";
    } else {
      host.removeAttribute("data-lr-viewport");
      document.documentElement.style.maxWidth = "";
      document.documentElement.style.marginInline = "";
      document.documentElement.style.boxShadow = "";
    }
  }

  const composer = createComposer(root, {
    t,
    lang: () => t.getLang(),
    onSubmit: async (payload) => {
      store.setState({ mode: "idle", groupSelection: [] });
      reticle.renderGroupSelection([]);
      reticle.hide();
      await addPinFromDraft(payload);
    },
    onCancel: () => {
      reticle.hide();
    },
  });

  const styleInspector = createStyleInspector(root, {
    t,
    onToast: (msg) => toasts.show(msg),
    onConfirm: async (payload) => {
      store.setState({ mode: "idle" });
      reticle.hide();
      await addPinFromDraft(payload);
    },
    onCancel: () => {
      reticle.hide();
    },
  });

  const liveFixReverts = new Map();

  function previewAuditFix(target, finding) {
    if (!target || !finding || !finding.fix) return () => {};
    return applyAuditFixLive(target, finding.fix).revert;
  }

  async function commitAuditFix(target, finding) {
    if (!target || !finding || !finding.fix) return null;
    const applied = applyAuditFixLive(target, finding.fix);
    const { prop, after, summary } = finding.fix;

    reticle.hide();
    if (typeof target.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    reticle.pulseElement(target, "fix");
    setTimeout(() => reticle.pulseElement(target, "fix"), 300);

    const rect = target.getBoundingClientRect();
    const pin = await addPinFromDraft({
      kind: "style",
      target,
      selector: cssPath(target),
      label: quickLabel(target),
      comment: t("auditLiveFixComment", "A11y live fix ({check}): {detail}", {
        check: finding.check || prop,
        detail: summary || `${prop} → ${after}`,
      }),
      changes: applied.changes,
      edits: applied.edits,
      silentToast: true,
      relX: 0.92,
      relY: 0.14,
      pageX: Math.round(rect.right + (window.scrollX || 0)),
      pageY: Math.round(rect.top + (window.scrollY || 0)),
    });

    if (pin && pin.id) {
      liveFixReverts.set(pin.id, { target, fix: finding.fix, revert: applied.revert });
      toasts.show(t("liveFixApplied", "Live fix applied ({prop}) · Pin #{n}", { prop, n: pin.index }), {
        actionLabel: t("undo", "Undo"),
        action: () => {
          applied.revert();
          liveFixReverts.delete(pin.id);
          store.removePin(pin.id);
          persistAnnotations(undefined, { cleared: true });
          if (store.getState().mode === "audit") auditDrawer.runScan();
        },
      });
    }
    return pin;
  }

  const actions = {
    toggleMode(nextMode) {
      composer.close();
      styleInspector.close(true);
      pinInspector.close();
      const cur = store.getState().mode;
      const mode = cur === nextMode ? "idle" : nextMode;
      store.setState({
        mode,
        selectedPinId: null,
        spotlightPinId: null,
        viewportMenuOpen: false,
        ledgerOpen: mode === "audit" ? false : store.getState().ledgerOpen,
        groupSelection: [],
      });
      reticle.renderGroupSelection([]);
      reticle.hide();
    },
    exitMode() {
      composer.close();
      styleInspector.close(true);
      pinInspector.close();
      store.setState({
        mode: "idle",
        rulerOn: false,
        selectedPinId: null,
        spotlightPinId: null,
        viewportMenuOpen: false,
        groupSelection: [],
      });
      reticle.renderGroupSelection([]);
      reticle.hide();
    },
    toggleRuler() {
      const next = !store.getState().rulerOn;
      store.setState({ rulerOn: next });
      if (!next) reticle.hide();
    },
    toggleLedger() {
      const st = store.getState();
      const next = !st.ledgerOpen;
      store.setState({
        ledgerOpen: next,
        mode: next && st.mode === "audit" ? "idle" : st.mode,
      });
    },
    togglePinsHidden() {
      store.setState({ pinsHidden: !store.getState().pinsHidden });
    },
    setMinimized(val) {
      if (val) {
        composer.close();
        styleInspector.close(true);
        pinInspector.close();
        reticle.hide();
      }
      store.setState({ minimized: Boolean(val), viewportMenuOpen: false });
    },
    setDock(dock) {
      persistSettings({ dock });
    },
    setDrawDock(drawDock) {
      persistSettings({ drawDock });
    },
    setViewport(width) {
      applyViewportWidth(width);
    },
    cycleTheme() {
      const cur = store.getState().settings.theme;
      const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
      persistSettings({ theme: next });
      const names = {
        dark: t("themeNameDark", "Obsidian Studio"),
        light: t("themeNameLight", "Alabaster Paper"),
        hc: t("themeNameHc", "High Contrast AAA"),
      };
      toasts.show(t("themeChanged", "Theme: {name}", { name: names[next] }));
    },
    confirmGroup() {
      const list = store.getState().groupSelection;
      if (list.length < 2) return;
      composer.open({ target: list[0], groupElements: list });
    },
    selectPin(id) {
      composer.close();
      styleInspector.close(true);
      store.setState({ selectedPinId: id });
      pinInspector.open(id);
    },
    jumpToPin(id) {
      const pin = store.getState().pins.find((p) => p.id === id);
      if (!pin) return;
      const target = pin.selector ? locate(pin.selector) : null;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        reticle.pulseElement(target);
      }
      actions.selectPin(id);
    },
    reanchorPin(id, patch) {
      store.upsertPin({ id, ...patch });
      persistAnnotations();
    },
    updatePinComment(id, comment) {
      store.upsertPin({ id, comment });
      persistAnnotations();
    },
    toggleResolvePin(id) {
      const pin = store.getState().pins.find((p) => p.id === id);
      if (!pin) return;
      store.upsertPin({ id, resolved: !pin.resolved });
      persistAnnotations();
    },
    toggleSpotlight(id) {
      const cur = store.getState().spotlightPinId;
      store.setState({ spotlightPinId: cur === id ? null : id });
    },
    duplicatePin(id) {
      const orig = store.getState().pins.find((p) => p.id === id);
      if (!orig) return;
      const nextIndex = nextPinIndex();
      const copy = {
        ...JSON.parse(JSON.stringify(orig)),
        id: `pin_${Date.now()}_${pinSeq++}`,
        index: nextIndex,
        relX: Math.min(0.96, (orig.relX ?? 0.9) + 0.04),
        relY: Math.min(0.94, (orig.relY ?? 0.14) + 0.04),
        createdAt: new Date().toISOString(),
      };
      store.upsertPin(copy);
      persistAnnotations();
      toasts.show(t("duplicatedPinToast", "Duplicated as Pin #{n}", { n: nextIndex }));
    },
    deletePin(id) {
      const removed = store.removePin(id);
      if (!removed) return;
      const liveEntry = liveFixReverts.get(id);
      if (liveEntry) {
        liveEntry.revert();
        liveFixReverts.delete(id);
        if (store.getState().mode === "audit") auditDrawer.runScan();
      }
      persistAnnotations(undefined, { cleared: true });
      toasts.show(t("deletedPinToast", "Deleted Pin #{n}", { n: removed.pin.index || "" }), {
        actionLabel: t("undo", "Undo"),
        action: () => {
          if (liveEntry && liveEntry.target && liveEntry.fix) {
            const reapplied = applyAuditFixLive(liveEntry.target, liveEntry.fix);
            liveFixReverts.set(id, { target: liveEntry.target, fix: liveEntry.fix, revert: reapplied.revert });
          }
          store.restorePin(removed.pin, removed.index);
          persistAnnotations();
          if (store.getState().mode === "audit") auditDrawer.runScan();
        },
      });
    },
    openStyleWorkbench(target) {
      composer.close();
      pinInspector.close();
      reticle.hide();
      store.setState({ mode: "adjust", selectedPinId: null });
      styleInspector.open(target);
    },
    highlightElement(target) {
      if (target) reticle.showHover(target, { rulerOn: true });
    },
    clearHighlight() {
      reticle.hide();
    },
    pulseElement(target) {
      reticle.pulseElement(target);
    },
    previewAuditFix,
    commitAuditFix,
    toast: (msg, opts) => toasts.show(msg, opts),
  };

  const pinInspector = createPinInspector(root, { store, t, actions });
  const dock = createDock(root, { store, t, actions });
  const pinsLayer = createPinsLayer(root, { store, t, actions });
  const pinLedger = createPinLedger(root, { store, t, actions });
  const auditDrawer = createAuditDrawer(root, { store, t, actions });
  async function submitSketchAsAnnotation(sketch) {
    const shot = await captureViewportWithSketch(sketch.dataUrl, {
      apiBase: cfg.apiBase || "",
      preset: store.getState().settings.capturePreset,
    });
    await addPinFromDraft({
      kind: "draw",
      tag: "canvas",
      label: t("drawTool", "Draw"),
      selector: "canvas:drawing",
      component: "canvas",
      comment: "",
      changes: [],
      edits: {},
      attachment: shot?.dataUrl || sketch.dataUrl || null,
      thumb: shot?.thumbUrl || null,
      silentToast: true,
      relX: 0.92,
      relY: 0.14,
      pageX: Math.round((sketch.width || window.innerWidth) * 0.92),
      pageY: Math.round((sketch.height || window.innerHeight) * 0.14),
    });
  }

  const drawStudio = createDrawStudio(root, {
    store,
    t,
    actions,
    onSend: async (sketch) => {
      try {
        await submitSketchAsAnnotation(sketch);
        await bridge.send("drawings.save", {
          pageUrl: cfg.pageUrl || window.location.href,
          viewport: captureViewport(),
          items: sketch.items,
          image: sketch.dataUrl,
        });
        drawStudio.getDocument().clear();
        toasts.show(t("sketchSent", "Sketch sent to agent"));
        actions.exitMode();
      } catch (error) {
        toasts.show(`${t("saveFailed", "Failed to save: ")}${String(error?.message ?? error).slice(0, 80)}`);
      }
    },
    onClose: () => actions.exitMode(),
  });

  const tour = createTour(root, {
    t,
    actions,
    onFinish: () => {
      store.setState({ tourOpen: false });
      persistSettings({ tourSeen: true });
    },
  });

  function shouldTrackHover(state) {
    return (
      !dock.isDragging() &&
      !isOverlaySuspended(state) &&
      !composer.isOpen() &&
      !styleInspector.isOpen() &&
      state.mode !== "draw" &&
      (state.mode === "comment" || state.mode === "adjust" || state.mode === "group" || state.rulerOn)
    );
  }

  function updateHover() {
    const state = store.getState();
    if (!shouldTrackHover(state)) return;

    const target = pickPointAt(lastPointer.x, lastPointer.y);
    lastHoverEl = target;
    if (!target) {
      reticle.hide();
      return;
    }
    reticle.showHover(target, {
      mode: state.mode,
      rulerOn: state.rulerOn,
      measureRef: state.altMeasure ? lockedRefEl || target.parentElement : null,
    });
  }

  function onMouseMove(ev) {
    lastPointer = { x: ev.clientX, y: ev.clientY };
    if (!shouldTrackHover(store.getState())) return;
    hoverScheduler.schedule();
  }

  function onClickCapture(ev) {
    const state = store.getState();
    if (isOverlaySuspended(state) || state.mode === "draw") return;
    if (isOverlayNode(ev.target)) return;

    if (state.viewportMenuOpen) {
      store.setState({ viewportMenuOpen: false });
    }

    if (state.mode === "comment") {
      ev.preventDefault();
      ev.stopPropagation();
      const target = pickPointAt(ev.clientX, ev.clientY);
      if (!target) return;
      lockedRefEl = target;
      composer.open({ target, clickPoint: { x: ev.clientX, y: ev.clientY } });
    } else if (state.mode === "adjust") {
      ev.preventDefault();
      ev.stopPropagation();
      const target = pickPointAt(ev.clientX, ev.clientY);
      if (!target) return;
      lockedRefEl = target;
      styleInspector.open(target);
    } else if (state.mode === "group") {
      ev.preventDefault();
      ev.stopPropagation();
      const target = pickPointAt(ev.clientX, ev.clientY);
      if (!target) return;
      const cur = state.groupSelection || [];
      const exists = cur.includes(target);
      const next = exists ? cur.filter((x) => x !== target) : [...cur, target];
      store.setState({ groupSelection: next });
      reticle.renderGroupSelection(next);
    }
  }

  function onKeyDown(ev) {
    if (drawStudio.isTyping()) return;
    const state = store.getState();
    if (ev.key === "Alt") {
      if (!state.altMeasure) {
        store.setState({ altMeasure: true });
        if (lastHoverEl) updateHover();
      }
      return;
    }

    if (ev.key === "Escape") {
      if (tour.isOpen()) {
        tour.close();
        return;
      }
      if (composer.isOpen() || styleInspector.isOpen() || pinInspector.isOpen() || state.mode !== "idle" || state.rulerOn || state.viewportMenuOpen) {
        ev.preventDefault();
        actions.exitMode();
      } else if (state.ledgerOpen) {
        store.setState({ ledgerOpen: false });
      }
      return;
    }

    if (isEditableEventTarget(ev)) return;
    if (state.minimized || tour.isOpen()) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;

    const hk = state.settings.hotkeys;
    if (hotkeyMatches(ev, hk.comment)) {
      ev.preventDefault();
      actions.toggleMode("comment");
    } else if (hotkeyMatches(ev, hk.adjust)) {
      ev.preventDefault();
      actions.toggleMode("adjust");
    } else if (hotkeyMatches(ev, hk.draw)) {
      ev.preventDefault();
      actions.toggleMode("draw");
    } else if (hotkeyMatches(ev, hk.group)) {
      ev.preventDefault();
      actions.toggleMode("group");
    } else if (hotkeyMatches(ev, hk.ruler)) {
      ev.preventDefault();
      actions.toggleRuler();
    } else if (hotkeyMatches(ev, hk.audit)) {
      ev.preventDefault();
      actions.toggleMode("audit");
    } else if (hotkeyMatches(ev, hk.ledger)) {
      ev.preventDefault();
      actions.toggleLedger();
    } else if (hotkeyMatches(ev, hk.hidePins)) {
      ev.preventDefault();
      actions.togglePinsHidden();
    }
  }

  function onKeyUp(ev) {
    if (ev.key === "Alt" && store.getState().altMeasure) {
      store.setState({ altMeasure: false });
      if (lastHoverEl) updateHover();
    }
  }

  function applyExternalSettings(rawSettings) {
    if (!rawSettings || typeof rawSettings !== "object") return false;
    const prevState = store.getState();
    const prevSettings = prevState.settings;
    const prevLang = t.getLang();
    const candidate = normalizeSettingsPatch(prevSettings, rawSettings);
    const nextLang = resolveUiLanguage(candidate.lang, navigator.language);
    const langChanged = nextLang !== prevLang;
    const settingsChanged = !settingsEqual(prevSettings, candidate);
    const hideChanged =
      typeof rawSettings.hideToolbar === "boolean" &&
      rawSettings.hideToolbar !== prevSettings.hideToolbar;
    if (!langChanged && !settingsChanged && !hideChanged) return false;
    if (langChanged) {
      t.setLang(nextLang);
    }
    store.updateSettings(rawSettings);
    if (hideChanged) {
      store.setState({ minimized: Boolean(rawSettings.hideToolbar) });
    }
    syncTheme();
    dock.render();
    pinsLayer.render();
    pinLedger.render();
    auditDrawer.render();
    pinInspector.refresh();
    tour.refresh();
    return true;
  }

  let syncInFlight = false;
  async function syncStateFromBridge({ hydratePins = false } = {}) {
    if (syncInFlight) return null;
    syncInFlight = true;
    try {
      const res = await bridge.send("state.get", { pageUrl: cfg.pageUrl || window.location.href });
      if (!res || typeof res !== "object") return res;
      const incoming =
        res.settings && typeof res.settings === "object"
          ? { ...res.settings }
          : typeof res.lang === "string"
            ? { lang: res.lang }
            : null;
      if (incoming) {
        if (typeof res.lang === "string" && incoming.lang === undefined) {
          incoming.lang = res.lang;
        }
        applyExternalSettings(incoming);
      }
      if (hydratePins) {
        const existing = Array.isArray(res.annotations) ? res.annotations : [];
        if (existing.length) {
          let maxIdx = 0;
          const hydrated = existing.map((a, i) => {
            const index = Number.isFinite(a.index) ? a.index : i + 1;
            maxIdx = Math.max(maxIdx, index);
            return { ...a, id: a.id || `pin_init_${i + 1}`, index };
          });
          pinSeq = maxIdx + 1;
          store.setState({ pins: hydrated });
        }
      }
      return res;
    } finally {
      syncInFlight = false;
      revealRoot();
    }
  }

  function onWindowMessage(ev) {
    const data = ev.data;
    if (!data || data.source !== "dsh-redline") return;
    if (data.type === "locate" && typeof data.selector === "string") {
      const target = locate(data.selector);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        reticle.pulseElement(target);
      }
    } else if (data.type === "settings.sync" && data.settings && typeof data.settings === "object") {
      applyExternalSettings(data.settings);
    }
  }

  const onWindowFocus = () => {
    void syncStateFromBridge();
  };
  const onVisibilityChange = () => {
    if (!document.hidden) void syncStateFromBridge();
  };

  window.addEventListener("mousemove", onMouseMove, { passive: true });
  document.addEventListener("click", onClickCapture, true);
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("message", onWindowMessage);
  window.addEventListener("focus", onWindowFocus);
  document.addEventListener("visibilitychange", onVisibilityChange);

  let deliveredPollTimer = null;
  function stopDeliveredPoll() {
    if (deliveredPollTimer === null) return;
    clearInterval(deliveredPollTimer);
    deliveredPollTimer = null;
  }
  function ensureDeliveredPoll() {
    if (deliveredPollTimer !== null) return;
    deliveredPollTimer = setInterval(() => {
      void pollDelivered();
    }, 2500);
  }
  async function pollDelivered() {
    const pins = store.getState().pins;
    if (pins.length === 0) {
      stopDeliveredPoll();
      return;
    }
    const res = await bridge.send("state.get", { pageUrl: cfg.pageUrl || window.location.href });
    if (!res || typeof res !== "object") return;
    const delivered = new Set(Array.isArray(res.deliveredIds) ? res.deliveredIds : []);
    const pending = new Set(Array.isArray(res.pendingIds) ? res.pendingIds : []);
    let removed = 0;
    for (const pin of pins) {
      if (pin.resolved === true) continue;
      if (!delivered.has(pin.id) && (pending.has(pin.id) || Date.now() - (pin.createdAt ? Date.parse(pin.createdAt) : 0) < 6000)) continue;
      if (store.removePin(pin.id)) removed += 1;
    }
    if (removed === 0) return;
    toasts.show(t("deliveredToast", "Annotations delivered to the agent with your message"));
    if (store.getState().pins.length === 0) stopDeliveredPoll();
  }

  void syncStateFromBridge({ hydratePins: true }).then((res) => {
    if (!res || typeof res !== "object") return;
    if (Array.isArray(res.annotations) && res.annotations.length > 0) {
      ensureDeliveredPoll();
    }
  });
  const api = {
    store,
    actions,
    tour,
    applySettings: applyExternalSettings,
    syncSettings: () => syncStateFromBridge(),
    openTour: (chapterIdx = 0) => {
      store.setState({ tourOpen: true });
      tour.open(chapterIdx);
    },
    destroy() {
      stopDeliveredPoll();
      revealRoot();
      window.removeEventListener("mousemove", onMouseMove);
      hoverScheduler.cancel();
      document.removeEventListener("click", onClickCapture, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("message", onWindowMessage);
      window.removeEventListener("focus", onWindowFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      releasePinShots(store.getState().pins);
      applyViewportWidth(null);
      dock.destroy();
      pinsLayer.destroy();
      pinLedger.destroy();
      auditDrawer.destroy();
      drawStudio.destroy();
      reticle.destroy();
      tour.close();
      toasts.destroy();
      composer.close();
      pinInspector.close();
      styleInspector.close(true);
      host.remove();
      window.__LR_LOADED__ = false;
    },
  };

  window.__LR_OVERLAY__ = api;
  return api;
}
