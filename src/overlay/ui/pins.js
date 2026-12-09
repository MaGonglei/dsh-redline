import { el, clear } from "./dom-builder.js";
import { locate, quickLabel, cssPath } from "../core/dom.js";
import { pickPointAt } from "../core/capture.js";
import { clusterEdgePins } from "../core/geometry.js";
import { createFrameScheduler } from "../core/raf.js";

export function createPinsLayer(root, { store, t, actions }) {
  const tr = typeof t === "function" ? t : (_k, fb) => fb || _k;
  const layer = el("div", { class: "rl-pins-layer" });
  const spotlightEl = el("div", { class: "rl-spotlight", style: { display: "none" } });
  const pinsWrap = el("div");
  const compassWrap = el("div");
  const previewCard = el("div", { class: "rl-pin-preview", style: { display: "none" } });

  layer.appendChild(spotlightEl);
  layer.appendChild(pinsWrap);
  layer.appendChild(compassWrap);
  layer.appendChild(previewCard);
  root.appendChild(layer);

  function resolvePinTarget(pin) {
    if (!pin) return null;
    if (pin.selector) {
      const found = locate(pin.selector);
      if (found) return found;
    }
    return null;
  }

  function pinCoords(pin) {
    const target = resolvePinTarget(pin);
    if (target) {
      const r = target.getBoundingClientRect();
      const rx = Number.isFinite(pin.relX) ? pin.relX : 0.92;
      const ry = Number.isFinite(pin.relY) ? pin.relY : 0.12;
      return {
        x: r.left + r.width * rx,
        y: r.top + r.height * ry,
        rect: r,
        target,
      };
    }
    return {
      x: (pin.pageX ?? 100) - (window.scrollX || 0),
      y: (pin.pageY ?? 100) - (window.scrollY || 0),
      rect: null,
      target: null,
    };
  }

  function showPreview(pin, x, y) {
    clear(previewCard);
    const title = pin.label || pin.selector || `#${pin.index || ""}`;
    const body =
      pin.comment ||
      (Array.isArray(pin.changes) && pin.changes.length
        ? tr("cssChangesCount", "{n} CSS change(s)", { n: pin.changes.length })
        : pin.kind === "group"
        ? tr("groupedElementsCount", "{n} elements grouped", { n: (pin.selectors || []).length })
        : tr("annotationPinLabel", "Annotation pin"));

    previewCard.appendChild(el("div", { class: "rl-pin-preview-title", text: title }));
    previewCard.appendChild(el("div", { class: "rl-pin-preview-body", text: body }));
    previewCard.style.display = "block";

    const pw = 230;
    const left = Math.max(10, Math.min(window.innerWidth - pw - 10, x + 16));
    const top = Math.max(10, Math.min(window.innerHeight - 76, y - 42));
    previewCard.style.left = `${Math.round(left)}px`;
    previewCard.style.top = `${Math.round(top)}px`;
  }

  function hidePreview() {
    previewCard.style.display = "none";
  }

  function startPinDrag(ev, pin, btn) {
    if (ev.button !== 0) return;
    const startX = ev.clientX;
    const startY = ev.clientY;
    let moved = false;

    const onMove = (mEv) => {
      if (!moved && Math.hypot(mEv.clientX - startX, mEv.clientY - startY) < 6) return;
      moved = true;
      hidePreview();
      btn.style.left = `${Math.round(mEv.clientX)}px`;
      btn.style.top = `${Math.round(mEv.clientY)}px`;
    };

    const onUp = (uEv) => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      if (!moved) {
        actions.selectPin(pin.id);
        return;
      }
      const nextTarget = pickPointAt(uEv.clientX, uEv.clientY);
      if (nextTarget) {
        const r = nextTarget.getBoundingClientRect();
        const relX = r.width > 0 ? Math.max(0.05, Math.min(0.98, (uEv.clientX - r.left) / r.width)) : 0.5;
        const relY = r.height > 0 ? Math.max(0.05, Math.min(0.95, (uEv.clientY - r.top) / r.height)) : 0.5;
        actions.reanchorPin(pin.id, {
          selector: cssPath(nextTarget),
          label: quickLabel(nextTarget),
          relX,
          relY,
          pageX: Math.round(uEv.clientX + (window.scrollX || 0)),
          pageY: Math.round(uEv.clientY + (window.scrollY || 0)),
        });
      }
    };

    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
  }

  function render() {
    const state = store.getState();
    clear(pinsWrap);
    clear(compassWrap);
    hidePreview();

    if (state.pinsHidden || state.minimized) {
      spotlightEl.style.display = "none";
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const offscreen = [];

    if (state.spotlightPinId) {
      const spPin = state.pins.find((p) => p.id === state.spotlightPinId);
      const spPos = spPin ? pinCoords(spPin) : null;
      if (spPos && spPos.rect) {
        spotlightEl.style.display = "block";
        spotlightEl.style.left = `${Math.round(spPos.rect.left - 6)}px`;
        spotlightEl.style.top = `${Math.round(spPos.rect.top - 6)}px`;
        spotlightEl.style.width = `${Math.round(spPos.rect.width + 12)}px`;
        spotlightEl.style.height = `${Math.round(spPos.rect.height + 12)}px`;
      } else {
        spotlightEl.style.display = "none";
      }
    } else {
      spotlightEl.style.display = "none";
    }

    state.pins.forEach((pin, i) => {
      if (pin.kind === "draw") return;
      const num = pin.index || i + 1;
      const pos = pinCoords(pin);
      const inView = pos.x >= 8 && pos.x <= vw - 8 && pos.y >= 8 && pos.y <= vh - 8;

      if (!inView) {
        offscreen.push({ pin, num, x: pos.x, y: pos.y });
        return;
      }

      const cls = ["rl-pin"];
      if (pin.kind === "style") cls.push("is-style");
      if (pin.kind === "group") cls.push("is-group");
      if (pin.resolved) cls.push("is-resolved");
      if (state.selectedPinId === pin.id) cls.push("is-selected");

      const btn = el("button", {
        class: cls.join(" "),
        type: "button",
        "aria-label": tr("pinAriaLabel", "Pin {n}: {label}", { n: num, label: pin.label || pin.selector || "" }),
        style: {
          left: `${Math.round(pos.x)}px`,
          top: `${Math.round(pos.y)}px`,
        },
        onMouseenter: () => showPreview(pin, pos.x, pos.y),
        onMouseleave: hidePreview,
      }, [
        el("span", { class: "rl-pin-head" }, [
          el("span", { class: "rl-pin-num", text: String(num) }),
        ]),
      ]);

      btn.addEventListener("pointerdown", (ev) => startPinDrag(ev, pin, btn));
      pinsWrap.appendChild(btn);
    });

    const clusters = clusterEdgePins(offscreen, { width: vw, height: vh });
    for (const cluster of clusters) {
      const arrow =
        cluster.side === "top"
          ? "↑"
          : cluster.side === "bottom"
          ? "↓"
          : cluster.side === "left"
          ? "←"
          : "→";
      const firstPin = cluster.pins[0];
      const label =
        cluster.pins.length === 1
          ? `${arrow} #${firstPin.index || 1}`
          : `${arrow} ${tr("pinsCount", "{n} pins", { n: cluster.pins.length })}`;

      compassWrap.appendChild(
        el("button", {
          class: "rl-compass",
          type: "button",
          text: label,
          style: {
            left: `${Math.round(cluster.x)}px`,
            top: `${Math.round(cluster.y)}px`,
          },
          onClick: () => actions.jumpToPin(firstPin.id),
        })
      );
    }
  }

  const renderScheduler = createFrameScheduler(render, 60);

  function scheduleRender() {
    const state = store.getState();
    if (state.pinsHidden || state.minimized || !state.pins.some((p) => p.kind !== "draw")) return;
    renderScheduler.schedule();
  }

  window.addEventListener("scroll", scheduleRender, { passive: true, capture: true });
  window.addEventListener("resize", scheduleRender, { passive: true });
  const unsub = store.subscribe(() => {
    renderScheduler.cancel();
    render();
  });
  render();

  return {
    render,
    destroy() {
      unsub();
      renderScheduler.cancel();
      window.removeEventListener("scroll", scheduleRender, { capture: true });
      window.removeEventListener("resize", scheduleRender);
      layer.remove();
    },
  };
}
