import { el, clear, svgIcon } from "./dom-builder.js";
import { formatHotkey } from "../core/hotkeys.js";
import { createMagneticDockController } from "./magnetic-dock.js";

export function createDock(root, { store, t, actions }) {
  const wrap = el("div", { class: "rl-dock-wrap" });
  const inner = el("div", { class: "rl-dock-inner" });
  const ribbonSlot = el("div", { class: "rl-ribbon-slot" });
  const dockEl = el("div", {
    class: "rl-dock",
    role: "toolbar",
    "aria-label": t("toolbarAria", "Redline Atelier Toolbar"),
  });
  inner.appendChild(ribbonSlot);
  inner.appendChild(dockEl);
  wrap.appendChild(inner);
  root.appendChild(wrap);

  const puck = el("button", {
    class: "rl-puck",
    type: "button",
    style: { display: "none" },
    onClick: () => actions.setMinimized(false),
  });
  root.appendChild(puck);

  let vpMenu = null;
  let vpAnchorBtn = null;

  function closeVpMenu() {
    if (vpMenu) {
      vpMenu.remove();
      vpMenu = null;
    }
  }

  const magnetic = createMagneticDockController(root, {
    wrap,
    inner,
    barEl: dockEl,
    getDock: () => store.getState().settings.dock,
    setDock: (nextDock) => actions.setDock(nextDock),
    defaultDock: "bottom-center",
    t,
    onDragStart: () => {
      closeVpMenu();
      store.setState({ viewportMenuOpen: false });
    },
  });

  dockEl.addEventListener("pointerdown", (ev) => {
    if (ev.target === dockEl || ev.target.closest(".rl-brand-mark")) {
      magnetic.startDrag(ev, { immediate: false });
    }
  });

  function renderRibbon(state) {
    clear(ribbonSlot);
    const { mode, rulerOn, groupSelection, viewportWidth } = state;

    let tag = "";
    let hint = "";
    let extraBtn = null;

    if (mode === "comment") {
      tag = t("modeComment", "Comment");
      hint = t("hintComment", "Click any element to drop a pin · Hold Alt to measure");
    } else if (mode === "adjust") {
      tag = t("modeAdjust", "Style Workbench");
      hint = t("hintAdjust", "Click an element to inspect Box Model, Tokens & CSS");
    } else if (mode === "group") {
      tag = `${t("modeGroup", "Group")} (${groupSelection.length})`;
      hint = t("hintGroup", "Select multiple elements, then annotate them together");
      if (groupSelection.length >= 2) {
        extraBtn = el("button", {
          class: "rl-ribbon-action is-primary",
          type: "button",
          text: t("groupConfirm", "Comment on {n}", { n: groupSelection.length }),
          onClick: () => actions.confirmGroup(),
        });
      }
    } else if (mode === "draw") {
      tag = t("modeDraw", "Draw Studio");
      hint = t("hintDraw", "Sketch callouts · Hold Shift for 15° snap · Esc to exit");
    } else if (mode === "audit") {
      tag = t("modeAudit", "A11y Audit");
      hint = t("hintAudit", "Review contrast, alt text, tap targets & overflow");
    } else if (rulerOn) {
      tag = t("ruler", "Optical Ruler");
      hint = t("hintRuler", "Hover elements to inspect Margin, Padding & Flex Gaps");
    } else if (viewportWidth) {
      tag = `${viewportWidth}px`;
      hint = t("hintViewport", "Preview viewport width active");
      extraBtn = el("button", {
        class: "rl-ribbon-action",
        type: "button",
        text: t("reset", "Reset"),
        onClick: () => actions.setViewport(null),
      });
    } else {
      return;
    }

    const bar = el("div", { class: "rl-ribbon" }, [
      el("span", { class: "rl-ribbon-tag", text: tag }),
      el("span", { class: "rl-ribbon-sep", text: "·" }),
      el("span", { class: "rl-ribbon-hint", text: hint }),
      extraBtn,
      mode !== "idle" || rulerOn
        ? el("button", {
            class: "rl-ribbon-action",
            type: "button",
            text: "Esc",
            onClick: () => actions.exitMode(),
          })
        : null,
    ]);
    ribbonSlot.appendChild(bar);
  }

  function renderVpMenu(state) {
    closeVpMenu();
    if (!state.viewportMenuOpen || !vpAnchorBtn || magnetic.isDragging()) return;
    const rect = vpAnchorBtn.getBoundingClientRect();
    const isTop = state.settings.dock.startsWith("top");
    const menu = el("div", { class: "rl-vp-menu" });

    const presets = [
      { label: t("viewportReset", "Full width"), width: null },
      ...state.settings.viewportPresets.map((w) => ({
        label:
          w <= 430
            ? t("vpMobile", "Mobile")
            : w <= 840
              ? t("vpTablet", "Tablet")
              : w <= 1300
                ? t("vpLaptop", "Laptop")
                : t("vpDesktop", "Desktop"),
        width: w,
      })),
    ];

    for (const p of presets) {
      const selected = state.viewportWidth === p.width;
      menu.appendChild(
        el(
          "button",
          {
            class: `rl-vp-item${selected ? " is-selected" : ""}`,
            type: "button",
            onClick: () => {
              actions.setViewport(p.width);
              store.setState({ viewportMenuOpen: false });
            },
          },
          [
            el("span", { text: p.label }),
            el("span", { class: "rl-mono", text: p.width ? `${p.width}px` : "100%" }),
          ]
        )
      );
    }

    const left = Math.max(10, Math.min(window.innerWidth - 220, rect.left + rect.width / 2 - 105));
    menu.style.left = `${Math.round(left)}px`;
    if (isTop) {
      menu.style.top = `${Math.round(rect.bottom + 8)}px`;
    } else {
      menu.style.bottom = `${Math.round(window.innerHeight - rect.top + 8)}px`;
    }

    vpMenu = menu;
    root.appendChild(menu);
  }

  function themeDisplayName(theme) {
    if (theme === "light") return t("themeLight", "Light");
    if (theme === "hc") return t("themeContrast", "High contrast");
    return t("themeDark", "Dark");
  }

  function render() {
    if (magnetic.isDragging()) return;
    const state = store.getState();
    const { settings, mode, rulerOn, pinsHidden, minimized, pins, ledgerOpen, viewportWidth } = state;
    const openCount = pins.filter((p) => !p.resolved && p.kind !== "draw").length;

    dockEl.setAttribute("aria-label", t("toolbarAria", "Redline Atelier Toolbar"));

    if (minimized) {
      wrap.style.display = "none";
      closeVpMenu();
      clear(puck);
      puck.style.display = "flex";
      puck.setAttribute("title", t("toolbarHiddenTitle", "Show toolbar"));
      puck.appendChild(el("span", { class: "rl-brand-mark" }, [svgIcon("brand", 13)]));
      puck.appendChild(el("span", { text: "Redline" }));
      if (openCount > 0) {
        puck.appendChild(el("span", { class: "rl-count", text: String(openCount) }));
      }
      return;
    }

    puck.style.display = "none";
    wrap.style.display = "flex";
    wrap.dataset.dock = settings.dock;

    renderRibbon(state);
    clear(dockEl);

    const grip = el(
      "button",
      {
        class: "rl-grip",
        type: "button",
        title: t("dragDock", "Drag to move toolbar · Double-click to recenter"),
        "aria-label": t("toolbarMoveAria", "Move toolbar"),
      },
      [svgIcon("grip", 14)]
    );
    grip.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      magnetic.startDrag(ev, { immediate: true });
    });
    grip.addEventListener("dblclick", (ev) => {
      ev.preventDefault();
      magnetic.animateDockTo("bottom-center");
    });

    const brand = el(
      "div",
      {
        class: "rl-brand-mark",
        title: t("dragDockBrand", "Redline Atelier · Drag to move"),
      },
      [svgIcon("brand", 14)]
    );

    const hk = settings.hotkeys;
    const primaryTrack = el(
      "div",
      { class: "rl-seg-track", role: "group", "aria-label": t("primaryToolsAria", "Primary Tools") },
      [
        toolBtn({
          icon: "comment",
          label: t("commentTool", "Comment"),
          kbd: formatHotkey(hk.comment),
          active: mode === "comment",
          title: `${t("commentTool", "Comment")} (${formatHotkey(hk.comment)})`,
          onClick: () => actions.toggleMode("comment"),
        }),
        toolBtn({
          icon: "sliders",
          label: t("adjustTool", "Style"),
          kbd: formatHotkey(hk.adjust),
          active: mode === "adjust",
          title: `${t("modeAdjust", "Style Workbench")} (${formatHotkey(hk.adjust)})`,
          onClick: () => actions.toggleMode("adjust"),
        }),
        toolBtn({
          icon: "draw",
          label: t("drawTool", "Draw"),
          kbd: formatHotkey(hk.draw),
          active: mode === "draw",
          title: `${t("modeDraw", "Draw Studio")} (${formatHotkey(hk.draw)})`,
          onClick: () => actions.toggleMode("draw"),
        }),
      ]
    );

    const groupBtn = toolBtn({
      icon: "group",
      iconOnly: true,
      active: mode === "group",
      title: `${t("toolGroup", "Multi-element group")} (${formatHotkey(hk.group)})`,
      onClick: () => actions.toggleMode("group"),
    });
    const rulerBtn = toolBtn({
      icon: "ruler",
      iconOnly: true,
      passive: rulerOn,
      title: `${t("toolRuler", "Optical Box-Model Ruler")} (${formatHotkey(hk.ruler)})`,
      onClick: () => actions.toggleRuler(),
    });
    const auditBtn = toolBtn({
      icon: "audit",
      iconOnly: true,
      active: mode === "audit",
      title: `${t("toolAudit", "Page A11y & Overflow Audit")} (${formatHotkey(hk.audit)})`,
      onClick: () => actions.toggleMode("audit"),
    });

    const ledgerBtn = el(
      "button",
      {
        class: `rl-tool-btn has-count${ledgerOpen ? " is-passive" : ""}`,
        type: "button",
        title: `${t("toolLedger", "Pin Ledger")} (${formatHotkey(hk.ledger)})`,
        "aria-label": `${t("toolLedger", "Pin Ledger")} (${openCount})`,
        "aria-pressed": String(Boolean(ledgerOpen)),
        onClick: () => actions.toggleLedger(),
      },
      [svgIcon("ledger", 15), el("span", { class: "rl-count", text: String(openCount) })]
    );

    vpAnchorBtn = toolBtn({
      icon: "viewport",
      iconOnly: !viewportWidth,
      label: viewportWidth ? `${viewportWidth}` : "",
      passive: Boolean(viewportWidth || state.viewportMenuOpen),
      title: t("viewportLabel", "Preview width"),
      onClick: () => store.setState({ viewportMenuOpen: !store.getState().viewportMenuOpen }),
    });

    const themeIcon =
      settings.theme === "light" ? "themeLight" : settings.theme === "hc" ? "themeHc" : "themeDark";
    const themeBtn = toolBtn({
      icon: themeIcon,
      iconOnly: true,
      title: t("toolThemeCycle", "Theme: {theme} (click to cycle)", {
        theme: themeDisplayName(settings.theme),
      }),
      onClick: () => actions.cycleTheme(),
    });

    const hideBtn = toolBtn({
      icon: pinsHidden ? "eyeOff" : "eye",
      iconOnly: true,
      passive: pinsHidden,
      title: `${t("eyeTitle", "Show/hide pins")} (${formatHotkey(hk.hidePins)})`,
      onClick: () => actions.togglePinsHidden(),
    });

    const minBtn = toolBtn({
      icon: "minimize",
      iconOnly: true,
      title: t("toolbarHideTitle", "Hide toolbar"),
      onClick: () => actions.setMinimized(true),
    });

    dockEl.appendChild(grip);
    dockEl.appendChild(brand);
    dockEl.appendChild(primaryTrack);
    dockEl.appendChild(el("span", { class: "rl-divider" }));
    dockEl.appendChild(groupBtn);
    dockEl.appendChild(rulerBtn);
    dockEl.appendChild(auditBtn);
    dockEl.appendChild(ledgerBtn);
    dockEl.appendChild(el("span", { class: "rl-divider" }));
    dockEl.appendChild(vpAnchorBtn);
    dockEl.appendChild(themeBtn);
    dockEl.appendChild(hideBtn);
    dockEl.appendChild(minBtn);

    renderVpMenu(state);
  }

  function toolBtn({ icon, label, kbd, iconOnly, active, passive, title, onClick }) {
    const classes = ["rl-tool-btn"];
    if (iconOnly) classes.push("is-icon");
    if (active) classes.push("is-active");
    else if (passive) classes.push("is-passive");

    return el(
      "button",
      {
        class: classes.join(" "),
        type: "button",
        title: title || label || "",
        "aria-label": title || label || icon,
        "aria-pressed": String(Boolean(active || passive)),
        onClick,
      },
      [
        svgIcon(icon, 15),
        !iconOnly && label ? el("span", { class: "rl-btn-text", text: label }) : null,
        !iconOnly && kbd ? el("span", { class: "rl-kbd", text: kbd }) : null,
      ]
    );
  }

  const unsub = store.subscribe(render);
  render();

  return {
    render,
    closeVpMenu,
    animateDockTo: (target) => magnetic.animateDockTo(target),
    isDragging: () => magnetic.isDragging(),
    destroy() {
      magnetic.destroy();
      unsub();
      closeVpMenu();
      wrap.remove();
      puck.remove();
    },
  };
}
