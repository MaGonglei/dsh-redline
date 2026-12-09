import { el, clear, svgIcon } from "./dom-builder.js";
import {
  HYPERFRAMES_FPS,
  EASING,
  TOUR_CHAPTERS,
  hfInterpolate,
  hfSpring,
  formatTimecode,
} from "../core/hyperframes.js";
import { createFrameScheduler } from "../core/raf.js";

export function createToastManager(root) {
  const stack = el("div", { class: "rl-toast-stack", role: "status", "aria-live": "polite" });
  root.appendChild(stack);
  let seq = 1;
  const active = new Map();

  function dismiss(id) {
    const entry = active.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    entry.node.remove();
    active.delete(id);
  }

  function show(message, opts = {}) {
    const id = seq++;
    const duration = Number.isFinite(opts.duration) ? opts.duration : opts.action ? 5200 : 2800;
    const node = el("div", { class: "rl-toast" }, [
      el("span", { text: message }),
      opts.action
        ? el("button", {
            class: "rl-toast-action",
            type: "button",
            text: opts.actionLabel || "Undo",
            onClick: () => {
              dismiss(id);
              opts.action();
            },
          })
        : null,
    ]);
    stack.appendChild(node);
    const timer = setTimeout(() => dismiss(id), duration);
    active.set(id, { node, timer });
    while (active.size > 3) {
      const oldest = active.keys().next().value;
      dismiss(oldest);
    }
    return id;
  }

  return {
    show,
    dismiss,
    destroy() {
      for (const id of Array.from(active.keys())) dismiss(id);
      stack.remove();
    },
  };
}

function buildPinStage(t) {
  const card = el("div", { class: "rl-hf-mock-card" }, [
    el("div", { class: "rl-hf-mock-head" }, [
      el("div", {}, [
        el("div", { class: "rl-hf-mock-title", text: "Atelier Studio Team" }),
        el("div", { class: "rl-hf-mock-sub", text: t("tourMockSub", "Unlimited browser redlines & diffs") }),
      ]),
      el("div", { class: "rl-hf-mock-price", text: "$28/mo" }),
    ]),
    el("div", { class: "rl-hf-mock-lines" }, [
      el("div", { class: "rl-hf-skel", style: { width: "86%" } }),
      el("div", { class: "rl-hf-skel", style: { width: "64%" } }),
    ]),
    el("div", { class: "rl-hf-mock-cta-wrap" }, [
      el("div", { class: "rl-hf-mock-btn", text: t("tourMockCta", "Upgrade Workspace") }),
      el("div", { class: "rl-hf-reticle" }, [
        el("span", { class: "rl-hf-reticle-tag", text: "#hero-cta-btn · 154×34" }),
      ]),
      el("div", { class: "rl-hf-pin-dot", text: "1" }),
    ]),
  ]);

  const typedText = el("span", { class: "rl-hf-typed" });
  const sentBadge = el("span", { class: "rl-hf-sent-badge", text: t("tourSentBadge", "Sent to Agent") });
  const popover = el("div", { class: "rl-hf-popover" }, [
    el("div", { class: "rl-hf-pop-top" }, [
      el("span", { class: "rl-hf-pop-kicker", text: "PIN #01 · BUTTON" }),
      sentBadge,
    ]),
    el("div", { class: "rl-hf-pop-input" }, [typedText, el("span", { class: "rl-hf-caret" })]),
    el("div", { class: "rl-hf-pop-meta" }, [
      el("span", { text: t("tourDomMeta", "DOM + 2x Screenshot") }),
      el("span", { class: "rl-hf-pop-send", text: `${t("sendBtn", "Send")} ↵` }),
    ]),
  ]);

  const cursor = el("div", { class: "rl-hf-cursor", "aria-hidden": "true" }, [svgIcon("pointer", 18)]);
  const wrap = el("div", { class: "rl-hf-scene rl-hf-scene-pin" }, [card, popover, cursor]);
  const note = t("tourSampleNote", "Raise button contrast & radius to 12px");

  return {
    node: wrap,
    update(f) {
      const cx = hfInterpolate(f, [0, 32, 72, 118], [26, 128, 128, 354], { easing: EASING.easeInOutCubic });
      const cy = hfInterpolate(f, [0, 32, 72, 118], [32, 166, 166, 164], { easing: EASING.easeInOutCubic });
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;

      const reticleOp = hfInterpolate(f, [24, 34], [0, 1], { easing: EASING.easeOutCubic });
      const reticle = card.querySelector(".rl-hf-reticle");
      reticle.style.opacity = reticleOp.toFixed(3);

      const pinScale = hfSpring({ frame: f, fps: HYPERFRAMES_FPS, delay: 36, config: { damping: 12, stiffness: 220 } });
      const pin = card.querySelector(".rl-hf-pin-dot");
      pin.style.opacity = Math.min(1, pinScale * 1.4).toFixed(3);
      pin.style.transform = `scale(${Math.max(0.01, pinScale).toFixed(3)})`;

      const popSpring = hfSpring({ frame: f, fps: HYPERFRAMES_FPS, delay: 44, config: { damping: 16, stiffness: 185 } });
      popover.style.opacity = Math.min(1, popSpring).toFixed(3);
      popover.style.transform = `translate3d(0, ${((1 - popSpring) * 14).toFixed(1)}px, 0) scale(${(0.95 + popSpring * 0.05).toFixed(3)})`;

      const chars = Math.floor(hfInterpolate(f, [52, 108], [0, note.length]));
      typedText.textContent = note.slice(0, chars);

      const sentOp = hfSpring({ frame: f, fps: HYPERFRAMES_FPS, delay: 118, config: { damping: 14, stiffness: 200 } });
      sentBadge.style.opacity = Math.min(1, sentOp).toFixed(3);
      sentBadge.style.transform = `scale(${(0.86 + sentOp * 0.14).toFixed(3)})`;
    },
  };
}

function buildStyleStage(t) {
  const previewBtn = el("div", { class: "rl-hf-live-btn", text: t("tourMockCta", "Upgrade Workspace") });
  const diffLine1 = el("div", { class: "rl-hf-diff-row" });
  const diffLine2 = el("div", { class: "rl-hf-diff-row" });
  const leftPane = el("div", { class: "rl-hf-style-left" }, [
    el("div", { class: "rl-hf-mini-label", text: t("tourLiveElement", "LIVE ELEMENT") }),
    el("div", { class: "rl-hf-live-box" }, [previewBtn]),
    el("div", { class: "rl-hf-diff-card" }, [
      el("div", { class: "rl-hf-diff-head", text: t("tourCssBeforeAfter", "CSS BEFORE → AFTER") }),
      diffLine1,
      diffLine2,
    ]),
  ]);

  const padTop = el("span", { class: "rl-hf-bm-val", text: "10" });
  const padRight = el("span", { class: "rl-hf-bm-val is-scrub", text: "18" });
  const padBottom = el("span", { class: "rl-hf-bm-val", text: "10" });
  const padLeft = el("span", { class: "rl-hf-bm-val is-scrub", text: "18" });
  const padCore = el("span", { class: "rl-hf-bm-core", text: "164×38" });
  const scrubBadge = el("div", { class: "rl-hf-scrub-pill", text: `↔ ${t("tourDragScrub", "Drag to scrub")}` });

  const rightPane = el("div", { class: "rl-hf-style-right" }, [
    el("div", { class: "rl-hf-wb-head" }, [
      el("span", { text: t("tourBoxModelStudio", "BOX-MODEL STUDIO") }),
      scrubBadge,
    ]),
    el("div", { class: "rl-hf-bm-margin" }, [
      el("span", { class: "rl-hf-bm-cap is-amber", text: `${t("marginQ", "MARGIN").toUpperCase()} (PX)` }),
      el("div", { class: "rl-hf-bm-pad" }, [
        el("span", { class: "rl-hf-bm-cap is-emerald", text: `${t("paddingQ", "PADDING").toUpperCase()} (PX)` }),
        el("div", { class: "rl-hf-bm-grid" }, [
          el("span"), padTop, el("span"),
          padLeft, padCore, padRight,
          el("span"), padBottom, el("span"),
        ]),
      ]),
    ]),
  ]);

  const wrap = el("div", { class: "rl-hf-scene rl-hf-scene-style" }, [leftPane, rightPane]);

  return {
    node: wrap,
    update(f) {
      const pxX = Math.round(hfInterpolate(f, [18, 86, 126], [14, 30, 26], { easing: EASING.easeInOutCubic }));
      const pxY = Math.round(hfInterpolate(f, [18, 86, 126], [9, 14, 12], { easing: EASING.easeInOutCubic }));
      const rad = Math.round(hfInterpolate(f, [40, 110], [8, 16], { easing: EASING.easeOutCubic }));

      previewBtn.style.padding = `${pxY}px ${pxX}px`;
      previewBtn.style.borderRadius = `${rad}px`;

      padTop.textContent = String(pxY);
      padBottom.textContent = String(pxY);
      padLeft.textContent = String(pxX);
      padRight.textContent = String(pxX);
      padCore.textContent = `${136 + pxX * 2}×${20 + pxY * 2}`;

      const scrubbing = f >= 18 && f <= 94;
      padRight.classList.toggle("is-active", scrubbing);
      padLeft.classList.toggle("is-active", scrubbing);
      scrubBadge.style.opacity = scrubbing ? "1" : "0.55";

      diffLine1.textContent = `padding: 9px 14px → ${pxY}px ${pxX}px`;
      diffLine2.textContent = `border-radius: 8px → ${rad}px`;
    },
  };
}

function buildAuditDrawStage(t) {
  const sampleText = el("div", { class: "rl-hf-a11y-sample", text: t("tourSampleBilling", "Quarterly billing summary") });
  const ratioPill = el("span", { class: "rl-hf-ratio-pill is-fail", text: "2.1:1 FAIL" });
  const fixBtn = el("span", { class: "rl-hf-fix-btn", text: t("fixAndPin", "Fix & Pin") });
  const leftPane = el("div", { class: "rl-hf-audit-pane" }, [
    el("div", { class: "rl-hf-wb-head" }, [
      el("span", { text: t("tourLiveAudit", "LIVE A11Y AUDIT") }),
      ratioPill,
    ]),
    el("div", { class: "rl-hf-a11y-card" }, [
      sampleText,
      el("div", { class: "rl-hf-a11y-row" }, [
        el("span", { class: "rl-hf-a11y-meta", text: "WCAG AA · #b8bcc4" }),
        fixBtn,
      ]),
    ]),
  ]);

  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 240 165");
  svg.setAttribute("class", "rl-hf-draw-svg");

  const guide = document.createElementNS(ns, "path");
  guide.setAttribute("class", "rl-hf-draw-guide");
  const curve = document.createElementNS(ns, "path");
  curve.setAttribute("class", "rl-hf-draw-curve");
  const head = document.createElementNS(ns, "polygon");
  head.setAttribute("class", "rl-hf-draw-head");
  const hStart = document.createElementNS(ns, "circle");
  const hMid = document.createElementNS(ns, "circle");
  const hEnd = document.createElementNS(ns, "circle");
  [hStart, hMid, hEnd].forEach((c) => {
    c.setAttribute("r", "4.5");
    c.setAttribute("class", "rl-hf-handle");
  });
  hMid.classList.add("is-mid");

  svg.append(guide, curve, head, hStart, hMid, hEnd);

  const canvasText = el("div", { class: "rl-hf-canvas-text" });
  const rightPane = el("div", { class: "rl-hf-draw-pane" }, [
    el("div", { class: "rl-hf-wb-head" }, [
      el("span", { text: t("tourVectorText", "3-POINT VECTOR & TEXT") }),
      el("span", { class: "rl-hf-mini-tag", text: t("drawTool", "Draw") }),
    ]),
    el("div", { class: "rl-hf-draw-stage" }, [svg, canvasText]),
  ]);

  const wrap = el("div", { class: "rl-hf-scene rl-hf-scene-audit" }, [leftPane, rightPane]);
  const labelStr = t("tourSampleCanvasLabel", "Raise contrast AA+");

  return {
    node: wrap,
    update(f) {
      const fixed = f >= 62;
      const fixT = hfInterpolate(f, [58, 74], [0, 1], { easing: EASING.easeOutCubic });
      const lum = Math.round(hfInterpolate(fixT, [0, 1], [184, 24]));
      sampleText.style.color = `rgb(${lum}, ${lum + 2}, ${lum + 6})`;
      ratioPill.textContent = fixed ? "12.4:1 AAA" : "2.1:1 FAIL";
      ratioPill.classList.toggle("is-pass", fixed);
      ratioPill.classList.toggle("is-fail", !fixed);
      fixBtn.textContent = fixed ? t("tourAppliedBadge", "Applied ✓") : t("fixAndPin", "Fix & Pin");
      fixBtn.classList.toggle("is-done", fixed);

      // Animate 3-point curved arrow bend + live canvas text typing
      const drawP = hfInterpolate(f, [12, 54], [0, 1], { easing: EASING.easeOutCubic });
      const bendY = hfInterpolate(f, [54, 108], [88, 34], { easing: EASING.easeInOutCubic });
      const x1 = 36;
      const y1 = 124;
      const x2 = 36 + (196 - 36) * drawP;
      const y2 = 124 + (62 - 124) * drawP;
      const cx = 114;
      const cy = bendY;

      curve.setAttribute("d", `M ${x1} ${y1} Q ${cx} ${cy} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
      guide.setAttribute("d", `M ${x1} ${y1} L ${cx} ${cy} L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
      guide.style.opacity = f >= 46 ? "0.45" : "0";

      const angle = Math.atan2(y2 - cy, x2 - cx);
      const sz = 10 * Math.min(1, drawP * 2);
      const p1x = x2 - sz * Math.cos(angle - 0.5);
      const p1y = y2 - sz * Math.sin(angle - 0.5);
      const p2x = x2 - sz * Math.cos(angle + 0.5);
      const p2y = y2 - sz * Math.sin(angle + 0.5);
      head.setAttribute("points", `${x2.toFixed(1)},${y2.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`);

      hStart.setAttribute("cx", String(x1));
      hStart.setAttribute("cy", String(y1));
      hMid.setAttribute("cx", String(cx));
      hMid.setAttribute("cy", String(cy.toFixed(1)));
      hEnd.setAttribute("cx", x2.toFixed(1));
      hEnd.setAttribute("cy", y2.toFixed(1));
      const hOp = hfInterpolate(f, [44, 56], [0, 1]);
      hStart.style.opacity = hOp.toFixed(2);
      hMid.style.opacity = hOp.toFixed(2);
      hEnd.style.opacity = hOp.toFixed(2);

      const tChars = Math.floor(hfInterpolate(f, [92, 142], [0, labelStr.length]));
      canvasText.style.opacity = f >= 88 ? "1" : "0";
      canvasText.textContent = labelStr.slice(0, tChars) + (f >= 88 && f < 145 ? "|" : "");
    },
  };
}

function buildHandoffStage(t) {
  const ghost = el("div", { class: "rl-hf-dock-ghost" }, [
    el("span", { class: "rl-hf-ghost-label", text: t("mainToolbarDockTopRight", "Top right").toUpperCase() }),
  ]);
  const dock = el("div", { class: "rl-hf-mini-dock" }, [
    el("span", { class: "rl-hf-dock-brand" }),
    el("span", { class: "rl-hf-dock-pill is-on" }),
    el("span", { class: "rl-hf-dock-pill" }),
    el("span", { class: "rl-hf-dock-pill" }),
    el("span", { class: "rl-hf-dock-pill" }),
  ]);
  const tether = el("div", { class: "rl-hf-tether" });

  const leftPane = el("div", { class: "rl-hf-dock-stage" }, [
    el("div", { class: "rl-hf-mini-label", text: t("tourMagneticSnap", "MAGNETIC ISLAND SNAP") }),
    ghost,
    tether,
    dock,
  ]);

  const jsonLines = [
    '{ "tool": "dsh-redline",',
    '  "selector": "#hero-cta-btn",',
    '  "cssDiff": { "padding": "12px 26px" },',
    '  "a11yFix": "AA 12.4:1 applied",',
    '  "screenshot": "1440x900@2x" }',
  ];
  const payloadBox = el("pre", { class: "rl-hf-json-body" });
  const rightPane = el("div", { class: "rl-hf-json-pane" }, [
    el("div", { class: "rl-hf-wb-head" }, [
      el("span", { text: t("tourAgentHandoff", "AGENT HANDOFF") }),
      el("span", { class: "rl-hf-ratio-pill is-pass", text: t("tourSyncedBadge", "SYNCED") }),
    ]),
    payloadBox,
  ]);

  const wrap = el("div", { class: "rl-hf-scene rl-hf-scene-handoff" }, [leftPane, rightPane]);

  return {
    node: wrap,
    update(f) {
      // Dock starts bottom-center (x:66, y:148), drags toward top-right (x:112, y:36), then springs into slot
      const dragging = f >= 18 && f < 78;
      const settled = f >= 78;
      const dragT = hfInterpolate(f, [18, 74], [0, 1], { easing: EASING.easeInOutCubic });
      const snapS = hfSpring({ frame: f, fps: HYPERFRAMES_FPS, delay: 76, config: { damping: 14, stiffness: 210 } });

      let dx = 52;
      let dy = 148;
      if (dragging) {
        dx = hfInterpolate(dragT, [0, 1], [52, 92]);
        dy = hfInterpolate(dragT, [0, 1], [148, 56]);
      } else if (settled) {
        dx = 92 + (108 - 92) * snapS;
        dy = 56 + (34 - 56) * snapS;
      }
      const scale = dragging ? 1.05 : 1;
      dock.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale})`;
      dock.classList.toggle("is-dragging", dragging);

      const ghostOp = dragging ? hfInterpolate(f, [24, 34], [0, 1]) : hfInterpolate(f, [76, 86], [1, 0]);
      ghost.style.opacity = Math.max(0, ghostOp).toFixed(3);
      tether.style.opacity = (ghostOp * 0.8).toFixed(3);

      const visibleLines = Math.max(1, Math.min(jsonLines.length, Math.floor(hfInterpolate(f, [20, 108], [1, jsonLines.length + 0.6]))));
      payloadBox.textContent = jsonLines.slice(0, visibleLines).join("\n");
    },
  };
}

export function createTour(root, { t, actions, onFinish }) {
  function getChapters() {
    return [
      {
        ...TOUR_CHAPTERS[0],
        tab: t("tourTab1", "01 Pin"),
        kicker: t("tourKicker1", "01 / POINT & ANNOTATE"),
        title: t("tourStep1Title", "Point at any element, drop a numbered redline pin"),
        desc: t(
          "tourStep1Desc",
          "Press C to lock onto live DOM nodes, dictate or type feedback, and stream selector + 2× screenshot context straight to your coding agent."
        ),
        tryLabel: t("tourTryPin", "Try Pin Mode (C)"),
        runTry: () => actions?.toggleMode?.("comment"),
        buildStage: () => buildPinStage(t),
      },
      {
        ...TOUR_CHAPTERS[1],
        tab: t("tourTab2", "02 Style"),
        kicker: t("tourKicker2", "02 / BOX-MODEL STUDIO"),
        title: t("tourStep2Title", "Drag-to-scrub spacing & edit live CSS diffs"),
        desc: t(
          "tourStep2Desc",
          "Press V to open the Style Workbench—drag directly on Margin/Padding fields to scrub pixels in real time and emit exact before/after CSS diffs."
        ),
        tryLabel: t("tourTryStyle", "Try Style Workbench (V)"),
        runTry: () => actions?.toggleMode?.("adjust"),
        buildStage: () => buildStyleStage(t),
      },
      {
        ...TOUR_CHAPTERS[2],
        tab: t("tourTab3", "03 Audit & Draw"),
        kicker: t("tourKicker3", "03 / LIVE A11Y & 3-POINT VECTOR"),
        title: t("tourStep3Title", "Apply live A11y fixes & sketch directly on canvas"),
        desc: t(
          "tourStep3Desc",
          "Click Fix & Pin in the Audit Drawer (A) to preview contrast fixes live on the page, or press D for 3-point curved arrows and direct canvas text."
        ),
        tryLabel: t("tourTryAudit", "Run A11y Audit (A)"),
        runTry: () => actions?.toggleMode?.("audit"),
        buildStage: () => buildAuditDrawStage(t),
      },
      {
        ...TOUR_CHAPTERS[3],
        tab: t("tourTab4", "04 Dock & Agent"),
        kicker: t("tourKicker4", "04 / MAGNETIC ISLAND & HANDOFF"),
        title: t("tourStep4Title", "Snap the drafting island anywhere, ship clean JSON"),
        desc: t(
          "tourStep4Desc",
          "Drag the floating dock with frosted landing previews to any screen edge, and manage every pin, fix, and vector sketch in the Pin Ledger (L)."
        ),
        tryLabel: t("tourTryLedger", "Open Pin Ledger (L)"),
        runTry: () => actions?.toggleLedger?.(),
        buildStage: () => buildHandoffStage(t),
      },
    ];
  }

  let backdrop = null;
  let chapterIdx = 0;
  let localFrame = 0;
  let playing = true;
  let stageCtrl = null;
  let progressFill = null;
  let timecodeEl = null;
  let playBtn = null;

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function stopLoop() {
    loop.cancel();
  }

  function syncFrameUI() {
    const ch = getChapters()[chapterIdx];
    const dur = Math.max(1, ch.duration);
    if (stageCtrl) stageCtrl.update(localFrame);
    if (progressFill) {
      progressFill.style.width = `${Math.min(100, (localFrame / (dur - 1)) * 100).toFixed(2)}%`;
    }
    if (timecodeEl) {
      timecodeEl.textContent = `${formatTimecode(localFrame, HYPERFRAMES_FPS)} / ${formatTimecode(dur, HYPERFRAMES_FPS)}`;
    }
  }

  function tick(_ts, dt) {
    if (!backdrop || !playing || document.hidden) return;
    const chapters = getChapters();
    const ch = chapters[chapterIdx];
    localFrame += (Math.min(100, dt) / 1000) * HYPERFRAMES_FPS;
    if (localFrame >= ch.duration) {
      if (chapterIdx < chapters.length - 1) {
        chapterIdx += 1;
        localFrame = 0;
        render();
        return;
      }
      localFrame = 0;
    }
    syncFrameUI();
    loop.schedule();
  }

  const loop = createFrameScheduler(tick, HYPERFRAMES_FPS);

  function startLoop() {
    stopLoop();
    if (!playing || !backdrop || document.hidden) return;
    loop.schedule();
  }

  function onTourVisibilityChange() {
    if (document.hidden) stopLoop();
    else if (playing && backdrop) startLoop();
  }

  function setPlaying(next) {
    playing = Boolean(next);
    if (playBtn) {
      playBtn.textContent = playing ? t("pause", "Pause") : t("play", "Play");
      playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    }
    if (playing) startLoop();
    else stopLoop();
  }

  function selectChapter(idx, opts = {}) {
    const chapters = getChapters();
    chapterIdx = Math.max(0, Math.min(chapters.length - 1, idx));
    const ch = chapters[chapterIdx];
    localFrame = Number.isFinite(opts.frame)
      ? Math.max(0, Math.min(ch.duration - 1, opts.frame))
      : prefersReducedMotion()
        ? Math.floor(ch.duration * 0.7)
        : 0;
    render();
  }

  function onTourKeyDown(ev) {
    if (!backdrop) return;
    const len = getChapters().length;
    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      selectChapter((chapterIdx + 1) % len);
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      selectChapter((chapterIdx - 1 + len) % len);
    } else if (ev.key === " " && ev.target?.tagName !== "BUTTON") {
      ev.preventDefault();
      setPlaying(!playing);
    }
  }

  function render(animateEnter = false) {
    if (!backdrop) return;
    stopLoop();
    clear(backdrop);

    const chapters = getChapters();
    const ch = chapters[chapterIdx];
    const isLast = chapterIdx === chapters.length - 1;
    stageCtrl = ch.buildStage();

    timecodeEl = el("span", { class: "rl-tour-timecode" });
    progressFill = el("div", { class: "rl-tour-scrub-fill" });

    const scrubber = el(
      "div",
      {
        class: "rl-tour-scrub-track",
        role: "slider",
        "aria-label": t("tourTimeline", "Preview timeline"),
        "aria-valuemin": "0",
        "aria-valuemax": String(ch.duration),
        tabindex: "0",
        onClick: (ev) => {
          const rect = scrubber.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
          localFrame = Math.round(ratio * (ch.duration - 1));
          syncFrameUI();
        },
      },
      [progressFill]
    );

    playBtn = el("button", {
      class: "rl-tour-play-btn",
      type: "button",
      "aria-pressed": playing ? "true" : "false",
      text: playing ? t("pause", "Pause") : t("play", "Play"),
      onClick: () => setPlaying(!playing),
    });

    const tabs = el(
      "div",
      { class: "rl-tour-tabs", role: "tablist" },
      chapters.map((item, i) =>
        el("button", {
          class: `rl-tour-tab${i === chapterIdx ? " is-active" : ""}`,
          type: "button",
          role: "tab",
          "aria-selected": i === chapterIdx ? "true" : "false",
          text: item.tab,
          onClick: () => selectChapter(i),
        })
      )
    );

    const card = el(
      "div",
      {
        class: `rl-tour-card${animateEnter ? " is-entering" : ""}`,
        role: "dialog",
        "aria-modal": "true",
        "aria-label": t("tourDialogLabel", "Redline Atelier Product Tour"),
        onClick: (ev) => ev.stopPropagation(),
      },
      [
        el("div", { class: "rl-tour-topbar" }, [
          el("div", { class: "rl-tour-brand-row" }, [
            el("span", { class: "rl-tour-emblem" }, [svgIcon("brand", 12)]),
            el("span", { class: "rl-tour-kicker", text: ch.kicker }),
          ]),
          el("div", { class: "rl-tour-top-right" }, [
            timecodeEl,
            el(
              "button",
              {
                class: "rl-icon-btn",
                type: "button",
                title: t("close", "Close"),
                onClick: close,
              },
              [svgIcon("close", 15)]
            ),
          ]),
        ]),

        el("div", { class: "rl-tour-stage-shell" }, [
          stageCtrl.node,
          el("div", { class: "rl-tour-transport" }, [playBtn, scrubber]),
        ]),

        tabs,

        el("div", { class: "rl-tour-copy" }, [
          el("div", { class: "rl-tour-title", text: ch.title }),
          el("div", { class: "rl-tour-desc", text: ch.desc }),
        ]),

        el("div", { class: "rl-tour-footer" }, [
          el("div", { class: "rl-tour-footer-left" }, [
            el("button", {
              class: "rl-btn is-ghost is-sm",
              type: "button",
              text: t("skip", "Skip"),
              onClick: close,
            }),
            actions
              ? el("button", {
                  class: "rl-btn is-sm rl-tour-try-btn",
                  type: "button",
                  text: ch.tryLabel,
                  onClick: () => {
                    close();
                    ch.runTry();
                  },
                })
              : null,
          ]),
          el("div", { class: "rl-tour-footer-right" }, [
            chapterIdx > 0
              ? el("button", {
                  class: "rl-btn is-sm",
                  type: "button",
                  text: t("back", "Back"),
                  onClick: () => selectChapter(chapterIdx - 1),
                })
              : null,
            el("button", {
              class: "rl-btn is-primary is-sm",
              type: "button",
              text: isLast ? t("tourStart", "Start redlining") : t("next", "Next"),
              onClick: () => {
                if (isLast) close();
                else selectChapter(chapterIdx + 1);
              },
            }),
          ]),
        ]),
      ]
    );

    backdrop.appendChild(card);
    syncFrameUI();
    if (playing) startLoop();
  }

  function open(startIdx = 0) {
    if (backdrop) {
      selectChapter(startIdx);
      return;
    }
    const chapters = getChapters();
    chapterIdx = Math.max(0, Math.min(chapters.length - 1, startIdx));
    playing = !prefersReducedMotion();
    localFrame = playing ? 0 : Math.floor(chapters[chapterIdx].duration * 0.7);
    backdrop = el("div", {
      class: "rl-tour-backdrop",
      onClick: close,
    });
    root.appendChild(backdrop);
    window.addEventListener("keydown", onTourKeyDown, true);
    document.addEventListener("visibilitychange", onTourVisibilityChange);
    render(true);
  }

  function close() {
    if (!backdrop) return;
    stopLoop();
    window.removeEventListener("keydown", onTourKeyDown, true);
    document.removeEventListener("visibilitychange", onTourVisibilityChange);
    backdrop.remove();
    backdrop = null;
    stageCtrl = null;
    if (onFinish) onFinish();
  }

  function seek(idx, frame) {
    if (!backdrop) open(idx);
    setPlaying(false);
    selectChapter(idx, { frame });
  }

  return {
    open,
    close,
    seek,
    refresh: () => {
      if (backdrop) render(false);
    },
    setChapter: selectChapter,
    isOpen: () => Boolean(backdrop),
  };
}
