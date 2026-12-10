import { el } from "./dom-builder.js";
import { TOOLBAR_DOCKS } from "../core/store.js";
import { computeDockRect, pickBestDock, stepDockTilt } from "../core/geometry.js";
import { createFrameScheduler } from "../core/raf.js";

const DOCK_LABEL_KEYS = {
  "top-left": ["mainToolbarDockTopLeft", "Top left"],
  "top-center": ["mainToolbarDockTopCenter", "Top center"],
  "top-right": ["mainToolbarDockTopRight", "Top right"],
  "bottom-left": ["mainToolbarDockBottomLeft", "Bottom left"],
  "bottom-center": ["mainToolbarDockBottomCenter", "Bottom center"],
  "bottom-right": ["mainToolbarDockBottomRight", "Bottom right"],
};

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function createMagneticDockController(
  root,
  {
    wrap,
    inner,
    barEl,
    getDock,
    setDock,
    defaultDock = "bottom-center",
    t,
    getAvoidDock = null,
    onDragStart = null,
    onDragEnd = null,
  }
) {
  const dropzones = el("div", { class: "rl-dropzones", "aria-hidden": "true" });
  const dropScrim = el("div", { class: "rl-drop-scrim" });
  dropzones.appendChild(dropScrim);

  const tetherLine = el("div", { class: "rl-dock-tether-line" });
  const tetherEndDot = el("div", { class: "rl-dock-tether-dot" });
  dropzones.appendChild(tetherLine);
  dropzones.appendChild(tetherEndDot);

  const zoneMap = new Map();
  for (const pos of TOOLBAR_DOCKS) {
    const z = el("div", { class: "rl-dropzone", dataset: { dock: pos } }, [
      el("span", { class: "rl-dropzone-rail" }),
    ]);
    zoneMap.set(pos, z);
    dropzones.appendChild(z);
  }

  const ghostLabel = el("span", { class: "rl-dock-ghost-label", text: "" });
  const ghost = el("div", { class: "rl-dock-ghost" }, [
    el("span", { class: "rl-ghost-corner is-tl" }),
    el("span", { class: "rl-ghost-corner is-tr" }),
    el("span", { class: "rl-ghost-corner is-bl" }),
    el("span", { class: "rl-ghost-corner is-br" }),
    el("div", { class: "rl-dock-ghost-wire" }, [
      el("span", { class: "rl-ghost-block is-brand" }),
      el("span", { class: "rl-ghost-block is-track" }),
      ghostLabel,
      el("span", { class: "rl-ghost-block is-utils" }),
    ]),
  ]);
  dropzones.appendChild(ghost);
  root.appendChild(dropzones);

  let dragging = false;
  let settleTimer = null;
  let landedTimer = null;
  let settleEndHandler = null;
  let activeDragCleanup = null;

  function dockLabelText(pos) {
    const pair = DOCK_LABEL_KEYS[pos];
    if (!pair) return pos;
    return t(pair[0], pair[1]);
  }

  function adjustedDockRect(pos, barSize, vp) {
    const base = computeDockRect(pos, barSize, vp);
    const avoid = typeof getAvoidDock === "function" ? getAvoidDock() : null;
    if (avoid && pos.startsWith("top-") === avoid.startsWith("top-")) {
      const shift = 92;
      const top = pos.startsWith("top")
        ? Math.min(vp.height - barSize.height - 16, base.top + shift)
        : Math.max(16, base.top - shift);
      return { ...base, top };
    }
    return base;
  }

  function cancelSettleTimers() {
    if (settleEndHandler) {
      inner.removeEventListener("transitionend", settleEndHandler);
      settleEndHandler = null;
    }
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    if (landedTimer) {
      clearTimeout(landedTimer);
      landedTimer = null;
    }
  }

  function triggerLandedPulse() {
    barEl.classList.remove("is-landed");
    void barEl.offsetWidth;
    barEl.classList.add("is-landed");
    landedTimer = setTimeout(() => {
      barEl.classList.remove("is-landed");
      landedTimer = null;
    }, 320);
  }

  function playFlipSettle(fromRect, targetDock, { fromScale = 1.024, pulse = true } = {}) {
    cancelSettleTimers();
    inner.style.transition = "none";
    inner.style.transform = "";
    wrap.classList.remove("is-dragging-dock", "is-settling-dock");
    barEl.classList.remove("is-landed");

    if (getDock() !== targetDock) {
      setDock(targetDock);
    } else {
      wrap.dataset.dock = targetDock;
    }

    if (prefersReducedMotion() || !fromRect) {
      return;
    }

    const toRect = barEl.getBoundingClientRect();
    const fromCx = fromRect.left + fromRect.width / 2;
    const fromCy = fromRect.top + fromRect.height / 2;
    const toCx = toRect.left + toRect.width / 2;
    const toCy = toRect.top + toRect.height / 2;
    const dx = Math.round(fromCx - toCx);
    const dy = Math.round(fromCy - toCy);
    const dist = Math.hypot(dx, dy);

    if (dist < 1.5 && Math.abs(fromScale - 1) < 0.005) {
      if (pulse) triggerLandedPulse();
      return;
    }

    const duration = Math.round(Math.max(240, Math.min(350, 220 + dist * 0.14)));

    wrap.classList.add("is-settling-dock");
    inner.style.transition = "none";
    inner.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${fromScale})`;
    void inner.offsetHeight;

    inner.style.transition = `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    inner.style.transform = "translate3d(0, 0, 0) scale(1)";

    let finished = false;
    let thisSettleTimer = null;
    const finish = () => {
      if (finished) return;
      finished = true;
      inner.removeEventListener("transitionend", onEnd);
      if (settleEndHandler === onEnd) settleEndHandler = null;
      if (settleTimer === thisSettleTimer) {
        clearTimeout(thisSettleTimer);
        settleTimer = null;
      }
      inner.style.transition = "";
      inner.style.transform = "";
      wrap.classList.remove("is-settling-dock");
      if (pulse) triggerLandedPulse();
    };

    const onEnd = (ev) => {
      if (ev.target === inner && ev.propertyName === "transform") finish();
    };
    inner.addEventListener("transitionend", onEnd);
    settleEndHandler = onEnd;
    thisSettleTimer = setTimeout(finish, duration + 60);
    settleTimer = thisSettleTimer;
  }

  function animateDockTo(targetDock = defaultDock) {
    if (dragging) return;
    const cur = getDock();
    if (cur === targetDock) {
      triggerLandedPulse();
      return;
    }
    const fromRect = barEl.getBoundingClientRect();
    playFlipSettle(fromRect, targetDock, { fromScale: 1, pulse: true });
  }

  function startDrag(ev, { immediate = false } = {}) {
    if (ev.button !== 0 || dragging) return;
    if (!immediate && ev.target.closest("button, input, a, select")) return;

    const startX = ev.clientX;
    const startY = ev.clientY;
    const startDock = getDock();
    const startRect = barEl.getBoundingClientRect();
    const barSize = { width: Math.round(startRect.width), height: Math.round(startRect.height) };
    const threshold = immediate ? 3 : 5;

    let engaged = false;
    let bestDock = startDock;
    let bestRect = adjustedDockRect(startDock, barSize, {
      width: window.innerWidth,
      height: window.innerHeight,
    });
    let magnetStrength = 0;

    let pointerX = startX;
    let pointerY = startY;
    let prevPointerX = startX;
    let tiltDeg = 0;
    const dragScheduler = createFrameScheduler(renderDragFrame, 75);

    let lastTetherAlpha = "";
    let lastTetherDotTransform = "";

    function positionGhost(rect, dockPos, instant = false) {
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      ghost.dataset.dock = dockPos;
      ghostLabel.textContent = dockLabelText(dockPos);
      if (instant) {
        ghost.classList.add("is-instant");
        ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
        void ghost.offsetHeight;
        ghost.classList.remove("is-instant");
      } else {
        ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
      }
    }

    function updateTether(fromCx, fromCy, toRect) {
      const toCx = toRect.left + toRect.width / 2;
      const toCy = toRect.top + toRect.height / 2;
      const dx = toCx - fromCx;
      const dy = toCy - fromCy;
      const dist = Math.hypot(dx, dy);
      const alpha = Math.max(0, Math.min(0.68, (dist - 36) / 140));
      const opacity = alpha.toFixed(2);
      if (opacity !== lastTetherAlpha) {
        lastTetherAlpha = opacity;
        tetherLine.style.opacity = opacity;
        tetherEndDot.style.opacity = opacity;
      }
      if (alpha <= 0.01) return;

      tetherLine.style.transform = `translate3d(${fromCx.toFixed(1)}px, ${fromCy.toFixed(1)}px, 0) rotate(${Math.atan2(dy, dx).toFixed(4)}rad) scaleX(${dist.toFixed(1)})`;
      const dotTransform = `translate3d(${(toCx - 3.5).toFixed(1)}px, ${(toCy - 3.5).toFixed(1)}px, 0)`;
      if (dotTransform !== lastTetherDotTransform) {
        lastTetherDotTransform = dotTransform;
        tetherEndDot.style.transform = dotTransform;
      }
    }

    function engageDrag() {
      engaged = true;
      dragging = true;
      cancelSettleTimers();
      if (onDragStart) onDragStart();

      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";

      wrap.classList.remove("is-settling-dock");
      wrap.classList.add("is-dragging-dock");
      inner.style.transition = prefersReducedMotion() ? "none" : "";

      const vp = { width: window.innerWidth, height: window.innerHeight };
      bestRect = adjustedDockRect(startDock, barSize, vp);
      positionGhost(bestRect, startDock, true);
      for (const [pos, node] of zoneMap.entries()) {
        node.classList.toggle("is-hot", pos === bestDock);
      }
      dropzones.classList.add("is-dragging");
      dragScheduler.schedule();
    }

    function renderDragFrame(_ts, dt) {
      if (!engaged) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rawDx = pointerX - startX;
      const rawDy = pointerY - startY;

      const minLeft = 8;
      const maxLeft = Math.max(8, vw - barSize.width - 8);
      const minTop = 8;
      const maxTop = Math.max(8, vh - barSize.height - 8);

      const desiredLeft = startRect.left + rawDx;
      const desiredTop = startRect.top + rawDy;
      const clampedLeft = Math.max(minLeft, Math.min(maxLeft, desiredLeft));
      const clampedTop = Math.max(minTop, Math.min(maxTop, desiredTop));

      const centerX = clampedLeft + barSize.width / 2;
      const centerY = clampedTop + barSize.height / 2;

      const vp = { width: vw, height: vh };
      const snap = pickBestDock({ x: pointerX, y: pointerY }, barSize, vp, bestDock);
      const dockChanged = snap.dock !== bestDock;
      bestDock = snap.dock;
      bestRect = adjustedDockRect(bestDock, barSize, vp);
      magnetStrength = snap.magnetStrength;

      const pullFactor = magnetStrength > 0.3 ? (magnetStrength - 0.3) * 0.22 : 0;
      const targetCx = bestRect.left + bestRect.width / 2;
      const targetCy = bestRect.top + bestRect.height / 2;
      const pulledLeft = clampedLeft + (targetCx - centerX) * pullFactor;
      const pulledTop = clampedTop + (targetCy - centerY) * pullFactor;

      const tx = pulledLeft - startRect.left;
      const ty = pulledTop - startRect.top;

      tiltDeg = stepDockTilt(tiltDeg, pointerX - prevPointerX, dt, prefersReducedMotion());
      prevPointerX = pointerX;

      const scale = prefersReducedMotion() ? 1 : 1.024 - pullFactor * 0.06;
      inner.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${tiltDeg.toFixed(2)}deg)`;

      if (dockChanged) {
        positionGhost(bestRect, bestDock);
        for (const [pos, node] of zoneMap.entries()) {
          node.classList.toggle("is-hot", pos === bestDock);
        }
      }

      updateTether(pulledLeft + barSize.width / 2, pulledTop + barSize.height / 2, bestRect);

      if (Math.abs(tiltDeg) > 0.05) {
        dragScheduler.schedule();
      }
    }

    function teardown(commit) {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      window.removeEventListener("keydown", onKeyDown, true);
      activeDragCleanup = null;

      if (!engaged) {
        dragScheduler.cancel();
        return;
      }
      if (commit) dragScheduler.flush();

      const dropRect = barEl.getBoundingClientRect();
      dragScheduler.cancel();
      engaged = false;
      dragging = false;

      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      dropzones.classList.remove("is-dragging");
      tetherLine.style.opacity = "0";
      tetherEndDot.style.opacity = "0";
      for (const node of zoneMap.values()) node.classList.remove("is-hot");

      const finalDock = commit ? bestDock : startDock;
      playFlipSettle(dropRect, finalDock, { fromScale: 1.022, pulse: commit });
      if (onDragEnd) onDragEnd(finalDock, commit);
    }

    const onMove = (mEv) => {
      pointerX = mEv.clientX;
      pointerY = mEv.clientY;
      if (!engaged) {
        if (Math.hypot(pointerX - startX, pointerY - startY) < threshold) return;
        engageDrag();
      }
      dragScheduler.schedule();
    };

    const onUp = () => teardown(true);
    const onCancel = () => teardown(false);
    const onKeyDown = (kEv) => {
      if (kEv.key === "Escape") {
        kEv.preventDefault();
        kEv.stopPropagation();
        teardown(false);
      }
    };

    activeDragCleanup = () => teardown(false);
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onCancel, true);
    window.addEventListener("keydown", onKeyDown, true);
  }

  return {
    startDrag,
    animateDockTo,
    triggerLandedPulse,
    isDragging: () => dragging,
    destroy() {
      if (activeDragCleanup) activeDragCleanup();
      cancelSettleTimers();
      dropzones.remove();
    },
  };
}
