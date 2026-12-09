import { el, clear, svgIcon } from "./dom-builder.js";
import { createFrameScheduler } from "../core/raf.js";
import { snapAngle } from "../core/geometry.js";
import { createMagneticDockController } from "./magnetic-dock.js";
import {
  SHAPE_DEFS,
  DRAW_COLORS,
  DRAW_WIDTHS,
  hitTestHandle,
  hitTestDraw,
  resizeHandleCursor,
  moveDrawItem,
  applyResize,
  renderDrawItem,
  renderTypingDraft,
  createDrawDocument,
  shouldShowDrawCanvas,
  clientToPagePoint,
} from "../core/draw-engine.js";

const SHAPE_IDS = new Set(SHAPE_DEFS.map((s) => s.id));

export function createDrawStudio(root, { store, t, actions, onSend, onClose }) {
  const doc = createDrawDocument();
  let canvas = null;
  let ctx = null;
  let isEditing = false;
  let sending = false;
  let barWrap = null;
  let barInner = null;
  let bar = null;
  let magnetic = null;
  let menu = null;
  let openMenuKind = null; // null | "shapes" | "color" | "width"
  let typing = null; // { x, y, color, width, text }
  let caretVisible = true;
  let caretTimer = null;
  const redrawScheduler = createFrameScheduler(redraw, 60);

  let activeTool = "stroke";
  let lastShape = "arrow";
  let activeColor = DRAW_COLORS[0].value;
  let activeWidth = DRAW_WIDTHS[1].value;

  let draftItem = null;
  let draftAngleDeg = null;
  let dragMode = null; // null | draw | move | resize
  let resizeHandle = null;
  let dragStart = null;
  let dragOrigItem = null;

  let openMenuAnchor = null;

  function closeMenu() {
    if (menu) {
      menu.remove();
      menu = null;
    }
    if (openMenuAnchor) {
      openMenuAnchor.setAttribute("aria-expanded", "false");
      openMenuAnchor = null;
    }
    openMenuKind = null;
  }

  function syncDrawDockAttrs() {
    if (!barWrap) return;
    const settings = store.getState().settings;
    const drawDock = settings.drawDock || "top-center";
    const mainDock = settings.dock || "bottom-center";
    const sameEdge = drawDock.startsWith("top-") === mainDock.startsWith("top-");
    barWrap.dataset.dock = drawDock;
    barWrap.dataset.sameSlot = sameEdge ? "true" : "false";
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }

  function toPagePoint(ev) {
    return clientToPagePoint(ev.clientX, ev.clientY, window.scrollX || 0, window.scrollY || 0);
  }

  function scheduleRedraw() {
    if (!canvas || (!isEditing && doc.getItems().length === 0)) return;
    redrawScheduler.schedule();
  }

  function redraw() {
    if (!ctx || !canvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const sx = window.scrollX || 0;
    const sy = window.scrollY || 0;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(-sx, -sy);
    const selId = isEditing ? doc.getSelectedId() : null;
    for (const item of doc.getItems()) {
      renderDrawItem(ctx, item, { selected: isEditing && item.id === selId });
    }
    if (isEditing && draftItem) {
      renderDrawItem(ctx, draftItem, { selected: false });
      if (typeof draftAngleDeg === "number" && (draftItem.type === "line" || draftItem.type === "arrow")) {
        ctx.save();
        const label = `${draftAngleDeg}°`;
        ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
        const tw = ctx.measureText(label).width;
        const bx = draftItem.x2 + 12;
        const by = draftItem.y2 - 26;
        ctx.fillStyle = "rgba(14, 15, 19, 0.9)";
        ctx.fillRect(bx - 5, by - 4, tw + 10, 20);
        ctx.fillStyle = "#f3f2ee";
        ctx.textBaseline = "top";
        ctx.fillText(label, bx, by);
        ctx.restore();
      }
    }
    if (isEditing && typing) {
      renderTypingDraft(ctx, typing, caretVisible);
    }
    ctx.restore();
  }

  function stopCaretBlink() {
    if (caretTimer !== null) {
      clearInterval(caretTimer);
      caretTimer = null;
    }
    caretVisible = true;
  }

  function startCaretBlink() {
    stopCaretBlink();
    caretVisible = true;
    caretTimer = setInterval(() => {
      if (!typing) {
        stopCaretBlink();
        return;
      }
      caretVisible = !caretVisible;
      redraw();
    }, 530);
  }

  function commitTyping() {
    if (!typing) return;
    const draft = typing;
    typing = null;
    stopCaretBlink();
    if (draft.text !== "") {
      doc.add({
        type: "text",
        x: draft.x,
        y: draft.y,
        text: draft.text,
        color: draft.color,
        width: draft.width,
      });
      renderBar();
    }
    redraw();
  }

  function cancelTyping() {
    if (!typing) return;
    typing = null;
    stopCaretBlink();
    redraw();
  }

  function eraseAt(x, y) {
    const idx = hitTestDraw(doc.getItems(), x, y, 12);
    if (idx === -1) return false;
    doc.remove(doc.getItems()[idx].id);
    redraw();
    renderBar();
    return true;
  }

  function updateCursorAt(x, y) {
    if (!canvas) return;
    if (activeTool !== null) {
      canvas.style.cursor = activeTool === "text" ? "text" : "crosshair";
      return;
    }
    const items = doc.getItems();
    const selItem = items.find((it) => it.id === doc.getSelectedId());
    if (selItem) {
      const h = hitTestHandle(selItem, x, y);
      if (h) {
        canvas.style.cursor = resizeHandleCursor(h);
        return;
      }
    }
    canvas.style.cursor = hitTestDraw(items, x, y) !== -1 ? "move" : "default";
  }

  function onPointerDown(ev) {
    if (!isEditing || ev.button !== 0 || (magnetic && magnetic.isDragging())) return;
    if (menu) {
      closeMenu();
      return;
    }
    const { x, y } = toPagePoint(ev);
    if (activeTool !== "text" && typing !== null) {
      commitTyping();
    }

    if (activeTool === "eraser") {
      eraseAt(x, y);
      return;
    }

    if (activeTool === "step") {
      const created = doc.add({
        type: "step",
        x,
        y,
        step: doc.nextStepNumber(),
        color: activeColor,
        width: activeWidth,
      });
      doc.select(created.id);
      redraw();
      renderBar();
      return;
    }

    if (activeTool === "text") {
      ev.preventDefault();
      if (typing !== null) commitTyping();
      doc.select(null);
      typing = { x, y, color: activeColor, width: activeWidth, text: "" };
      if (canvas) canvas.focus({ preventScroll: true });
      startCaretBlink();
      redraw();
      return;
    }

    if (activeTool === null) {
      const items = doc.getItems();
      const selItem = items.find((it) => it.id === doc.getSelectedId());
      if (selItem) {
        const handle = hitTestHandle(selItem, x, y, 12);
        if (handle) {
          dragMode = "resize";
          resizeHandle = handle;
          dragStart = { x, y };
          dragOrigItem = JSON.parse(JSON.stringify(selItem));
          return;
        }
      }
      const hitIdx = hitTestDraw(items, x, y);
      if (hitIdx !== -1) {
        const hit = items[hitIdx];
        doc.select(hit.id);
        dragMode = "move";
        dragStart = { x, y };
        dragOrigItem = JSON.parse(JSON.stringify(hit));
        redraw();
        return;
      }
      doc.select(null);
      redraw();
      return;
    }

    dragMode = "draw";
    dragStart = { x, y };
    draftAngleDeg = null;
    if (activeTool === "stroke") {
      draftItem = { type: "stroke", points: [{ x, y }], color: activeColor, width: activeWidth };
    } else if (activeTool === "line" || activeTool === "arrow") {
      draftItem = { type: activeTool, x1: x, y1: y, x2: x, y2: y, color: activeColor, width: activeWidth };
    } else if (activeTool === "rect" || activeTool === "ellipse") {
      draftItem = { type: activeTool, x, y, w: 0, h: 0, color: activeColor, width: activeWidth };
    }
    redraw();
  }

  function onPointerMove(ev) {
    if (!isEditing || (magnetic && magnetic.isDragging())) return;
    const { x, y } = toPagePoint(ev);

    if (activeTool === "eraser" && ev.buttons === 1) {
      eraseAt(x, y);
      return;
    }

    if (!dragMode) {
      updateCursorAt(x, y);
      return;
    }

    if (dragMode === "draw" && draftItem) {
      if (draftItem.type === "stroke") {
        draftItem.points.push({ x, y });
      } else if (draftItem.type === "line" || draftItem.type === "arrow") {
        if (ev.shiftKey) {
          const snapped = snapAngle({ x: draftItem.x1, y: draftItem.y1 }, { x, y });
          draftItem.x2 = snapped.x;
          draftItem.y2 = snapped.y;
          draftAngleDeg = Math.round(
            ((Math.atan2(snapped.y - draftItem.y1, snapped.x - draftItem.x1) * 180) / Math.PI + 360) % 360
          );
        } else {
          draftItem.x2 = x;
          draftItem.y2 = y;
          draftAngleDeg = null;
        }
      } else if (draftItem.type === "rect" || draftItem.type === "ellipse") {
        draftItem.w = x - draftItem.x;
        draftItem.h = y - draftItem.y;
      }
      scheduleRedraw();
    } else if (dragMode === "move" && dragOrigItem && dragStart) {
      const moved = moveDrawItem(dragOrigItem, x - dragStart.x, y - dragStart.y);
      doc.update(dragOrigItem.id, moved, false);
      scheduleRedraw();
    } else if (dragMode === "resize" && dragOrigItem && resizeHandle) {
      const resized = applyResize(dragOrigItem, resizeHandle, x, y, ev.shiftKey);
      doc.update(dragOrigItem.id, resized, false);
      scheduleRedraw();
    }
  }

  function onPointerUp() {
    if (!dragMode) return;
    if (dragMode === "draw" && draftItem) {
      const tooSmall =
        (draftItem.type === "stroke" && (draftItem.points || []).length < 2) ||
        ((draftItem.type === "line" || draftItem.type === "arrow") &&
          Math.hypot(draftItem.x2 - draftItem.x1, draftItem.y2 - draftItem.y1) < 5) ||
        ((draftItem.type === "rect" || draftItem.type === "ellipse") &&
          Math.abs(draftItem.w) < 5 &&
          Math.abs(draftItem.h) < 5);

      if (!tooSmall) {
        const created = doc.add(draftItem);
        doc.select(created.id);
        activeTool = null;
      }
      draftItem = null;
      draftAngleDeg = null;
      renderBar();
    } else if ((dragMode === "move" || dragMode === "resize") && dragOrigItem) {
      const current = doc.getItems().find((it) => it.id === dragOrigItem.id);
      if (current) {
        doc.update(dragOrigItem.id, dragOrigItem, false);
        doc.update(dragOrigItem.id, current, true);
        renderBar();
      }
    }
    dragMode = null;
    resizeHandle = null;
    dragStart = null;
    dragOrigItem = null;
    redrawScheduler.cancel();
    redraw();
  }

  function onKeyDown(ev) {
    if (!isEditing || !canvas) return;
    if (typing !== null) {
      if (!ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.key === "Enter") {
          commitTyping();
        } else if (ev.key === "Escape") {
          cancelTyping();
        } else if (ev.key === "Backspace") {
          typing.text = Array.from(typing.text).slice(0, -1).join("");
          startCaretBlink();
          redraw();
        } else if (ev.key.length === 1) {
          typing.text += ev.key;
          startCaretBlink();
          redraw();
        }
      }
      return;
    }
    if ((ev.key === "Delete" || ev.key === "Backspace") && doc.getSelectedId()) {
      ev.preventDefault();
      doc.remove(doc.getSelectedId());
      redraw();
      renderBar();
    } else if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z") {
      ev.preventDefault();
      if (ev.shiftKey) doc.redo();
      else doc.undo();
      redraw();
      renderBar();
    }
  }

  function openFlyout(kind, anchor, rows, onPick, activeValue) {
    if (openMenuKind === kind) {
      closeMenu();
      return;
    }
    closeMenu();
    openMenuKind = kind;
    openMenuAnchor = anchor;
    if (anchor) anchor.setAttribute("aria-expanded", "true");
    menu = el("div", { class: "rl-dmenu", role: "menu" });

    for (const row of rows) {
      const isActive = row.value === activeValue;
      menu.appendChild(
        el(
          "button",
          {
            class: `rl-dmenu-item${isActive ? " is-active" : ""}`,
            type: "button",
            role: "menuitem",
            onClick: () => {
              closeMenu();
              onPick(row.value);
            },
          },
          [
            row.icon ? svgIcon(row.icon, 15) : null,
            row.color ? el("span", { class: "rl-dcolor-dot", style: { background: row.color } }) : null,
            row.width ? el("span", { class: "rl-dwidth-line", style: { height: `${row.width}px` } }) : null,
            el("span", { text: row.label }),
          ]
        )
      );
    }

    root.appendChild(menu);
    const ar = anchor.getBoundingClientRect();
    const mw = menu.offsetWidth || 156;
    const mh = menu.offsetHeight || 190;
    const left = Math.max(10, Math.min(window.innerWidth - mw - 10, ar.left + ar.width / 2 - mw / 2));
    const drawDock = store.getState().settings.drawDock || "top-center";
    const preferUp = drawDock.startsWith("bottom");
    const top = preferUp
      ? ar.top - mh - 8 >= 10
        ? ar.top - mh - 8
        : Math.min(window.innerHeight - mh - 10, ar.bottom + 8)
      : ar.bottom + 8 + mh < window.innerHeight
        ? ar.bottom + 8
        : Math.max(10, ar.top - mh - 8);
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  function renderBar() {
    if (!bar || (magnetic && magnetic.isDragging())) return;
    syncDrawDockAttrs();
    bar.setAttribute("aria-label", t("drawStudioAria", "Vector Drawing Studio"));
    clear(bar);

    const activeShapeDef = SHAPE_DEFS.find((s) => s.id === activeTool);
    const displayShapeDef = activeShapeDef || SHAPE_DEFS.find((s) => s.id === lastShape) || SHAPE_DEFS[1];
    const isShapeActive = Boolean(activeShapeDef);

    const toggleSimpleTool = (toolId) => {
      closeMenu();
      commitTyping();
      activeTool = activeTool === toolId ? null : toolId;
      doc.select(null);
      redraw();
      renderBar();
    };

    const grip = el(
      "button",
      {
        class: "rl-grip",
        type: "button",
        title: t("dragDrawDock", "Drag to move draw bar · Double-click to recenter"),
        "aria-label": t("drawDockMoveAria", "Move drawing toolbar"),
      },
      [svgIcon("grip", 14)]
    );
    grip.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      if (magnetic) magnetic.startDrag(ev, { immediate: true });
    });
    grip.addEventListener("dblclick", (ev) => {
      ev.preventDefault();
      if (magnetic) magnetic.animateDockTo("top-center");
    });

    const toolGroup = el("div", { class: "rl-seg-track" });

    toolGroup.appendChild(
      el(
        "button",
        {
          class: `rl-tool-btn is-icon${activeTool === "stroke" ? " is-active" : ""}`,
          type: "button",
          title: t("drawBrush", "Brush"),
          "aria-label": t("drawBrush", "Brush"),
          onClick: () => toggleSimpleTool("stroke"),
        },
        [svgIcon("draw", 15)]
      )
    );

    const shapesBtn = el(
      "button",
      {
        class: `rl-tool-btn rl-tool-grouped${isShapeActive ? " is-active" : ""}`,
        type: "button",
        title: t("drawShapes", "Shapes"),
        "aria-label": t("drawShapes", "Shapes"),
        "aria-haspopup": "menu",
        "aria-expanded": String(openMenuKind === "shapes"),
        onClick: () => {
          commitTyping();
          openFlyout(
            "shapes",
            shapesBtn,
            SHAPE_DEFS.map((def) => ({
              value: def.id,
              icon: def.icon,
              label: t(def.labelKey, def.fallback),
            })),
            (picked) => {
              lastShape = picked;
              activeTool = picked;
              doc.select(null);
              redraw();
              renderBar();
            },
            isShapeActive ? activeTool : null
          );
        },
      },
      [svgIcon(displayShapeDef.icon, 15), el("span", { class: "rl-dchev" }, [svgIcon("chevronDown", 11)])]
    );
    toolGroup.appendChild(shapesBtn);

    toolGroup.appendChild(
      el(
        "button",
        {
          class: `rl-tool-btn is-icon${activeTool === "eraser" ? " is-active" : ""}`,
          type: "button",
          title: t("drawErase", "Erase"),
          "aria-label": t("drawErase", "Erase"),
          onClick: () => toggleSimpleTool("eraser"),
        },
        [svgIcon("eraser", 15)]
      )
    );

    toolGroup.appendChild(
      el(
        "button",
        {
          class: `rl-tool-btn is-icon${activeTool === "text" ? " is-active" : ""}`,
          type: "button",
          title: t("drawText", "Text"),
          "aria-label": t("drawText", "Text"),
          onClick: () => toggleSimpleTool("text"),
        },
        [svgIcon("text", 15)]
      )
    );

    toolGroup.appendChild(
      el(
        "button",
        {
          class: `rl-tool-btn is-icon${activeTool === null ? " is-active" : ""}`,
          type: "button",
          title: t("drawSelect", "Select & adjust points"),
          "aria-label": t("drawSelect", "Select & adjust points"),
          onClick: () => {
            closeMenu();
            commitTyping();
            activeTool = null;
            renderBar();
          },
        },
        [svgIcon("pointer", 15)]
      )
    );

    const colorBtn = el(
      "button",
      {
        class: "rl-tool-btn rl-tool-grouped",
        type: "button",
        title: t("drawColor", "Color"),
        "aria-label": t("drawColor", "Color"),
        "aria-haspopup": "menu",
        onClick: () => {
          openFlyout(
            "color",
            colorBtn,
            DRAW_COLORS.map((c) => ({ value: c.value, color: c.value, label: t(c.labelKey, c.name) })),
            (val) => {
              activeColor = val;
              if (typing) {
                typing.color = val;
                redraw();
              }
              renderBar();
            },
            activeColor
          );
        },
      },
      [
        el("span", { class: "rl-dcolor-dot", style: { background: activeColor } }),
        el("span", { class: "rl-dchev" }, [svgIcon("chevronDown", 11)]),
      ]
    );

    const widthBtn = el(
      "button",
      {
        class: "rl-tool-btn rl-tool-grouped",
        type: "button",
        title: t("drawWidth", "Thickness"),
        "aria-label": t("drawWidth", "Thickness"),
        "aria-haspopup": "menu",
        onClick: () => {
          openFlyout(
            "width",
            widthBtn,
            DRAW_WIDTHS.map((w) => ({ value: w.value, width: w.value, label: t(w.labelKey, w.fallback) })),
            (val) => {
              activeWidth = val;
              renderBar();
            },
            activeWidth
          );
        },
      },
      [
        el("span", { class: "rl-dwidth-line", style: { width: "16px", height: `${activeWidth}px` } }),
        el("span", { class: "rl-dchev" }, [svgIcon("chevronDown", 11)]),
      ]
    );

    const undoBtn = el(
      "button",
      {
        class: "rl-icon-btn",
        type: "button",
        disabled: !doc.canUndo(),
        title: t("drawUndo", "Undo"),
        "aria-label": t("drawUndo", "Undo"),
        onClick: () => {
          closeMenu();
          commitTyping();
          doc.undo();
          redraw();
          renderBar();
        },
      },
      [svgIcon("undo", 15)]
    );

    const redoBtn = el(
      "button",
      {
        class: "rl-icon-btn",
        type: "button",
        disabled: !doc.canRedo(),
        title: t("drawRedo", "Redo"),
        "aria-label": t("drawRedo", "Redo"),
        onClick: () => {
          closeMenu();
          commitTyping();
          doc.redo();
          redraw();
          renderBar();
        },
      },
      [svgIcon("redo", 15)]
    );

    const clearBtn = el(
      "button",
      {
        class: "rl-icon-btn is-danger",
        type: "button",
        disabled: doc.getItems().length === 0,
        title: t("drawClear", "Clear drawings"),
        "aria-label": t("drawClear", "Clear drawings"),
        onClick: () => {
          closeMenu();
          cancelTyping();
          doc.clear();
          redraw();
          renderBar();
        },
      },
      [svgIcon("trash", 15)]
    );

    const sendBtn = el(
      "button",
      {
        class: "rl-btn is-primary is-sm",
        type: "button",
        disabled: sending || (doc.getItems().length === 0 && !typing?.text),
        onClick: () => {
          if (sending) return;
          closeMenu();
          commitTyping();
          const items = doc.serialize();
          doc.select(null);
          redraw();
          const dataUrl = canvas ? canvas.toDataURL("image/png") : "";
          sending = true;
          renderBar();
          Promise.resolve(onSend ? onSend({ items, dataUrl, width: window.innerWidth, height: window.innerHeight }) : undefined)
            .catch(() => {})
            .finally(() => {
              sending = false;
              renderBar();
            });
        },
      },
      [svgIcon("send", 13), el("span", { text: t("sendSketch", "Send Sketch") })]
    );

    const closeBtn = el(
      "button",
      {
        class: "rl-icon-btn",
        type: "button",
        title: t("drawExit", "Exit canvas"),
        "aria-label": t("drawExit", "Exit canvas"),
        onClick: () => {
          closeMenu();
          commitTyping();
          if (onClose) onClose();
        },
      },
      [svgIcon("close", 15)]
    );

    bar.appendChild(grip);
    bar.appendChild(toolGroup);
    bar.appendChild(el("span", { class: "rl-divider" }));
    bar.appendChild(colorBtn);
    bar.appendChild(widthBtn);
    bar.appendChild(el("span", { class: "rl-divider" }));
    bar.appendChild(undoBtn);
    bar.appendChild(redoBtn);
    bar.appendChild(clearBtn);
    bar.appendChild(sendBtn);
    bar.appendChild(closeBtn);

    if (canvas) {
      canvas.style.cursor = activeTool === null ? "default" : activeTool === "text" ? "text" : "crosshair";
    }
  }

  function ensureCanvas() {
    if (canvas) return;
    canvas = el("canvas", { class: "rl-draw-canvas", tabindex: "-1" });
    root.appendChild(canvas);
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("scroll", scheduleRedraw, { passive: true, capture: true });
    resizeCanvas();
  }

  function removeCanvas() {
    redrawScheduler.cancel();
    if (!canvas) return;
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.remove();
    canvas = null;
    ctx = null;
    window.removeEventListener("resize", resizeCanvas);
    window.removeEventListener("scroll", scheduleRedraw, { capture: true });
  }

  function syncCanvasVisibility() {
    const st = store.getState();
    const visible = shouldShowDrawCanvas({
      active: isEditing,
      itemCount: doc.getItems().length,
      pinsHidden: Boolean(st.pinsHidden),
      minimized: Boolean(st.minimized),
    });
    if (!visible) {
      removeCanvas();
      return;
    }
    ensureCanvas();
    canvas.classList.toggle("is-passive", !isEditing);
    if (!isEditing) {
      canvas.style.cursor = "default";
    } else {
      canvas.style.cursor = activeTool === null ? "default" : activeTool === "text" ? "text" : "crosshair";
    }
    redraw();
  }

  function open() {
    if (isEditing) return;
    isEditing = true;
    ensureCanvas();
    canvas.classList.remove("is-passive");
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerUp, true);
    window.addEventListener("keydown", onKeyDown, true);

    barWrap = el("div", { class: "rl-draw-wrap" });
    barInner = el("div", { class: "rl-draw-inner" });
    bar = el("div", {
      class: "rl-draw-bar",
      role: "toolbar",
      "aria-label": t("drawStudioAria", "Vector Drawing Studio"),
    });
    barInner.appendChild(bar);
    barWrap.appendChild(barInner);

    magnetic = createMagneticDockController(root, {
      wrap: barWrap,
      inner: barInner,
      barEl: bar,
      getDock: () => store.getState().settings.drawDock || "top-center",
      setDock: (nextDock) => {
        if (actions && typeof actions.setDrawDock === "function") {
          actions.setDrawDock(nextDock);
        } else {
          store.updateSettings({ drawDock: nextDock });
        }
      },
      defaultDock: "top-center",
      t,
      getAvoidDock: () => store.getState().settings.dock,
      onDragStart: () => {
        closeMenu();
        commitTyping();
      },
      onDragEnd: () => {
        syncDrawDockAttrs();
      },
    });

    bar.addEventListener("pointerdown", (ev) => {
      if (ev.target === bar) {
        magnetic.startDrag(ev, { immediate: false });
      }
    });

    root.appendChild(barWrap);
    renderBar();
    redraw();
  }

  function close() {
    closeMenu();
    commitTyping();
    draftItem = null;
    draftAngleDeg = null;
    dragMode = null;
    resizeHandle = null;
    dragStart = null;
    dragOrigItem = null;
    doc.select(null);
    isEditing = false;

    if (magnetic) {
      magnetic.destroy();
      magnetic = null;
    }
    if (canvas) {
      canvas.removeEventListener("pointerdown", onPointerDown);
    }
    if (barWrap) {
      barWrap.remove();
      barWrap = null;
      barInner = null;
      bar = null;
    }
    window.removeEventListener("pointermove", onPointerMove, true);
    window.removeEventListener("pointerup", onPointerUp, true);
    window.removeEventListener("keydown", onKeyDown, true);
    redrawScheduler.cancel();
    syncCanvasVisibility();
  }

  const unsub = store.subscribe((st, changed) => {
    if (changed.includes("mode") || changed.includes("minimized")) {
      if (st.mode === "draw" && !st.minimized) open();
      else close();
      return;
    }
    if (changed.includes("pinsHidden")) {
      syncCanvasVisibility();
      return;
    }
    if (changed.includes("settings") && barWrap) {
      syncDrawDockAttrs();
      renderBar();
    }
  });

  return {
    open,
    close,
    isTyping: () => typing !== null,
    getDocument: () => doc,
    animateDrawDockTo: (target) => magnetic && magnetic.animateDockTo(target),
    setTool: (tool) => {
      commitTyping();
      if (SHAPE_IDS.has(tool)) lastShape = tool;
      activeTool = tool;
      renderBar();
    },
    destroy() {
      unsub();
      close();
      removeCanvas();
    },
  };
}
