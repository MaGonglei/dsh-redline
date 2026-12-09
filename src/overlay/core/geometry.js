// SPDX-License-Identifier: MIT
// Pure geometry math: collision-free popover placement, Figma spacing guides, box-model bands, angle snapping, edge clustering.

export function roundPx(value) {
  return Math.round(Number(value) || 0);
}

export function clampAxis(desired, size, extent, margin = 12) {
  const max = Math.max(margin, extent - size - margin);
  return Math.max(margin, Math.min(max, desired));
}

export function boxOfRect(rect) {
  const left = Number(rect?.left) || 0;
  const top = Number(rect?.top) || 0;
  const width = Math.max(0, Number(rect?.width) || 0);
  const height = Math.max(0, Number(rect?.height) || 0);
  return {
    left,
    top,
    width,
    height,
    right: rect?.right != null ? Number(rect.right) : left + width,
    bottom: rect?.bottom != null ? Number(rect.bottom) : top + height,
  };
}

export function placePopover(anchorRect, panelSize, viewport, margin = 14) {
  const a = boxOfRect(anchorRect);
  const pw = Math.max(120, Number(panelSize?.width) || 340);
  const ph = Math.max(100, Number(panelSize?.height) || 260);
  const vw = Math.max(320, Number(viewport?.width) || 1280);
  const vh = Math.max(320, Number(viewport?.height) || 800);
  const gap = 14;

  const spaceRight = vw - a.right - margin;
  const spaceLeft = a.left - margin;
  const spaceBottom = vh - a.bottom - margin;
  const spaceTop = a.top - margin;

  let chosen;
  if (spaceRight >= pw + gap) {
    chosen = { side: "right", x: a.right + gap, y: a.top };
  } else if (spaceLeft >= pw + gap) {
    chosen = { side: "left", x: a.left - pw - gap, y: a.top };
  } else if (spaceBottom >= ph + gap) {
    chosen = { side: "bottom", x: a.left + (a.width - pw) / 2, y: a.bottom + gap };
  } else if (spaceTop >= ph + gap) {
    chosen = { side: "top", x: a.left + (a.width - pw) / 2, y: a.top - ph - gap };
  } else if (spaceRight >= spaceLeft) {
    chosen = { side: "right", x: a.right + gap, y: a.top };
  } else {
    chosen = { side: "top", x: a.left + (a.width - pw) / 2, y: a.top - ph - gap };
  }

  return {
    left: Math.round(clampAxis(chosen.x, pw, vw, margin)),
    top: Math.round(clampAxis(chosen.y, ph, vh, margin)),
    side: chosen.side,
  };
}

function overlapCenter(start, end, otherStart, otherEnd) {
  const lo = Math.max(start, otherStart);
  const hi = Math.min(end, otherEnd);
  if (hi > lo) return (lo + hi) / 2;
  return (start + end) / 2;
}

function makeVerticalGuide(side, x, y1, y2, extStart, extEnd) {
  const from = Math.min(y1, y2);
  const to = Math.max(y1, y2);
  const distance = roundPx(to - from);
  if (distance <= 0) return null;
  const extensions = [];
  if (extStart !== undefined && extEnd !== undefined && Math.abs(extEnd - extStart) > 1) {
    extensions.push({
      axis: "h",
      x: Math.min(extStart, extEnd),
      y: y2,
      length: Math.abs(extEnd - extStart),
    });
  }
  return { side, axis: "v", x, start: from, end: to, distance, extensions };
}

function makeHorizontalGuide(side, y, x1, x2, extStart, extEnd) {
  const from = Math.min(x1, x2);
  const to = Math.max(x1, x2);
  const distance = roundPx(to - from);
  if (distance <= 0) return null;
  const extensions = [];
  if (extStart !== undefined && extEnd !== undefined && Math.abs(extEnd - extStart) > 1) {
    extensions.push({
      axis: "v",
      x: x2,
      y: Math.min(extStart, extEnd),
      length: Math.abs(extEnd - extStart),
    });
  }
  return { side, axis: "h", y, start: from, end: to, distance, extensions };
}

export function measureBetween(rectA, rectB) {
  const a = boxOfRect(rectA);
  const b = boxOfRect(rectB);
  const guides = [];

  const aInsideB = a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
  const bInsideA = b.left >= a.left && b.right <= a.right && b.top >= a.top && b.bottom <= a.bottom;

  if (aInsideB || bInsideA) {
    const inner = aInsideB ? a : b;
    const outer = aInsideB ? b : a;
    const cx = inner.left + inner.width / 2;
    const cy = inner.top + inner.height / 2;
    for (const g of [
      makeVerticalGuide("top", cx, outer.top, inner.top),
      makeVerticalGuide("bottom", cx, inner.bottom, outer.bottom),
      makeHorizontalGuide("left", cy, outer.left, inner.left),
      makeHorizontalGuide("right", cy, inner.right, outer.right),
    ]) {
      if (g) guides.push(g);
    }
    return guides;
  }

  const cx = overlapCenter(a.left, a.right, b.left, b.right);
  const cy = overlapCenter(a.top, a.bottom, b.top, b.bottom);
  const xOverlaps = Math.min(a.right, b.right) > Math.max(a.left, b.left);
  const yOverlaps = Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);

  if (b.bottom <= a.top) {
    const g = makeVerticalGuide("top", cx, b.bottom, a.top, xOverlaps ? undefined : cx, xOverlaps ? undefined : cx < b.left ? b.left : b.right);
    if (g) guides.push(g);
  } else if (b.top >= a.bottom) {
    const g = makeVerticalGuide("bottom", cx, a.bottom, b.top, xOverlaps ? undefined : cx, xOverlaps ? undefined : cx < b.left ? b.left : b.right);
    if (g) guides.push(g);
  }

  if (b.right <= a.left) {
    const g = makeHorizontalGuide("left", cy, b.right, a.left, yOverlaps ? undefined : cy, yOverlaps ? undefined : cy < b.top ? b.top : b.bottom);
    if (g) guides.push(g);
  } else if (b.left >= a.right) {
    const g = makeHorizontalGuide("right", cy, a.right, b.left, yOverlaps ? undefined : cy, yOverlaps ? undefined : cy < b.top ? b.top : b.bottom);
    if (g) guides.push(g);
  }

  if (guides.length === 0) {
    const td = makeVerticalGuide("top", cx, a.top, b.top);
    const ld = makeHorizontalGuide("left", cy, a.left, b.left);
    if (td) guides.push(td);
    if (ld) guides.push(ld);
  }

  return guides;
}

export function toSpacing(guides, targetMeta) {
  if (!Array.isArray(guides) || guides.length === 0) return null;
  const out = {
    to: targetMeta?.label || "",
    selector: targetMeta?.selector || "",
    parent: Boolean(targetMeta?.parent),
  };
  for (const g of guides) {
    if (g && g.side && Number.isFinite(g.distance)) out[g.side] = g.distance;
  }
  return out;
}

function pxNum(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

export function boxModelOf(el, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
  if (!el || !getStyle) return null;
  const cs = getStyle(el);
  if (!cs) return null;
  return {
    margin: {
      top: pxNum(cs.marginTop),
      right: pxNum(cs.marginRight),
      bottom: pxNum(cs.marginBottom),
      left: pxNum(cs.marginLeft),
    },
    padding: {
      top: pxNum(cs.paddingTop),
      right: pxNum(cs.paddingRight),
      bottom: pxNum(cs.paddingBottom),
      left: pxNum(cs.paddingLeft),
    },
    border: {
      top: pxNum(cs.borderTopWidth),
      right: pxNum(cs.borderRightWidth),
      bottom: pxNum(cs.borderBottomWidth),
      left: pxNum(cs.borderLeftWidth),
    },
    display: cs.display || "",
    flexDirection: cs.flexDirection || "row",
    rowGap: pxNum(cs.rowGap),
    columnGap: pxNum(cs.columnGap),
  };
}

export function marginBandsFor(box, model) {
  if (!model) return [];
  const { margin: m } = model;
  const bands = [];
  if (m.top > 0) bands.push({ kind: "margin", side: "top", value: roundPx(m.top), left: box.left, top: box.top - m.top, width: box.width, height: m.top });
  if (m.bottom > 0) bands.push({ kind: "margin", side: "bottom", value: roundPx(m.bottom), left: box.left, top: box.bottom, width: box.width, height: m.bottom });
  if (m.left > 0) bands.push({ kind: "margin", side: "left", value: roundPx(m.left), left: box.left - m.left, top: box.top, width: m.left, height: box.height });
  if (m.right > 0) bands.push({ kind: "margin", side: "right", value: roundPx(m.right), left: box.right, top: box.top, width: m.right, height: box.height });
  return bands;
}

export function paddingBandsFor(box, model) {
  if (!model) return [];
  const { padding: p, border: b } = model;
  const il = box.left + b.left;
  const it = box.top + b.top;
  const iw = Math.max(0, box.width - b.left - b.right);
  const ih = Math.max(0, box.height - b.top - b.bottom);
  const bands = [];
  if (p.top > 0) bands.push({ kind: "padding", side: "top", value: roundPx(p.top), left: il, top: it, width: iw, height: p.top });
  if (p.bottom > 0) bands.push({ kind: "padding", side: "bottom", value: roundPx(p.bottom), left: il, top: it + ih - p.bottom, width: iw, height: p.bottom });
  if (p.left > 0) bands.push({ kind: "padding", side: "left", value: roundPx(p.left), left: il, top: it + p.top, width: p.left, height: Math.max(0, ih - p.top - p.bottom) });
  if (p.right > 0) bands.push({ kind: "padding", side: "right", value: roundPx(p.right), left: il + iw - p.right, top: it + p.top, width: p.right, height: Math.max(0, ih - p.top - p.bottom) });
  return bands;
}

export function gapBandsFor(el, model) {
  if (!el || !model) return [];
  if (!model.display.includes("flex") && !model.display.includes("grid")) return [];
  if (model.rowGap <= 0 && model.columnGap <= 0) return [];
  const children = [...el.children]
    .map((c) => boxOfRect(c.getBoundingClientRect()))
    .filter((r) => r.width > 0 && r.height > 0);
  if (children.length < 2) return [];
  const bands = [];
  for (let i = 0; i < children.length - 1 && bands.length < 24; i += 1) {
    const a = children[i];
    const b = children[i + 1];
    const sameRow = Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
    if (sameRow && b.left > a.right && model.columnGap > 0) {
      const gapW = b.left - a.right;
      if (gapW <= model.columnGap + 4) {
        bands.push({
          kind: "gap",
          side: "column",
          value: roundPx(gapW),
          left: a.right,
          top: Math.max(a.top, b.top),
          width: gapW,
          height: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
        });
      }
    } else if (!sameRow && b.top > a.bottom && model.rowGap > 0) {
      const gapH = b.top - a.bottom;
      if (gapH <= model.rowGap + 4) {
        bands.push({
          kind: "gap",
          side: "row",
          value: roundPx(gapH),
          left: Math.min(a.left, b.left),
          top: a.bottom,
          width: Math.max(a.right, b.right) - Math.min(a.left, b.left),
          height: gapH,
        });
      }
    }
  }
  return bands;
}

export function snapAngle(from, to, stepDeg = 15) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return { x: to.x, y: to.y };
  const stepRad = (stepDeg * Math.PI) / 180;
  const snapped = Math.round(Math.atan2(dy, dx) / stepRad) * stepRad;
  return {
    x: from.x + Math.cos(snapped) * dist,
    y: from.y + Math.sin(snapped) * dist,
  };
}

export function clusterEdgePins(entries, viewport, margin = 20) {
  const clusters = [];
  const vw = viewport.width || 1280;
  const vh = viewport.height || 800;
  const offscreen = [];

  for (const entry of entries) {
    const { x, y, pin } = entry;
    if (x >= 0 && x <= vw && y >= 0 && y <= vh) continue;
    let side = "bottom";
    let cx = clampAxis(x, 42, vw, margin);
    let cy = clampAxis(y, 28, vh, margin);
    if (y < 0) {
      side = "top";
      cy = margin;
    } else if (y > vh) {
      side = "bottom";
      cy = vh - 40 - margin;
    } else if (x < 0) {
      side = "left";
      cx = margin;
    } else {
      side = "right";
      cx = vw - 48 - margin;
    }
    offscreen.push({ side, x: cx, y: cy, pins: [pin] });
  }

  for (const item of offscreen) {
    const existing = clusters.find((c) => c.side === item.side && Math.hypot(c.x - item.x, c.y - item.y) < 46);
    if (existing) existing.pins.push(item.pins[0]);
    else clusters.push(item);
  }
  return clusters;
}

const ALL_DOCK_SLOTS = [
  "bottom-center",
  "bottom-left",
  "bottom-right",
  "top-center",
  "top-left",
  "top-right",
];

export function computeDockRect(dockPos, dockSize, viewport, margin = 16) {
  const vw = Math.max(320, Number(viewport?.width) || 1280);
  const vh = Math.max(240, Number(viewport?.height) || 800);
  const rawW = Math.max(120, Number(dockSize?.width) || 460);
  const width = Math.min(rawW, Math.max(120, vw - margin * 2));
  const height = Math.max(36, Number(dockSize?.height) || 48);

  const isTop = String(dockPos || "").startsWith("top");
  const isLeft = String(dockPos || "").endsWith("left");
  const isRight = String(dockPos || "").endsWith("right");

  const left = isLeft
    ? margin
    : isRight
      ? Math.max(margin, vw - width - margin)
      : Math.max(margin, (vw - width) / 2);

  const top = isTop ? margin : Math.max(margin, vh - height - margin);

  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export function pickBestDock(point, dockSize, viewport, currentDock = "bottom-center", margin = 16) {
  const vw = Math.max(320, Number(viewport?.width) || 1280);
  const vh = Math.max(240, Number(viewport?.height) || 800);
  const px = Number(point?.x) || 0;
  const py = Number(point?.y) || 0;
  const hysteresis = 26;

  let best = null;
  for (const slot of ALL_DOCK_SLOTS) {
    const isTop = slot.startsWith("top");
    const isLeft = slot.endsWith("left");
    const isRight = slot.endsWith("right");
    const anchorX = isLeft ? vw * 0.18 : isRight ? vw * 0.82 : vw * 0.5;
    const anchorY = isTop ? vh * 0.16 : vh * 0.84;
    const anchorDist = Math.hypot(px - anchorX, py - anchorY);
    const score = slot === currentDock ? Math.max(0, anchorDist - hysteresis) : anchorDist;
    if (!best || score < best.score) {
      best = { dock: slot, score };
    }
  }

  const rect = computeDockRect(best.dock, dockSize, { width: vw, height: vh }, margin);
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const distance = Math.hypot(px - cx, py - cy);
  const magnetRadius = 260;
  const magnetStrength = Math.max(0, Math.min(1, 1 - distance / magnetRadius));

  return {
    dock: best.dock,
    rect,
    distance: Math.round(distance),
    magnetStrength: Number(magnetStrength.toFixed(3)),
  };
}

export function stepDockTilt(currentTilt, dx, dtMs, reducedMotion = false) {
  if (reducedMotion) return 0;
  const REF_DT = 1000 / 60;
  const stepDt = dtMs > 0 ? Math.min(100, Math.max(1, dtMs)) : REF_DT;
  const dtNorm = stepDt / REF_DT;
  const targetTilt = Math.max(-2.2, Math.min(2.2, (dx / dtNorm) * 0.14));
  const decay = Math.pow(0.72, dtNorm);
  const next = currentTilt * decay + targetTilt * (1 - decay);
  return Math.abs(next) < 0.04 ? 0 : next;
}

