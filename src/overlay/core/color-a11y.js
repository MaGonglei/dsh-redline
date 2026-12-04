// SPDX-License-Identifier: MIT
// WCAG 2.1 contrast math, binary-search minimal color auto-fix, image telemetry, and element accessibility auditor.

export function parseColor(value) {
  if (!value || typeof value !== "string") return null;
  const str = value.trim().toLowerCase();
  if (str === "transparent") return { r: 0, g: 0, b: 0, a: 0 };

  if (str.startsWith("#")) {
    const hex = str.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      if ([r, g, b].every(Number.isFinite)) return { r, g, b, a };
    } else if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b].every(Number.isFinite)) return { r, g, b, a };
    }
    return null;
  }

  const m = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(str);
  if (m) {
    const r = Math.max(0, Math.min(255, Math.round(Number(m[1]))));
    const g = Math.max(0, Math.min(255, Math.round(Number(m[2]))));
    const b = Math.max(0, Math.min(255, Math.round(Number(m[3]))));
    let a = 1;
    if (m[4] !== undefined) {
      a = m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    }
    if ([r, g, b, a].every(Number.isFinite)) return { r, g, b, a: Math.max(0, Math.min(1, a)) };
  }
  return null;
}

export function hexOf(color) {
  if (!color) return "#000000";
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

export function blendColor(base, target, amount) {
  const t = Math.max(0, Math.min(1, amount));
  return {
    r: Math.round(base.r + (target.r - base.r) * t),
    g: Math.round(base.g + (target.g - base.g) * t),
    b: Math.round(base.b + (target.b - base.b) * t),
    a: 1,
  };
}

export function compositeOver(fg, bg) {
  const a = fg.a ?? 1;
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
    a: 1,
  };
}

export function relativeLuminance(rgb) {
  const chan = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(rgb.r) + 0.7152 * chan(rgb.g) + 0.0722 * chan(rgb.b);
}

export function contrastRatio(fgInput, bgInput) {
  const fg = typeof fgInput === "string" ? parseColor(fgInput) : fgInput;
  const bg = typeof bgInput === "string" ? parseColor(bgInput) : bgInput;
  if (!fg || !bg) return null;
  const compFg = fg.a < 1 ? compositeOver(fg, bg) : fg;
  const l1 = relativeLuminance(compFg);
  const l2 = relativeLuminance(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Math.round(ratio * 100) / 100;
}

export function proposeContrastFix(textColorStr, bgColorStr, minRatio = 4.5) {
  const fg = parseColor(textColorStr);
  const bg = parseColor(bgColorStr);
  if (!fg || !bg) return null;

  const beforeRatio = contrastRatio(fg, bg);
  if (beforeRatio === null || beforeRatio >= minRatio) return null;

  const white = { r: 255, g: 255, b: 255, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };

  const searchToward = (extreme) => {
    if (contrastRatio(extreme, bg) < minRatio) return null;
    let lo = 0;
    let hi = 1;
    let best = extreme;
    for (let i = 0; i < 16; i += 1) {
      const mid = (lo + hi) / 2;
      const cand = blendColor(fg, extreme, mid);
      const r = contrastRatio(cand, bg);
      if (r >= minRatio) {
        best = cand;
        hi = mid;
      } else {
        lo = mid;
      }
    }
    return { color: best, amount: hi, ratio: contrastRatio(best, bg) };
  };

  const towardWhite = searchToward(white);
  const towardBlack = searchToward(black);
  let pick = null;
  if (towardWhite && towardBlack) {
    pick = towardWhite.amount <= towardBlack.amount ? towardWhite : towardBlack;
  } else {
    pick = towardWhite || towardBlack;
  }
  if (!pick) return null;

  return {
    check: "contrast",
    prop: "color",
    before: hexOf(fg),
    after: hexOf(pick.color),
    ratioBefore: beforeRatio,
    ratioAfter: pick.ratio,
  };
}

export function effectiveBackgroundColor(el, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
  const fallback = { r: 17, g: 19, b: 25, a: 1 };
  if (!el || !getStyle) return fallback;
  const stack = [];
  let cur = el;
  while (cur && cur.nodeType === 1) {
    const parsed = parseColor(getStyle(cur).backgroundColor);
    if (parsed && parsed.a > 0) {
      stack.push(parsed);
      if (parsed.a >= 0.99) break;
    }
    cur = cur.parentElement;
  }
  let acc = { r: 255, g: 255, b: 255, a: 1 };
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    acc = compositeOver(stack[i], acc);
  }
  return stack.length > 0 ? acc : fallback;
}

export function deriveAltText(descriptor) {
  const aria = String(descriptor?.ariaLabel || "").trim();
  if (aria) return aria;
  const caption = String(descriptor?.figcaption || "").trim();
  if (caption) return caption;
  const title = String(descriptor?.title || "").trim();
  if (title) return title;
  const src = String(descriptor?.src || "").trim();
  if (!src || src.startsWith("data:")) return "Preview graphic";
  const clean = src.split("?")[0].split("#")[0];
  const base = clean.slice(clean.lastIndexOf("/") + 1).replace(/\.[a-z0-9]{2,5}$/i, "");
  const words = base.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (!words) return "Image";
  return words[0].toUpperCase() + words.slice(1);
}

export function imageFormatHint(src) {
  const s = String(src || "").trim();
  if (s.startsWith("data:image/svg")) return "SVG";
  if (s.startsWith("data:image/")) {
    const m = /^data:image\/([a-z0-9+.-]+)/i.exec(s);
    return m ? m[1].toUpperCase() : "DATA";
  }
  const clean = s.split("?")[0].split("#")[0];
  const m = /\.([a-z0-9]{2,5})$/i.exec(clean);
  if (!m) return "";
  const ext = m[1].toLowerCase();
  return ext === "jpg" ? "JPEG" : ext.toUpperCase();
}

export function imageScaleNote(natural, rendered) {
  if (!natural || !rendered || natural.w <= 0 || natural.h <= 0 || rendered.w <= 0 || rendered.h <= 0) return null;
  const ratioW = rendered.w / natural.w;
  const ratioH = rendered.h / natural.h;
  const maxRatio = Math.max(ratioW, ratioH);
  const minRatio = Math.min(ratioW, ratioH);
  if (maxRatio > 1.25) return { kind: "upscaled", percent: Math.round((maxRatio - 1) * 100) };
  if (minRatio < 0.5) return { kind: "downscaled", percent: Math.round((1 - minRatio) * 100) };
  return null;
}

export function overflowWidth(rect, viewportWidth) {
  if (!rect || !Number.isFinite(viewportWidth) || viewportWidth <= 0) return null;
  const right = Number(rect.right ?? rect.left + rect.width);
  if (!Number.isFinite(right)) return null;
  const excess = Math.round(right - viewportWidth);
  return excess > 1 ? excess : null;
}

export function proposeTargetSizeFix(rect, display = "") {
  if (!rect) return null;
  const w = Math.round(rect.width || 0);
  const h = Math.round(rect.height || 0);
  if (Math.min(w, h) >= 40) return null;
  const css = {};
  if (w < 40) css["min-width"] = "40px";
  if (h < 40) css["min-height"] = "40px";
  if (display === "inline") {
    css.display = "inline-flex";
    css["align-items"] = "center";
    css["justify-content"] = "center";
  }
  const targetW = Math.max(40, w);
  const targetH = Math.max(40, h);
  const props = Object.keys(css).filter((p) => p === "min-width" || p === "min-height");
  return {
    check: "targetSize",
    prop: props.join(" / ") || "min-height",
    before: `${w}×${h}px`,
    after: `${targetW}×${targetH}px`,
    css,
    summary: `Resize target ${w}×${h}px → ≥${targetW}×${targetH}px`,
  };
}

export function proposeOverflowFix(excess, scrollWidth = 0, clientWidth = 0) {
  if (!Number.isFinite(excess) || excess <= 1) return null;
  const css = {
    "max-width": "100%",
    "box-sizing": "border-box",
  };
  if (scrollWidth > clientWidth + 1) {
    css["overflow-x"] = "auto";
  }
  return {
    check: "overflow",
    prop: "max-width",
    before: `+${Math.round(excess)}px overflow`,
    after: "max-width: 100%",
    css,
    summary: `Constrain +${Math.round(excess)}px overflow with max-width: 100%`,
  };
}

export function applyAuditFixLive(target, fix, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
  if (!target || !fix) return { changes: [], edits: {}, revert: () => {} };
  const changes = [];
  const edits = {};
  const undoSteps = [];

  if (fix.attr && typeof fix.attr.name === "string") {
    const { name, value } = fix.attr;
    const had = typeof target.hasAttribute === "function" ? target.hasAttribute(name) : false;
    const prev = typeof target.getAttribute === "function" ? target.getAttribute(name) : null;
    target.setAttribute(name, value);
    changes.push({ prop: `[${name}]`, before: fix.before || prev || "(missing)", after: value });
    undoSteps.push(() => {
      if (had && prev !== null) target.setAttribute(name, prev);
      else target.removeAttribute(name);
    });
  } else if (fix.prop === "alt" || fix.prop === "aria-label") {
    const name = fix.prop;
    const had = typeof target.hasAttribute === "function" ? target.hasAttribute(name) : false;
    const prev = typeof target.getAttribute === "function" ? target.getAttribute(name) : null;
    target.setAttribute(name, fix.after);
    changes.push({ prop: `[${name}]`, before: fix.before || prev || "(missing)", after: fix.after });
    undoSteps.push(() => {
      if (had && prev !== null) target.setAttribute(name, prev);
      else target.removeAttribute(name);
    });
  }

  const cssMap = fix.css && typeof fix.css === "object"
    ? fix.css
    : (!fix.attr && fix.prop && fix.prop !== "alt" && fix.prop !== "aria-label" ? { [fix.prop]: fix.after } : null);

  if (cssMap && target.style) {
    const cs = getStyle ? getStyle(target) : null;
    for (const [prop, afterVal] of Object.entries(cssMap)) {
      const prevInline = target.style.getPropertyValue(prop);
      const prevPrio = target.style.getPropertyPriority(prop);
      const computedBefore =
        (prop === fix.prop && fix.before) ||
        (cs && typeof cs.getPropertyValue === "function" ? cs.getPropertyValue(prop).trim() : "") ||
        prevInline ||
        "auto";
      target.style.setProperty(prop, String(afterVal), "important");
      changes.push({ prop, before: computedBefore, after: String(afterVal) });
      edits[prop] = String(afterVal);
      undoSteps.push(() => {
        if (prevInline) target.style.setProperty(prop, prevInline, prevPrio);
        else target.style.removeProperty(prop);
      });
    }
  }

  return {
    changes,
    edits,
    revert() {
      for (let i = undoSteps.length - 1; i >= 0; i -= 1) {
        undoSteps[i]();
      }
    },
  };
}

export function auditElement(el, options = {}) {
  const getStyle = options.getStyle ?? (typeof getComputedStyle === "function" ? getComputedStyle : null);
  const rows = [];
  if (!el || el.nodeType !== 1 || !getStyle) return rows;

  const cs = getStyle(el);
  const tag = el.tagName.toLowerCase();
  const rect = el.getBoundingClientRect();

  // 1. Text contrast (only elements with direct visible text)
  const hasDirectText = [...(el.childNodes || [])].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  if (hasDirectText) {
    const fg = parseColor(cs.color);
    const bg = effectiveBackgroundColor(el, getStyle);
    const ratio = fg ? contrastRatio(fg, bg) : null;
    const fontSize = parseFloat(cs.fontSize) || 14;
    const fontWeight = parseInt(cs.fontWeight, 10) || 400;
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const threshold = isLarge ? 3.0 : 4.5;
    if (ratio !== null) {
      const status = ratio >= threshold ? "pass" : ratio >= 3.0 ? "warn" : "fail";
      const fix = status !== "pass" ? proposeContrastFix(cs.color, hexOf(bg), threshold) : null;
      if (fix) {
        fix.css = { color: fix.after };
        fix.summary = `color: ${fix.before} → ${fix.after} (${fix.ratioBefore}:1 → ${fix.ratioAfter}:1)`;
      }
      rows.push({ check: "contrast", status, value: `${ratio}:1`, threshold, fix });
    }
  }

  // 2. Image alt attribute
  if (tag === "img") {
    const hasAlt = el.hasAttribute("alt");
    const altVal = el.getAttribute("alt") ?? "";
    const suggested = deriveAltText({
      src: el.currentSrc || el.getAttribute("src") || "",
      ariaLabel: el.getAttribute("aria-label") || "",
      title: el.getAttribute("title") || "",
      figcaption: el.closest?.("figure")?.querySelector?.("figcaption")?.textContent || "",
    });
    rows.push({
      check: "alt",
      status: hasAlt ? "pass" : "fail",
      value: hasAlt ? altVal || '""' : "missing",
      fix: !hasAlt
        ? {
            check: "alt",
            prop: "alt",
            before: "(missing)",
            after: suggested,
            attr: { name: "alt", value: suggested },
            summary: `alt="${suggested}"`,
          }
        : null,
    });
  }

  // 3. Interactive accessible name & touch target size
  const interactive = /^(button|a|input|select|textarea|summary)$/.test(tag) || el.getAttribute("role") === "button";
  if (interactive) {
    const name = (
      el.getAttribute("aria-label") ||
      el.innerText ||
      el.getAttribute("title") ||
      el.getAttribute("placeholder") ||
      ""
    ).trim();
    const suggestedName = tag === "a" ? "Open link" : tag === "input" ? "Text input" : "Action button";
    rows.push({
      check: "name",
      status: name.length > 0 ? "pass" : "fail",
      value: name ? name.slice(0, 28) : "empty",
      fix: name.length === 0
        ? {
            check: "name",
            prop: "aria-label",
            before: "(empty)",
            after: suggestedName,
            attr: { name: "aria-label", value: suggestedName },
            summary: `aria-label="${suggestedName}"`,
          }
        : null,
    });

    const minDim = Math.min(Math.round(rect.width), Math.round(rect.height));
    const targetStatus = minDim >= 40 ? "pass" : minDim >= 24 ? "warn" : "fail";
    rows.push({
      check: "targetSize",
      status: targetStatus,
      value: `${Math.round(rect.width)}×${Math.round(rect.height)}`,
      fix: targetStatus !== "pass" ? proposeTargetSizeFix(rect, cs.display) : null,
    });
  }

  // 4. Horizontal viewport overflow
  const vw = options.viewportWidth ?? (typeof window !== "undefined" ? window.innerWidth : 0);
  const excess = overflowWidth(rect, vw);
  if (excess !== null && rect.width > 0 && rect.height > 0) {
    rows.push({
      check: "overflow",
      status: "fail",
      value: `+${excess}px`,
      fix: proposeOverflowFix(excess, el.scrollWidth || 0, el.clientWidth || 0),
    });
  }

  return rows;
}

export function groupAuditFindings(findings) {
  const order = ["contrast", "alt", "name", "targetSize", "overflow", "role"];
  const map = new Map();
  for (const item of findings) {
    if (!item || !item.check) continue;
    if (!map.has(item.check)) map.set(item.check, []);
    map.get(item.check).push(item);
  }
  const groups = [];
  for (const check of order) {
    const items = map.get(check);
    if (items && items.length > 0) groups.push({ check, items, count: items.length });
  }
  return groups;
}
