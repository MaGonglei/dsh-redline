(function () {
  "use strict";
  const __mods = Object.create(null);
  const __cache = Object.create(null);
  function __req(id) {
    if (__cache[id]) return __cache[id];
    const fn = __mods[id];
    if (!fn) throw new Error("Redline module not found: " + id);
    const exports = Object.create(null);
    __cache[id] = exports;
    fn(__req, exports);
    return exports;
  }

  __mods["core/hotkeys.js"] = function(__req, exports) {
// SPDX-License-Identifier: MIT
// Canonical keyboard shortcut parser, matcher, keycap formatter, and editable-target shield.

const MODIFIER_ORDER = ["ctrl", "alt", "shift", "meta"];
const MODIFIER_LABELS = { ctrl: "Ctrl", alt: "Alt", shift: "Shift", meta: "Meta" };
const KEY_RE = /^[a-z0-9]$/i;
const MAX_SPEC_LEN = 32;

function parseHotkey(spec) {
  if (typeof spec !== "string" || spec.length === 0 || spec.length > 32) return undefined;
  const parts = spec.split("+").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return undefined;
  const rawKey = parts[parts.length - 1];
  if (!/^[a-z0-9]$/i.test(rawKey)) return undefined;
  const order = ["ctrl", "alt", "shift", "meta"];
  const rawMods = parts.slice(0, -1).map((m) => m.toLowerCase());
  const modSet = new Set(rawMods);
  if (modSet.size !== rawMods.length) return undefined;
  for (const mod of modSet) {
    if (!order.includes(mod)) return undefined;
  }
  return {
    key: rawKey.toLowerCase(),
    modifiers: order.filter((m) => modSet.has(m)),
  };
}

function normalizeEventKey(event, hasModifiers) {
  const produced = String(event?.key ?? "").toLowerCase();
  if (!hasModifiers && /^[a-z0-9]$/.test(produced)) return produced;
  const code = String(event?.code ?? "");
  const letter = /^Key([A-Za-z])$/.exec(code);
  if (letter) return letter[1].toLowerCase();
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (digit) return digit[1];
  return produced;
}

function hotkeyMatches(event, hotkeySpec) {
  const parsed = typeof hotkeySpec === "string" ? parseHotkey(hotkeySpec) : hotkeySpec;
  if (!parsed) return false;
  if (Boolean(event?.ctrlKey) !== parsed.modifiers.includes("ctrl")) return false;
  if (Boolean(event?.altKey) !== parsed.modifiers.includes("alt")) return false;
  if (Boolean(event?.shiftKey) !== parsed.modifiers.includes("shift")) return false;
  if (Boolean(event?.metaKey) !== parsed.modifiers.includes("meta")) return false;
  return normalizeEventKey(event, parsed.modifiers.length > 0) === parsed.key;
}

function formatHotkey(hotkeySpec, fallback = "") {
  const parsed = typeof hotkeySpec === "string" ? parseHotkey(hotkeySpec) : hotkeySpec;
  if (!parsed) return String(fallback).toUpperCase();
  const mods = parsed.modifiers.map((m) => MODIFIER_LABELS[m] ?? m);
  return [...mods, parsed.key.toUpperCase()].join("+");
}

function isEditableEventTarget(event) {
  const path = typeof event?.composedPath === "function" ? event.composedPath() : [event?.target];
  for (const node of path) {
    if (!node || typeof node !== "object") continue;
    const tag = typeof node.tagName === "string" ? node.tagName.toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (node.isContentEditable === true) return true;
  }
  return false;
}

  exports.parseHotkey = parseHotkey;
  exports.normalizeEventKey = normalizeEventKey;
  exports.hotkeyMatches = hotkeyMatches;
  exports.formatHotkey = formatHotkey;
  exports.isEditableEventTarget = isEditableEventTarget;
  };

  __mods["core/i18n.js"] = function(__req, exports) {
// SPDX-License-Identifier: MIT
// Lightweight 8-language translator and Web Speech dictation locale resolver.

const SUPPORTED_LANGUAGES = ["en", "pt", "es", "fr", "de", "ja", "zh", "ru"];

function resolveUiLanguage(raw, navigatorLang = "en") {
  if (typeof raw === "string" && SUPPORTED_LANGUAGES.includes(raw)) return raw;
  const probe = String(raw && raw !== "auto" ? raw : navigatorLang || "en").toLowerCase();
  if (probe.startsWith("pt")) return "pt";
  if (probe.startsWith("es")) return "es";
  if (probe.startsWith("fr")) return "fr";
  if (probe.startsWith("de")) return "de";
  if (probe.startsWith("ja")) return "ja";
  if (probe.startsWith("zh")) return "zh";
  if (probe.startsWith("ru")) return "ru";
  return "en";
}

function dictateLocale(lang, navigatorLang = "en-US") {
  if (lang === "pt") return "pt-BR";
  if (lang === "es") return "es-ES";
  if (lang === "fr") return "fr-FR";
  if (lang === "de") return "de-DE";
  if (lang === "ja") return "ja-JP";
  if (lang === "zh") return "zh-CN";
  if (lang === "ru") return "ru-RU";
  if (lang === "en") return "en-US";
  return navigatorLang || "en-US";
}

function interpolate(template, vars) {
  if (typeof template !== "string") return "";
  if (!vars || typeof vars !== "object") return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match
  );
}

function createTranslator(dictionaries, initialLang = "auto", navLang) {
  const browserLang =
    navLang || (typeof navigator !== "undefined" && navigator.language ? navigator.language : "en");
  let activeLang = resolveUiLanguage(initialLang, browserLang);

  function t(key, fallbackOrVars, maybeVars) {
    const dict = dictionaries[activeLang] ?? dictionaries.en ?? {};
    const enDict = dictionaries.en ?? {};
    const fallbackStr = typeof fallbackOrVars === "string" ? fallbackOrVars : key;
    const vars = typeof fallbackOrVars === "string" ? maybeVars : fallbackOrVars;
    const raw = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : Object.prototype.hasOwnProperty.call(enDict, key)
        ? enDict[key]
        : fallbackStr;
    return interpolate(raw, vars);
  }

  t.setLang = (next, nextNav) => {
    activeLang = resolveUiLanguage(next, nextNav || browserLang);
    return activeLang;
  };
  t.getLang = () => activeLang;
  return t;
}

  exports.resolveUiLanguage = resolveUiLanguage;
  exports.dictateLocale = dictateLocale;
  exports.interpolate = interpolate;
  exports.createTranslator = createTranslator;
  exports.SUPPORTED_LANGUAGES = SUPPORTED_LANGUAGES;
  };

  __mods["core/dom.js"] = function(__req, exports) {
// SPDX-License-Identifier: MIT
// Semantic DOM selector synthesis, ancestor trail, component detection, and Shadow DOM boundary helpers.

const OVERLAY_HOST_ID = "dsh-redline-host";

const UTILITY_CLASS_RE = /^(?:css-[a-z0-9]+|sc-[a-zA-Z0-9]+|jsx-\d+|_[a-zA-Z0-9]{5,}|[a-z]{1,2}-[0-9a-z[\]/]+)$/;
const HASH_ID_RE = /^(?:[0-9a-f]{8,}|:r[0-9a-z]+:|react-.*-\d+|radix-.*|headlessui-.*)$/i;

function escapeIdent(value) {
  const str = String(value ?? "");
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(str);
  }
  return str.replace(/([^\w-])/g, "\\$1");
}

function isOverlayNode(node) {
  let cur = node;
  while (cur) {
    if (cur.id === OVERLAY_HOST_ID) return true;
    if (cur.dataset && cur.dataset.dshRedlineForce === "1") return true;
    const root = typeof cur.getRootNode === "function" ? cur.getRootNode() : null;
    if (root && root.host && root.host.id === OVERLAY_HOST_ID) return true;
    cur = cur.parentNode || cur.host || null;
  }
  return false;
}

function countSelectorMatches(selector, root = typeof document !== "undefined" ? document : null) {
  if (!selector || !root || typeof root.querySelectorAll !== "function") return 0;
  try {
    return root.querySelectorAll(selector).length;
  } catch {
    return 0;
  }
}

function locate(selector, root = typeof document !== "undefined" ? document : null) {
  if (!selector || !root || typeof root.querySelector !== "function") return null;
  try {
    const found = root.querySelector(selector);
    return found && !isOverlayNode(found) ? found : null;
  } catch {
    return null;
  }
}

function stableClasses(el) {
  if (!el || !el.classList) return [];
  return [...el.classList]
    .filter((c) => c && c.length <= 36 && !c.startsWith("dsh-redline-") && !UTILITY_CLASS_RE.test(c))
    .slice(0, 2);
}

function cssPath(el, root = typeof document !== "undefined" ? document : null) {
  if (!el || el.nodeType !== 1) return "";
  const tag = el.tagName.toLowerCase();

  // 1. Prefer unique data-testid / data-test-id
  for (const attr of ["data-testid", "data-test-id", "data-cy"]) {
    const val = el.getAttribute?.(attr);
    if (val && val.trim()) {
      const sel = `[${attr}="${val.replace(/"/g, '\\"')}"]`;
      if (countSelectorMatches(sel, root) === 1) return sel;
    }
  }

  // 2. Prefer semantic unique #id
  const id = el.getAttribute?.("id");
  if (id && id.trim() && !HASH_ID_RE.test(id.trim())) {
    const sel = `#${escapeIdent(id.trim())}`;
    if (countSelectorMatches(sel, root) === 1) return sel;
  }

  // 3. Build shortest unambiguous path upward
  const segments = [];
  let cur = el;
  let depth = 0;
  while (cur && cur.nodeType === 1 && depth < 7) {
    const cTag = cur.tagName.toLowerCase();
    if (cTag === "html") break;

    const cId = cur.getAttribute?.("id");
    if (cId && cId.trim() && !HASH_ID_RE.test(cId.trim())) {
      const idSeg = `#${escapeIdent(cId.trim())}`;
      segments.unshift(idSeg);
      const candidate = segments.join(" > ");
      if (countSelectorMatches(candidate, root) === 1) return candidate;
      break;
    }

    const classes = stableClasses(cur);
    let seg = classes.length > 0 ? `${cTag}.${classes.map(escapeIdent).join(".")}` : cTag;

    const parent = cur.parentElement;
    if (parent) {
      const siblings = [...parent.children].filter((s) => s.tagName === cur.tagName);
      if (siblings.length > 1) {
        const idx = siblings.indexOf(cur) + 1;
        seg = `${seg}:nth-of-type(${idx})`;
      }
    }

    segments.unshift(seg);
    const candidate = segments.join(" > ");
    if (countSelectorMatches(candidate, root) === 1) return candidate;

    if (cTag === "body") break;
    cur = parent;
    depth += 1;
  }

  return segments.join(" > ") || tag;
}

function quickLabel(el) {
  if (!el || el.nodeType !== 1) return "";
  const tag = el.tagName.toLowerCase();
  const id = el.getAttribute?.("id");
  if (id && id.trim() && !HASH_ID_RE.test(id.trim())) return `${tag}#${id.trim()}`;
  const testId = el.getAttribute?.("data-testid");
  if (testId && testId.trim()) return `${tag}[${testId.trim().slice(0, 22)}]`;
  const classes = stableClasses(el);
  if (classes.length > 0) return `${tag}.${classes[0]}`;
  const aria = el.getAttribute?.("aria-label");
  if (aria && aria.trim()) return `${tag}[${aria.trim().slice(0, 20)}]`;
  return tag;
}

function ancestorTrail(el, maxDepth = 10) {
  const trail = [];
  let cur = el?.parentElement ?? null;
  while (cur && trail.length < maxDepth) {
    const tag = cur.tagName?.toLowerCase?.() ?? "";
    if (tag === "html") break;
    if (!isOverlayNode(cur)) {
      trail.push({
        element: cur,
        label: quickLabel(cur),
        selector: cssPath(cur),
      });
    }
    if (tag === "body") break;
    cur = cur.parentElement;
  }
  return trail;
}

function detectComponentName(el) {
  if (!el || typeof el !== "object") return "";
  const tag = typeof el.tagName === "string" ? el.tagName.toLowerCase() : "";
  if (tag.includes("-")) return tag;

  // React Fiber inspection
  try {
    const fiberKey = Object.keys(el).find(
      (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$")
    );
    if (fiberKey) {
      let fiber = el[fiberKey];
      let hops = 0;
      while (fiber && hops < 12) {
        const type = fiber.type;
        if (typeof type === "function" || (type && typeof type === "object")) {
          const name = type.displayName || type.name || type.render?.displayName || type.render?.name;
          if (name && /^[A-Z]/.test(name)) return name;
        }
        fiber = fiber.return;
        hops += 1;
      }
    }
  } catch {
    /* ignore */
  }

  // Vue 3 component instance
  try {
    const vueName =
      el.__vueParentComponent?.type?.name ||
      el.__vueParentComponent?.type?.__name ||
      el.__vue__?.$options?.name;
    if (typeof vueName === "string" && vueName) return vueName;
  } catch {
    /* ignore */
  }

  return "";
}

function detectPseudos(el, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
  if (!el || el.nodeType !== 1 || !getStyle) return [];
  const found = [];
  for (const pseudo of ["::before", "::after"]) {
    try {
      const cs = getStyle(el, pseudo);
      const content = cs?.content;
      if (content && content !== "none" && content !== "normal" && content !== '""' && content !== "''") {
        found.push(pseudo);
      }
    } catch {
      /* ignore */
    }
  }
  return found;
}

function elementTextSnippet(el, maxLen = 140) {
  if (!el) return "";
  const raw = String(el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  return raw.length > maxLen ? `${raw.slice(0, maxLen - 1)}…` : raw;
}

function elementRole(el) {
  if (!el || el.nodeType !== 1) return "";
  const explicit = el.getAttribute?.("role");
  if (explicit) return explicit.trim();
  const tag = el.tagName.toLowerCase();
  const IMPLICIT = {
    a: "link",
    button: "button",
    input: "textbox",
    textarea: "textbox",
    select: "combobox",
    img: "img",
    nav: "navigation",
    main: "main",
    header: "banner",
    footer: "contentinfo",
    aside: "complementary",
    h1: "heading",
    h2: "heading",
    h3: "heading",
    h4: "heading",
  };
  return IMPLICIT[tag] || "";
}

function captureViewport(win = typeof window !== "undefined" ? window : null) {
  if (!win) return { width: 0, height: 0, scrollX: 0, scrollY: 0, dpr: 1 };
  return {
    width: Math.round(win.innerWidth || 0),
    height: Math.round(win.innerHeight || 0),
    scrollX: Math.round(win.scrollX || 0),
    scrollY: Math.round(win.scrollY || 0),
    dpr: Number((win.devicePixelRatio || 1).toFixed(2)),
  };
}

  exports.escapeIdent = escapeIdent;
  exports.isOverlayNode = isOverlayNode;
  exports.countSelectorMatches = countSelectorMatches;
  exports.locate = locate;
  exports.cssPath = cssPath;
  exports.quickLabel = quickLabel;
  exports.ancestorTrail = ancestorTrail;
  exports.detectComponentName = detectComponentName;
  exports.detectPseudos = detectPseudos;
  exports.elementTextSnippet = elementTextSnippet;
  exports.elementRole = elementRole;
  exports.captureViewport = captureViewport;
  exports.OVERLAY_HOST_ID = OVERLAY_HOST_ID;
  };

  __mods["core/geometry.js"] = function(__req, exports) {
// SPDX-License-Identifier: MIT
// Pure geometry math: collision-free popover placement, Figma spacing guides, box-model bands, angle snapping, edge clustering.

function roundPx(value) {
  return Math.round(Number(value) || 0);
}

function clampAxis(desired, size, extent, margin = 12) {
  const max = Math.max(margin, extent - size - margin);
  return Math.max(margin, Math.min(max, desired));
}

function boxOfRect(rect) {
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

function placePopover(anchorRect, panelSize, viewport, margin = 14) {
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

function measureBetween(rectA, rectB) {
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

function toSpacing(guides, targetMeta) {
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

function boxModelOf(el, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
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

function marginBandsFor(box, model) {
  if (!model) return [];
  const { margin: m } = model;
  const bands = [];
  if (m.top > 0) bands.push({ kind: "margin", side: "top", value: roundPx(m.top), left: box.left, top: box.top - m.top, width: box.width, height: m.top });
  if (m.bottom > 0) bands.push({ kind: "margin", side: "bottom", value: roundPx(m.bottom), left: box.left, top: box.bottom, width: box.width, height: m.bottom });
  if (m.left > 0) bands.push({ kind: "margin", side: "left", value: roundPx(m.left), left: box.left - m.left, top: box.top, width: m.left, height: box.height });
  if (m.right > 0) bands.push({ kind: "margin", side: "right", value: roundPx(m.right), left: box.right, top: box.top, width: m.right, height: box.height });
  return bands;
}

function paddingBandsFor(box, model) {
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

function gapBandsFor(el, model) {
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

function snapAngle(from, to, stepDeg = 15) {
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

function clusterEdgePins(entries, viewport, margin = 20) {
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

function computeDockRect(dockPos, dockSize, viewport, margin = 16) {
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

function pickBestDock(point, dockSize, viewport, currentDock = "bottom-center", margin = 16) {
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

function stepDockTilt(currentTilt, dx, dtMs, reducedMotion = false) {
  if (reducedMotion) return 0;
  const REF_DT = 1000 / 60;
  const stepDt = dtMs > 0 ? Math.min(100, Math.max(1, dtMs)) : REF_DT;
  const dtNorm = stepDt / REF_DT;
  const targetTilt = Math.max(-2.2, Math.min(2.2, (dx / dtNorm) * 0.14));
  const decay = Math.pow(0.72, dtNorm);
  const next = currentTilt * decay + targetTilt * (1 - decay);
  return Math.abs(next) < 0.04 ? 0 : next;
}


  exports.roundPx = roundPx;
  exports.clampAxis = clampAxis;
  exports.boxOfRect = boxOfRect;
  exports.placePopover = placePopover;
  exports.measureBetween = measureBetween;
  exports.toSpacing = toSpacing;
  exports.boxModelOf = boxModelOf;
  exports.marginBandsFor = marginBandsFor;
  exports.paddingBandsFor = paddingBandsFor;
  exports.gapBandsFor = gapBandsFor;
  exports.snapAngle = snapAngle;
  exports.clusterEdgePins = clusterEdgePins;
  exports.computeDockRect = computeDockRect;
  exports.pickBestDock = pickBestDock;
  exports.stepDockTilt = stepDockTilt;
  };

  __mods["core/color-a11y.js"] = function(__req, exports) {
// SPDX-License-Identifier: MIT
// WCAG 2.1 contrast math, binary-search minimal color auto-fix, image telemetry, and element accessibility auditor.

function parseColor(value) {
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

function hexOf(color) {
  if (!color) return "#000000";
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

function blendColor(base, target, amount) {
  const t = Math.max(0, Math.min(1, amount));
  return {
    r: Math.round(base.r + (target.r - base.r) * t),
    g: Math.round(base.g + (target.g - base.g) * t),
    b: Math.round(base.b + (target.b - base.b) * t),
    a: 1,
  };
}

function compositeOver(fg, bg) {
  const a = fg.a ?? 1;
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
    a: 1,
  };
}

function relativeLuminance(rgb) {
  const chan = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(rgb.r) + 0.7152 * chan(rgb.g) + 0.0722 * chan(rgb.b);
}

function contrastRatio(fgInput, bgInput) {
  const fg = typeof fgInput === "string" ? parseColor(fgInput) : fgInput;
  const bg = typeof bgInput === "string" ? parseColor(bgInput) : bgInput;
  if (!fg || !bg) return null;
  const compFg = fg.a < 1 ? compositeOver(fg, bg) : fg;
  const l1 = relativeLuminance(compFg);
  const l2 = relativeLuminance(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Math.round(ratio * 100) / 100;
}

function proposeContrastFix(textColorStr, bgColorStr, minRatio = 4.5) {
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

function effectiveBackgroundColor(el, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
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

function deriveAltText(descriptor) {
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

function imageFormatHint(src) {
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

function imageScaleNote(natural, rendered) {
  if (!natural || !rendered || natural.w <= 0 || natural.h <= 0 || rendered.w <= 0 || rendered.h <= 0) return null;
  const ratioW = rendered.w / natural.w;
  const ratioH = rendered.h / natural.h;
  const maxRatio = Math.max(ratioW, ratioH);
  const minRatio = Math.min(ratioW, ratioH);
  if (maxRatio > 1.25) return { kind: "upscaled", percent: Math.round((maxRatio - 1) * 100) };
  if (minRatio < 0.5) return { kind: "downscaled", percent: Math.round((1 - minRatio) * 100) };
  return null;
}

function overflowWidth(rect, viewportWidth) {
  if (!rect || !Number.isFinite(viewportWidth) || viewportWidth <= 0) return null;
  const right = Number(rect.right ?? rect.left + rect.width);
  if (!Number.isFinite(right)) return null;
  const excess = Math.round(right - viewportWidth);
  return excess > 1 ? excess : null;
}

function proposeTargetSizeFix(rect, display = "") {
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

function proposeOverflowFix(excess, scrollWidth = 0, clientWidth = 0) {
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

function applyAuditFixLive(target, fix, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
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

function auditElement(el, options = {}) {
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

function groupAuditFindings(findings) {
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

  exports.parseColor = parseColor;
  exports.hexOf = hexOf;
  exports.blendColor = blendColor;
  exports.compositeOver = compositeOver;
  exports.relativeLuminance = relativeLuminance;
  exports.contrastRatio = contrastRatio;
  exports.proposeContrastFix = proposeContrastFix;
  exports.effectiveBackgroundColor = effectiveBackgroundColor;
  exports.deriveAltText = deriveAltText;
  exports.imageFormatHint = imageFormatHint;
  exports.imageScaleNote = imageScaleNote;
  exports.overflowWidth = overflowWidth;
  exports.proposeTargetSizeFix = proposeTargetSizeFix;
  exports.proposeOverflowFix = proposeOverflowFix;
  exports.applyAuditFixLive = applyAuditFixLive;
  exports.auditElement = auditElement;
  exports.groupAuditFindings = groupAuditFindings;
  };

  __mods["core/css-engine.js"] = function(__req, exports) {
const { roundPx } = __req("core/geometry.js");

const EDITABLE_PROPS = Object.freeze([
  "color",
  "background-color",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
  "text-transform",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "width",
  "height",
  "min-width",
  "max-width",
  "min-height",
  "max-height",
  "display",
  "flex-direction",
  "justify-content",
  "align-items",
  "flex-wrap",
  "gap",
  "grid-template-columns",
  "position",
  "z-index",
  "overflow",
  "border-width",
  "border-style",
  "border-color",
  "border-radius",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
  "box-shadow",
  "transform",
]);

const EDITABLE_SET = new Set(EDITABLE_PROPS);

const FONT_OPTIONS = Object.freeze([
  { label: "Inherit", value: "" },
  { label: "System UI", value: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  { label: "DM Sans", value: '"DM Sans", system-ui, sans-serif' },
  { label: "Bricolage Grotesque", value: '"Bricolage Grotesque", system-ui, sans-serif' },
  { label: "Plus Jakarta Sans", value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: "Newsreader Serif", value: '"Newsreader", Georgia, serif' },
  { label: "Georgia Serif", value: "Georgia, Cambria, serif" },
  { label: "JetBrains Mono", value: '"JetBrains Mono", ui-monospace, monospace' },
  { label: "Monospace", value: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" },
]);

const FORCE_STATE_CLASSES = Object.freeze({
  hover: "lr-force-hover",
  focus: "lr-force-focus",
  active: "lr-force-active",
});

const UNSAFE_CSS_RE = /url\s*\(|expression\s*\(|@import|behavior\s*:|javascript\s*:|-moz-binding|<\/style|[{}]/i;

function isSafeCssValue(raw) {
  if (raw == null) return false;
  const s = String(raw).trim();
  if (!s || s.length > 400) return false;
  if (s.includes(";")) return false;
  return !UNSAFE_CSS_RE.test(s);
}

function parseNumeric(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const m = s.match(/^(-?\d+(?:\.\d+)?)\s*(px|rem|em|%|vw|vh|deg|ch|fr)?$/i);
  if (!m) return null;
  const num = Number(m[1]);
  if (!Number.isFinite(num)) return null;
  return { num, unit: (m[2] || "").toLowerCase() };
}

function formatNumeric(num, unit = "px") {
  if (!Number.isFinite(num)) return "";
  const rounded = Math.abs(num) < 1e-6 ? 0 : Math.round(num * 1000) / 1000;
  return `${rounded}${unit}`;
}

function rootFontSizePx(doc = globalThis.document) {
  try {
    const view = doc?.defaultView || globalThis.window;
    const root = doc?.documentElement;
    if (!view || !root) return 16;
    const px = parseFloat(view.getComputedStyle(root).fontSize);
    return Number.isFinite(px) && px > 0 ? px : 16;
  } catch {
    return 16;
  }
}

function pxToRem(px, rootPx = 16) {
  const base = Number.isFinite(rootPx) && rootPx > 0 ? rootPx : 16;
  return Math.round((px / base) * 1000) / 1000;
}

function remToPx(rem, rootPx = 16) {
  const base = Number.isFinite(rootPx) && rootPx > 0 ? rootPx : 16;
  return Math.round(rem * base * 100) / 100;
}

function splitCssList(input, delimiter = ",") {
  const s = String(input || "").trim();
  if (!s) return [];
  const out = [];
  let depth = 0;
  let quote = "";
  let buf = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      buf += ch;
      if (ch === quote && s[i - 1] !== "\\") quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === "(") {
      depth++;
      buf += ch;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      buf += ch;
      continue;
    }
    const isMatch = delimiter === " " ? /\s/.test(ch) : ch === delimiter;
    if (depth === 0 && isMatch) {
      if (buf.trim()) out.push(buf.trim());
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function expandFourSide(prefix, rawVal) {
  const parts = splitCssList(rawVal, " ");
  if (!parts.length || parts.length > 4) return [];
  const [a, b = a, c = a, d = b] = parts;
  return [
    [`${prefix}-top`, a],
    [`${prefix}-right`, b],
    [`${prefix}-bottom`, c],
    [`${prefix}-left`, d],
  ];
}

function expandBorderShorthand(rawVal) {
  const parts = splitCssList(rawVal, " ");
  const out = [];
  const styles = new Set(["none", "solid", "dashed", "dotted", "double", "groove", "ridge", "inset", "outset"]);
  for (const part of parts) {
    if (styles.has(part.toLowerCase())) {
      out.push(["border-style", part.toLowerCase()]);
    } else if (/^-?\d/.test(part) || /^(thin|medium|thick)$/i.test(part)) {
      out.push(["border-width", part]);
    } else {
      out.push(["border-color", part]);
    }
  }
  return out;
}

function parseCssDeclarations(text) {
  if (!text || typeof text !== "string") return [];
  let cleaned = text.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  const braceMatch = cleaned.match(/\{([\s\S]*)\}/);
  if (braceMatch) cleaned = braceMatch[1];
  const lines = cleaned.split(/[;\n]+/);
  const result = [];
  for (const line of lines) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const prop = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).replace(/!important\s*$/i, "").trim();
    if (!prop || !value || !/^[a-z-]+$/.test(prop)) continue;
    if (!isSafeCssValue(value)) continue;
    result.push([prop, value]);
  }
  return result;
}

function cssPasteEntries(text) {
  const raw = parseCssDeclarations(text);
  const expanded = [];
  for (const [prop, val] of raw) {
    if (prop === "margin") {
      expanded.push(...expandFourSide("margin", val));
    } else if (prop === "padding") {
      expanded.push(...expandFourSide("padding", val));
    } else if (prop === "border") {
      expanded.push(...expandBorderShorthand(val));
    } else if (prop === "background") {
      if (/^(#|rgb|hsl|oklch|var\(|transparent|currentcolor|[a-z]+$)/i.test(val)) {
        expanded.push(["background-color", val]);
      }
    } else if (EDITABLE_SET.has(prop)) {
      expanded.push([prop, val]);
    }
  }
  const dedup = new Map();
  for (const [prop, val] of expanded) {
    if (EDITABLE_SET.has(prop) && isSafeCssValue(val)) {
      dedup.set(prop, val);
    }
  }
  return Array.from(dedup.entries()).map(([prop, value]) => ({ prop, value }));
}

function parseSimpleShadow(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "none") {
    return { enabled: false, inset: false, x: 0, y: 8, blur: 24, spread: 0, color: "rgba(0, 0, 0, 0.25)" };
  }
  const first = splitCssList(s, ",")[0] || s;
  const tokens = splitCssList(first, " ");
  let inset = false;
  let color = "rgba(0, 0, 0, 0.25)";
  const nums = [];
  for (const tok of tokens) {
    if (tok.toLowerCase() === "inset") {
      inset = true;
    } else if (/^-?\d/.test(tok)) {
      const p = parseNumeric(tok);
      nums.push(p ? p.num : 0);
    } else {
      color = tok;
    }
  }
  return {
    enabled: true,
    inset,
    x: nums[0] ?? 0,
    y: nums[1] ?? 0,
    blur: nums[2] ?? 0,
    spread: nums[3] ?? 0,
    color,
  };
}

function serializeSimpleShadow(sh) {
  if (!sh || sh.enabled === false) return "none";
  const parts = [];
  if (sh.inset) parts.push("inset");
  parts.push(formatNumeric(Number(sh.x) || 0, "px"));
  parts.push(formatNumeric(Number(sh.y) || 0, "px"));
  parts.push(formatNumeric(Math.max(0, Number(sh.blur) || 0), "px"));
  parts.push(formatNumeric(Number(sh.spread) || 0, "px"));
  parts.push(sh.color || "rgba(0, 0, 0, 0.25)");
  return parts.join(" ");
}

function parseSimpleTransform(raw) {
  const s = String(raw || "").trim();
  const res = { tx: 0, ty: 0, rotate: 0, scale: 1 };
  if (!s || s === "none") return res;

  const matrixMatch = s.match(/^matrix\(\s*([^)]+)\s*\)$/i);
  if (matrixMatch) {
    const parts = matrixMatch[1].split(",").map((v) => parseFloat(v.trim()));
    if (parts.length === 6 && parts.every(Number.isFinite)) {
      const [a, b, , , tx, ty] = parts;
      res.tx = Math.round(tx * 100) / 100;
      res.ty = Math.round(ty * 100) / 100;
      res.scale = Math.round(Math.hypot(a, b) * 1000) / 1000;
      res.rotate = Math.round((Math.atan2(b, a) * 180) / Math.PI * 10) / 10;
      return res;
    }
  }

  const tr = s.match(/translate\(\s*([^,)]+)(?:,\s*([^)]+))?\)/i);
  if (tr) {
    const px = parseNumeric(tr[1]);
    const py = tr[2] ? parseNumeric(tr[2]) : null;
    if (px) res.tx = px.num;
    if (py) res.ty = py.num;
  }
  const trx = s.match(/translateX\(\s*([^)]+)\)/i);
  if (trx) {
    const px = parseNumeric(trx[1]);
    if (px) res.tx = px.num;
  }
  const tryM = s.match(/translateY\(\s*([^)]+)\)/i);
  if (tryM) {
    const py = parseNumeric(tryM[1]);
    if (py) res.ty = py.num;
  }
  const rot = s.match(/rotate\(\s*([^)]+)\)/i);
  if (rot) {
    const pr = parseNumeric(rot[1]);
    if (pr) res.rotate = pr.num;
  }
  const sc = s.match(/scale\(\s*([^,)]+)/i);
  if (sc) {
    const ps = parseFloat(sc[1]);
    if (Number.isFinite(ps)) res.scale = ps;
  }
  return res;
}

function serializeSimpleTransform(t) {
  if (!t) return "none";
  const tx = Number(t.tx) || 0;
  const ty = Number(t.ty) || 0;
  const rotate = Number(t.rotate) || 0;
  const scale = Number.isFinite(Number(t.scale)) ? Number(t.scale) : 1;
  const parts = [];
  if (Math.abs(tx) > 0.01 || Math.abs(ty) > 0.01) {
    parts.push(`translate(${formatNumeric(tx, "px")}, ${formatNumeric(ty, "px")})`);
  }
  if (Math.abs(rotate) > 0.01) {
    parts.push(`rotate(${formatNumeric(rotate, "deg")})`);
  }
  if (Math.abs(scale - 1) > 0.001) {
    parts.push(`scale(${Math.round(scale * 1000) / 1000})`);
  }
  return parts.length ? parts.join(" ") : "none";
}

function collectCustomProps(el, doc = globalThis.document) {
  const colorTokens = [];
  const tokens = [];
  if (!doc) return { colorTokens, tokens };
  const seen = new Map();

  try {
    const sheets = Array.from(doc.styleSheets || []);
    for (const sheet of sheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        if (!rule || !rule.style) continue;
        for (let i = 0; i < rule.style.length; i++) {
          const name = rule.style[i];
          if (name && name.startsWith("--") && !name.startsWith("--rl-")) {
            const val = rule.style.getPropertyValue(name).trim();
            if (val && !seen.has(name)) {
              seen.set(name, val);
            }
          }
        }
      }
    }
  } catch {
    // Cross-origin stylesheets are safely skipped
  }

  const target = el || doc.documentElement;
  const cs = target && doc.defaultView ? doc.defaultView.getComputedStyle(target) : null;

  for (const [name, rawVal] of seen.entries()) {
    const resolved = cs ? cs.getPropertyValue(name).trim() || rawVal : rawVal;
    const item = { name, value: resolved, varRef: `var(${name})` };
    tokens.push(item);
    if (/^(#|rgb|hsl|oklch|lch|lab|color\()/i.test(resolved)) {
      colorTokens.push(item);
    }
    if (tokens.length >= 64) break;
  }
  return { colorTokens: colorTokens.slice(0, 18), tokens };
}

function buildCssPatch(pin) {
  if (!pin || typeof pin !== "object") return "";
  const selector = pin.selector || pin.targetSelector || "/* element */";
  const lines = [];

  if (Array.isArray(pin.changes) && pin.changes.length) {
    for (const ch of pin.changes) {
      const prop = ch.prop || ch.property;
      const val = ch.after ?? ch.to ?? ch.value;
      if (prop && val != null && String(val).trim() !== "") {
        lines.push(`  ${prop}: ${String(val).trim()};`);
      }
    }
  } else if (pin.edits && typeof pin.edits === "object") {
    for (const [prop, val] of Object.entries(pin.edits)) {
      if (prop === "__text__") continue;
      if (val != null && String(val).trim() !== "") {
        lines.push(`  ${prop}: ${String(val).trim()};`);
      }
    }
  }

  if (!lines.length) return "";
  const pseudo = pin.pseudo ? pin.pseudo : "";
  return `${selector}${pseudo} {\n${lines.join("\n")}\n}`;
}

function editableTextNode(el) {
  if (!el || el.nodeType !== 1) return null;
  const tag = (el.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select" || tag === "img" || tag === "svg" || tag === "canvas") {
    return null;
  }
  const textNodes = [];
  for (const child of Array.from(el.childNodes || [])) {
    if (child.nodeType === 3 && child.nodeValue && child.nodeValue.trim().length > 0) {
      textNodes.push(child);
    } else if (child.nodeType === 1) {
      return null;
    }
  }
  return textNodes.length === 1 ? textNodes[0] : null;
}

function createLivePatch(el) {
  const view = el?.ownerDocument?.defaultView || globalThis.window;
  const computed = el && view ? view.getComputedStyle(el) : null;
  const initialInline = new Map();
  const initialComputed = new Map();
  const applied = new Map();
  const textNode = editableTextNode(el);
  const initialText = textNode ? textNode.nodeValue : null;
  let currentText = initialText;
  let reverted = false;

  function snapshotProp(prop) {
    if (!initialInline.has(prop)) {
      initialInline.set(prop, {
        value: el.style.getPropertyValue(prop),
        priority: el.style.getPropertyPriority(prop),
      });
    }
    if (!initialComputed.has(prop)) {
      initialComputed.set(prop, computed ? computed.getPropertyValue(prop).trim() : "");
    }
  }

  return {
    element: el,
    canEditText: Boolean(textNode),
    getInitialText: () => initialText,
    getText: () => currentText,
    getComputed(prop) {
      if (!el || !view) return "";
      return view.getComputedStyle(el).getPropertyValue(prop).trim();
    },
    getInitialComputed(prop) {
      snapshotProp(prop);
      return initialComputed.get(prop) || "";
    },
    set(prop, value) {
      if (!el || !prop) return false;
      const val = value == null ? "" : String(value).trim();
      if (val && !isSafeCssValue(val)) return false;
      snapshotProp(prop);
      if (!val) {
        const orig = initialInline.get(prop);
        if (orig && orig.value) {
          el.style.setProperty(prop, orig.value, orig.priority);
        } else {
          el.style.removeProperty(prop);
        }
        applied.delete(prop);
      } else {
        el.style.setProperty(prop, val, "important");
        applied.set(prop, val);
      }
      reverted = false;
      return true;
    },
    setText(next) {
      if (!textNode) return false;
      currentText = String(next ?? "");
      textNode.nodeValue = currentText;
      reverted = false;
      return true;
    },
    applySnapshot(snap) {
      if (!snap || typeof snap !== "object") return;
      for (const prop of Array.from(applied.keys())) {
        if (!(prop in snap.styles)) {
          this.set(prop, "");
        }
      }
      for (const [prop, val] of Object.entries(snap.styles || {})) {
        this.set(prop, val);
      }
      if (textNode && typeof snap.text === "string") {
        this.setText(snap.text);
      }
    },
    snapshot() {
      const styles = {};
      for (const [prop, val] of applied.entries()) {
        styles[prop] = val;
      }
      return { styles, text: currentText };
    },
    diff() {
      const changes = [];
      for (const [prop, after] of applied.entries()) {
        const before = initialComputed.get(prop) || "";
        if (after !== before) {
          changes.push({ prop, before, after });
        }
      }
      if (textNode && currentText !== initialText) {
        changes.push({
          prop: "text-content",
          before: (initialText || "").trim(),
          after: (currentText || "").trim(),
        });
      }
      return changes;
    },
    editsObject() {
      const edits = {};
      for (const [prop, val] of applied.entries()) {
        edits[prop] = val;
      }
      if (textNode && currentText !== initialText) {
        edits.__text__ = currentText;
      }
      return edits;
    },
    hasChanges() {
      return this.diff().length > 0;
    },
    revert() {
      if (reverted || !el) return;
      for (const [prop, orig] of initialInline.entries()) {
        if (orig.value) {
          el.style.setProperty(prop, orig.value, orig.priority);
        } else {
          el.style.removeProperty(prop);
        }
      }
      if (textNode && initialText !== null) {
        textNode.nodeValue = initialText;
        currentText = initialText;
      }
      applied.clear();
      reverted = true;
    },
  };
}

function buildForceRules(el, activeStates, doc = globalThis.document) {
  if (!el || !doc || !activeStates || !activeStates.length) return "";
  const stateMap = {
    hover: { pseudo: ":hover", cls: `.${FORCE_STATE_CLASSES.hover}` },
    focus: { pseudo: ":focus", cls: `.${FORCE_STATE_CLASSES.focus}` },
    active: { pseudo: ":active", cls: `.${FORCE_STATE_CLASSES.active}` },
  };
  const cssOut = [];
  const sheets = Array.from(doc.styleSheets || []);

  for (const sheet of sheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    if (!rules) continue;
    for (const rule of Array.from(rules)) {
      if (!rule || rule.type !== 1 || !rule.selectorText) continue;
      for (const st of activeStates) {
        const cfg = stateMap[st];
        if (!cfg || !rule.selectorText.includes(cfg.pseudo)) continue;
        const selectors = splitCssList(rule.selectorText, ",");
        const matched = [];
        for (const sel of selectors) {
          if (!sel.includes(cfg.pseudo)) continue;
          const base = sel.replaceAll(cfg.pseudo, "").trim();
          if (!base) continue;
          try {
            if (el.matches(base)) {
              matched.push(sel.replaceAll(cfg.pseudo, cfg.cls));
            }
          } catch {
            // Invalid compound selector skipped
          }
        }
        if (matched.length && rule.style?.cssText) {
          cssOut.push(`${matched.join(", ")} { ${rule.style.cssText} }`);
        }
      }
    }
  }
  return cssOut.join("\n");
}

function createHistoryStack(initial) {
  const stack = [structuredCloneSafe(initial)];
  let index = 0;

  return {
    push(snapshot) {
      const cloned = structuredCloneSafe(snapshot);
      if (JSON.stringify(cloned) === JSON.stringify(stack[index])) return false;
      stack.splice(index + 1);
      stack.push(cloned);
      if (stack.length > 60) {
        stack.shift();
      }
      index = stack.length - 1;
      return true;
    },
    undo() {
      if (index <= 0) return null;
      index -= 1;
      return structuredCloneSafe(stack[index]);
    },
    redo() {
      if (index >= stack.length - 1) return null;
      index += 1;
      return structuredCloneSafe(stack[index]);
    },
    canUndo: () => index > 0,
    canRedo: () => index < stack.length - 1,
    current: () => structuredCloneSafe(stack[index]),
    size: () => stack.length,
    reset(next) {
      stack.length = 0;
      stack.push(structuredCloneSafe(next));
      index = 0;
    },
  };
}

function structuredCloneSafe(v) {
  return JSON.parse(JSON.stringify(v ?? {}));
}

function roundMetric(n) {
  return roundPx(n);
}

  exports.isSafeCssValue = isSafeCssValue;
  exports.parseNumeric = parseNumeric;
  exports.formatNumeric = formatNumeric;
  exports.rootFontSizePx = rootFontSizePx;
  exports.pxToRem = pxToRem;
  exports.remToPx = remToPx;
  exports.splitCssList = splitCssList;
  exports.parseCssDeclarations = parseCssDeclarations;
  exports.cssPasteEntries = cssPasteEntries;
  exports.parseSimpleShadow = parseSimpleShadow;
  exports.serializeSimpleShadow = serializeSimpleShadow;
  exports.parseSimpleTransform = parseSimpleTransform;
  exports.serializeSimpleTransform = serializeSimpleTransform;
  exports.collectCustomProps = collectCustomProps;
  exports.buildCssPatch = buildCssPatch;
  exports.editableTextNode = editableTextNode;
  exports.createLivePatch = createLivePatch;
  exports.buildForceRules = buildForceRules;
  exports.createHistoryStack = createHistoryStack;
  exports.roundMetric = roundMetric;
  exports.EDITABLE_PROPS = EDITABLE_PROPS;
  exports.FONT_OPTIONS = FONT_OPTIONS;
  exports.FORCE_STATE_CLASSES = FORCE_STATE_CLASSES;
  };

  __mods["core/draw-engine.js"] = function(__req, exports) {
const { snapAngle } = __req("core/geometry.js");

const SHAPE_DEFS = Object.freeze([
  { id: "line", icon: "line", labelKey: "drawLine", fallback: "Line" },
  { id: "arrow", icon: "arrow", labelKey: "drawArrow", fallback: "Arrow" },
  { id: "rect", icon: "rect", labelKey: "drawRect", fallback: "Rectangle" },
  { id: "ellipse", icon: "ellipse", labelKey: "drawCircle", fallback: "Ellipse" },
  { id: "step", icon: "step", labelKey: "drawStep", fallback: "Step badge" },
]);

const DRAW_COLORS = Object.freeze([
  { value: "#e11d2e", labelKey: "drawColorRed", name: "Redline" },
  { value: "#f59e0b", labelKey: "drawColorAmber", name: "Amber" },
  { value: "#10b981", labelKey: "drawColorGreen", name: "Emerald" },
  { value: "#3b82f6", labelKey: "drawColorBlue", name: "Cobalt" },
  { value: "#a855f7", labelKey: "drawColorPurple", name: "Violet" },
  { value: "#f5f4f0", labelKey: "drawColorWhite", name: "Chalk" },
]);

const DRAW_WIDTHS = Object.freeze([
  { value: 2, labelKey: "drawWidthThin", fallback: "Thin", dot: 5 },
  { value: 4, labelKey: "drawWidthMed", fallback: "Medium", dot: 8 },
  { value: 7, labelKey: "drawWidthBold", fallback: "Bold", dot: 12 },
]);

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function quadPoint(x1, y1, cx, cy, x2, y2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
    y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
  };
}

function resizeHandleCursor(id) {
  if (!id) return "default";
  if (id === "p1" || id === "p2" || id === "mid" || id === "start" || id === "end" || id === "move") {
    return "move";
  }
  if (id === "n" || id === "s") return "ns-resize";
  if (id === "e" || id === "w") return "ew-resize";
  if (id === "nw" || id === "se") return "nwse-resize";
  if (id === "ne" || id === "sw") return "nesw-resize";
  return "pointer";
}

function itemBBox(item) {
  if (!item) return { x: 0, y: 0, w: 0, h: 0 };
  if (item.type === "stroke") {
    const pts = item.points || [];
    if (!pts.length) return { x: 0, y: 0, w: 0, h: 0 };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return { x: minX, y: minY, w: Math.max(4, maxX - minX), h: Math.max(4, maxY - minY) };
  }
  if (item.type === "line" || item.type === "arrow") {
    let minX = Math.min(item.x1, item.x2);
    let minY = Math.min(item.y1, item.y2);
    let maxX = Math.max(item.x1, item.x2);
    let maxY = Math.max(item.y1, item.y2);
    if (item.curved && Number.isFinite(item.cx) && Number.isFinite(item.cy)) {
      const mid = quadPoint(item.x1, item.y1, item.cx, item.cy, item.x2, item.y2, 0.5);
      minX = Math.min(minX, mid.x);
      minY = Math.min(minY, mid.y);
      maxX = Math.max(maxX, mid.x);
      maxY = Math.max(maxY, mid.y);
    }
    return { x: minX, y: minY, w: Math.max(4, maxX - minX), h: Math.max(4, maxY - minY) };
  }
  if (item.type === "rect" || item.type === "ellipse") {
    const x = item.w >= 0 ? item.x : item.x + item.w;
    const y = item.h >= 0 ? item.y : item.y + item.h;
    return { x, y, w: Math.abs(item.w), h: Math.abs(item.h) };
  }
  if (item.type === "step") {
    const r = item.radius || 14;
    return { x: item.x - r, y: item.y - r, w: r * 2, h: r * 2 };
  }
  if (item.type === "text") {
    const text = String(item.text || "");
    const fontSize = item.fontSize || 15;
    const w = Math.max(24, text.length * (fontSize * 0.58));
    const h = Math.round(fontSize * 1.35);
    return { x: item.x, y: item.y, w, h };
  }
  return { x: 0, y: 0, w: 0, h: 0 };
}

function itemHandles(item) {
  if (!item) return [];
  if (item.type === "line" || item.type === "arrow") {
    let mx = (item.x1 + item.x2) / 2;
    let my = (item.y1 + item.y2) / 2;
    if (item.curved && Number.isFinite(item.cx) && Number.isFinite(item.cy)) {
      mx = (item.x1 + 2 * item.cx + item.x2) / 4;
      my = (item.y1 + 2 * item.cy + item.y2) / 4;
    }
    return [
      { id: "p1", x: item.x1, y: item.y1 },
      { id: "mid", x: mx, y: my },
      { id: "p2", x: item.x2, y: item.y2 },
    ];
  }
  if (item.type === "rect" || item.type === "ellipse") {
    const b = itemBBox(item);
    return [
      { id: "nw", x: b.x, y: b.y },
      { id: "ne", x: b.x + b.w, y: b.y },
      { id: "se", x: b.x + b.w, y: b.y + b.h },
      { id: "sw", x: b.x, y: b.y + b.h },
      { id: "n", x: b.x + b.w / 2, y: b.y },
      { id: "s", x: b.x + b.w / 2, y: b.y + b.h },
      { id: "w", x: b.x, y: b.y + b.h / 2 },
      { id: "e", x: b.x + b.w, y: b.y + b.h / 2 },
    ];
  }
  if (item.type === "step" || item.type === "text") {
    const b = itemBBox(item);
    return [{ id: "move", x: b.x + b.w / 2, y: b.y + b.h / 2 }];
  }
  return [];
}

function hitTestHandle(item, px, py, tol = 11) {
  for (const h of itemHandles(item)) {
    if (Math.hypot(px - h.x, py - h.y) <= tol) {
      return h.id;
    }
  }
  return null;
}

function drawHit(item, px, py, tol = 10) {
  if (!item) return false;
  const pad = Math.max(tol, (item.width || 3) + 5);

  if (item.type === "stroke") {
    const pts = item.points || [];
    if (pts.length === 1) return Math.hypot(px - pts[0].x, py - pts[0].y) <= pad;
    for (let i = 1; i < pts.length; i++) {
      if (distToSegment(px, py, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) <= pad) {
        return true;
      }
    }
    return false;
  }

  if (item.type === "line" || item.type === "arrow") {
    if (item.curved && Number.isFinite(item.cx) && Number.isFinite(item.cy)) {
      let prev = { x: item.x1, y: item.y1 };
      for (let i = 1; i <= 20; i++) {
        const cur = quadPoint(item.x1, item.y1, item.cx, item.cy, item.x2, item.y2, i / 20);
        if (distToSegment(px, py, prev.x, prev.y, cur.x, cur.y) <= pad) return true;
        prev = cur;
      }
      return false;
    }
    return distToSegment(px, py, item.x1, item.y1, item.x2, item.y2) <= pad;
  }

  if (item.type === "rect") {
    const b = itemBBox(item);
    const inOuter = px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad;
    if (!inOuter) return false;
    if (b.w < pad * 3 || b.h < pad * 3) return true;
    const inInner = px >= b.x + pad && px <= b.x + b.w - pad && py >= b.y + pad && py <= b.y + b.h - pad;
    return !inInner;
  }

  if (item.type === "ellipse") {
    const b = itemBBox(item);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const rx = Math.max(4, b.w / 2);
    const ry = Math.max(4, b.h / 2);
    const norm = Math.hypot((px - cx) / rx, (py - cy) / ry);
    const tolNorm = pad / Math.min(rx, ry);
    return Math.abs(norm - 1) <= Math.max(0.24, tolNorm);
  }

  if (item.type === "step") {
    const r = (item.radius || 14) + 4;
    return Math.hypot(px - item.x, py - item.y) <= r;
  }

  if (item.type === "text") {
    const b = itemBBox(item);
    return px >= b.x - 4 && px <= b.x + b.w + 4 && py >= b.y - 4 && py <= b.y + b.h + 4;
  }

  return false;
}

function hitTestDraw(items, px, py, tol = 10) {
  if (!Array.isArray(items)) return -1;
  for (let i = items.length - 1; i >= 0; i--) {
    if (drawHit(items[i], px, py, tol)) return i;
  }
  return -1;
}

function moveDrawItem(item, dx, dy) {
  const copy = JSON.parse(JSON.stringify(item));
  if (copy.type === "stroke") {
    copy.points = (copy.points || []).map((p) => ({ x: p.x + dx, y: p.y + dy }));
  } else if (copy.type === "line" || copy.type === "arrow") {
    copy.x1 += dx;
    copy.y1 += dy;
    copy.x2 += dx;
    copy.y2 += dy;
    if (copy.curved && Number.isFinite(copy.cx) && Number.isFinite(copy.cy)) {
      copy.cx += dx;
      copy.cy += dy;
    }
  } else {
    copy.x += dx;
    copy.y += dy;
  }
  return copy;
}

function applyResize(item, handleId, px, py, shiftKey = false) {
  const copy = JSON.parse(JSON.stringify(item));
  if (copy.type === "line" || copy.type === "arrow") {
    if (handleId === "p1" || handleId === "start") {
      const snapped = shiftKey ? snapAngle({ x: copy.x2, y: copy.y2 }, { x: px, y: py }) : { x: px, y: py };
      copy.x1 = snapped.x;
      copy.y1 = snapped.y;
    } else if (handleId === "p2" || handleId === "end") {
      const snapped = shiftKey ? snapAngle({ x: copy.x1, y: copy.y1 }, { x: px, y: py }) : { x: px, y: py };
      copy.x2 = snapped.x;
      copy.y2 = snapped.y;
    } else if (handleId === "mid") {
      // Quadratic Bezier control point so the curve passes directly through (px, py) at t=0.5
      copy.cx = 2 * px - (copy.x1 + copy.x2) / 2;
      copy.cy = 2 * py - (copy.y1 + copy.y2) / 2;
      copy.curved = true;
    }
    return copy;
  }

  if (copy.type === "rect" || copy.type === "ellipse") {
    const b = itemBBox(copy);
    let x1 = b.x;
    let y1 = b.y;
    let x2 = b.x + b.w;
    let y2 = b.y + b.h;
    if (handleId.includes("w")) x1 = px;
    if (handleId.includes("e")) x2 = px;
    if (handleId.includes("n")) y1 = py;
    if (handleId.includes("s")) y2 = py;
    copy.x = Math.min(x1, x2);
    copy.y = Math.min(y1, y2);
    copy.w = Math.max(8, Math.abs(x2 - x1));
    copy.h = Math.max(8, Math.abs(y2 - y1));
    return copy;
  }

  if ((copy.type === "step" || copy.type === "text") && handleId === "move") {
    const b = itemBBox(copy);
    const dx = px - (b.x + b.w / 2);
    const dy = py - (b.y + b.h / 2);
    copy.x += dx;
    copy.y += dy;
  }
  return copy;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function renderDrawItem(ctx, item, opts = {}) {
  if (!ctx || !item) return;
  const color = item.color || "#e11d2e";
  const width = item.width || 3;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (item.type === "stroke") {
    const pts = item.points || [];
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, width / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (pts.length > 1) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  } else if (item.type === "line" || item.type === "arrow") {
    const isCurved = Boolean(item.curved && Number.isFinite(item.cx) && Number.isFinite(item.cy));
    ctx.beginPath();
    ctx.moveTo(item.x1, item.y1);
    if (isCurved) {
      ctx.quadraticCurveTo(item.cx, item.cy, item.x2, item.y2);
    } else {
      ctx.lineTo(item.x2, item.y2);
    }
    ctx.stroke();

    if (item.type === "arrow") {
      const angle = isCurved
        ? Math.atan2(item.y2 - item.cy, item.x2 - item.cx)
        : Math.atan2(item.y2 - item.y1, item.x2 - item.x1);
      const headLen = Math.max(12, width * 3.6);
      ctx.beginPath();
      ctx.moveTo(item.x2, item.y2);
      ctx.lineTo(item.x2 - headLen * Math.cos(angle - Math.PI / 6.5), item.y2 - headLen * Math.sin(angle - Math.PI / 6.5));
      ctx.lineTo(item.x2 - headLen * Math.cos(angle + Math.PI / 6.5), item.y2 - headLen * Math.sin(angle + Math.PI / 6.5));
      ctx.closePath();
      ctx.fill();
    }
  } else if (item.type === "rect") {
    const b = itemBBox(item);
    drawRoundedRectPath(ctx, b.x, b.y, b.w, b.h, Math.min(10, Math.min(b.w, b.h) * 0.2));
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (item.type === "ellipse") {
    const b = itemBBox(item);
    ctx.beginPath();
    ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, Math.max(2, b.w / 2), Math.max(2, b.h / 2), 0, 0, Math.PI * 2);
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (item.type === "step") {
    const r = item.radius || 14;
    ctx.beginPath();
    ctx.arc(item.x, item.y, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(13, 14, 18, 0.85)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = color === "#f5f4f0" || color === "#f59e0b" ? "#111216" : "#ffffff";
    ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(item.step ?? 1), item.x, item.y + 0.5);
  } else if (item.type === "text") {
    const text = String(item.text || "");
    if (text) {
      const fontSize = item.fontSize || 15;
      ctx.font = `600 ${fontSize}px "DM Sans", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = "start";
      ctx.textBaseline = "top";
      ctx.fillStyle = color;
      ctx.fillText(text, item.x, item.y);
    }
  }

  if (opts.selected) {
    ctx.save();
    if (item.type !== "line" && item.type !== "arrow") {
      const b = itemBBox(item);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10);
      ctx.setLineDash([]);
    }
    for (const h of itemHandles(item)) {
      if (h.id === "mid") {
        // Distinct diamond curve-bend handle for 3-point lines/arrows
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#e11d2e";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.restore();
      } else if (h.id === "p1" || h.id === "p2") {
        ctx.beginPath();
        ctx.arc(h.x, h.y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#38bdf8";
        ctx.stroke();
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.6;
        ctx.fillRect(h.x - 4, h.y - 4, 8, 8);
        ctx.strokeRect(h.x - 4, h.y - 4, 8, 8);
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

function renderTypingDraft(ctx, typing, caretVisible = true) {
  if (!ctx || !typing) return;
  const fontSize = typing.fontSize || 15;
  ctx.save();
  ctx.font = `600 ${fontSize}px "DM Sans", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = "start";
  ctx.textBaseline = "top";
  ctx.fillStyle = typing.color || "#e11d2e";
  if (typing.text) {
    ctx.fillText(typing.text, typing.x, typing.y);
  }
  if (caretVisible) {
    const tw = ctx.measureText(typing.text || "").width;
    ctx.fillRect(typing.x + tw + 1.5, typing.y, 1.8, Math.round(fontSize * 1.15));
  }
  ctx.restore();
}

function createDrawDocument() {
  let items = [];
  let selectedId = null;
  let seq = 1;
  const undoStack = [];
  const redoStack = [];

  function snapshot() {
    return JSON.parse(JSON.stringify(items));
  }

  function pushUndo() {
    undoStack.push(snapshot());
    if (undoStack.length > 50) undoStack.shift();
    redoStack.length = 0;
  }

  return {
    getItems: () => items,
    getSelectedId: () => selectedId,
    select(id) {
      selectedId = id ?? null;
    },
    nextStepNumber() {
      let max = 0;
      for (const it of items) {
        if (it.type === "step" && Number.isFinite(it.step)) {
          max = Math.max(max, it.step);
        }
      }
      return max + 1;
    },
    add(item) {
      pushUndo();
      const created = { ...JSON.parse(JSON.stringify(item)), id: item.id || `d_${seq++}` };
      items.push(created);
      return created;
    },
    replaceAll(nextItems, recordHistory = true) {
      if (recordHistory) pushUndo();
      items = JSON.parse(JSON.stringify(nextItems || []));
    },
    update(id, nextItem, recordHistory = true) {
      const idx = items.findIndex((x) => x.id === id);
      if (idx === -1) return false;
      if (recordHistory) pushUndo();
      items[idx] = { ...JSON.parse(JSON.stringify(nextItem)), id };
      return true;
    },
    remove(id) {
      const idx = items.findIndex((x) => x.id === id);
      if (idx === -1) return false;
      pushUndo();
      items.splice(idx, 1);
      if (selectedId === id) selectedId = null;
      return true;
    },
    clear() {
      if (!items.length) return false;
      pushUndo();
      items = [];
      selectedId = null;
      return true;
    },
    undo() {
      if (!undoStack.length) return false;
      redoStack.push(snapshot());
      items = undoStack.pop();
      if (selectedId && !items.some((x) => x.id === selectedId)) selectedId = null;
      return true;
    },
    redo() {
      if (!redoStack.length) return false;
      undoStack.push(snapshot());
      items = redoStack.pop();
      return true;
    },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    serialize: () => snapshot(),
  };
}

function shouldShowDrawCanvas({ active = false, itemCount = 0, pinsHidden = false, minimized = false } = {}) {
  if (minimized) return false;
  if (active) return true;
  return !pinsHidden && itemCount > 0;
}

function clientToPagePoint(clientX, clientY, scrollX = 0, scrollY = 0) {
  return {
    x: (Number.isFinite(clientX) ? clientX : 0) + (Number.isFinite(scrollX) ? scrollX : 0),
    y: (Number.isFinite(clientY) ? clientY : 0) + (Number.isFinite(scrollY) ? scrollY : 0),
  };
}


  exports.resizeHandleCursor = resizeHandleCursor;
  exports.itemBBox = itemBBox;
  exports.itemHandles = itemHandles;
  exports.hitTestHandle = hitTestHandle;
  exports.drawHit = drawHit;
  exports.hitTestDraw = hitTestDraw;
  exports.moveDrawItem = moveDrawItem;
  exports.applyResize = applyResize;
  exports.renderDrawItem = renderDrawItem;
  exports.renderTypingDraft = renderTypingDraft;
  exports.createDrawDocument = createDrawDocument;
  exports.shouldShowDrawCanvas = shouldShowDrawCanvas;
  exports.clientToPagePoint = clientToPagePoint;
  exports.SHAPE_DEFS = SHAPE_DEFS;
  exports.DRAW_COLORS = DRAW_COLORS;
  exports.DRAW_WIDTHS = DRAW_WIDTHS;
  };

  __mods["core/capture.js"] = function(__req, exports) {
const { isOverlayNode } = __req("core/dom.js");

const CAPTURE_PRESETS = Object.freeze({
  fast: { name: "fast", scale: 1, quality: 0.72, maxEdge: 900 },
  balanced: { name: "balanced", scale: 1.5, quality: 0.84, maxEdge: 1280 },
  crisp: { name: "crisp", scale: 2, quality: 0.92, maxEdge: 1680 },
});

const SHOT_THUMB_EDGE = 420;

function capturePresetOf(name) {
  return CAPTURE_PRESETS[name] || CAPTURE_PRESETS.balanced;
}

function shrinkScale(w, h, maxEdge) {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return 1;
  if (!Number.isFinite(maxEdge) || maxEdge <= 0) return 1;
  const longest = Math.max(w, h);
  return longest > maxEdge ? maxEdge / longest : 1;
}

function bufferToBase64(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  if (typeof globalThis.btoa === "function") {
    return globalThis.btoa(binary);
  }
  return Buffer.from(bytes).toString("base64");
}

function pasteWorkerSource() {
  return `
self.onmessage = async (ev) => {
  try {
    const { blob, maxEdge, quality } = ev.data;
    const bmp = await createImageBitmap(blob);
    const longest = Math.max(bmp.width, bmp.height);
    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bmp, 0, 0, w, h);
    const out = await canvas.convertToBlob({ type: "image/jpeg", quality: quality || 0.85 });
    const buf = await out.arrayBuffer();
    self.postMessage({ ok: true, width: w, height: h, mime: "image/jpeg", buffer: buf }, [buf]);
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message || err) });
  }
};
`;
}

async function raceWithTimeout(promise, ms = 4500) {
  let timer = null;
  try {
    const timeoutPromise = new Promise((resolve) => {
      timer = setTimeout(() => resolve({ status: "timeout", value: null }), ms);
    });
    const workPromise = Promise.resolve(promise)
      .then((value) => ({ status: "ok", value }))
      .catch((error) => ({ status: "error", value: null, error }));
    return await Promise.race([workPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("FileReader failed"));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image decode failed"));
    img.src = src;
  });
}

async function shrinkShot(dataUrl, maxEdge = SHOT_THUMB_EDGE, quality = 0.82) {
  if (!dataUrl || typeof globalThis.document === "undefined") return dataUrl || "";
  try {
    const img = await loadImageElement(dataUrl);
    const scale = shrinkScale(img.naturalWidth || img.width, img.naturalHeight || img.height, maxEdge);
    const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return dataUrl;
  }
}

async function decodePastedImage(fileOrBlob, maxEdge = 1280, quality = 0.84) {
  if (!fileOrBlob) return null;
  const rawDataUrl = await readBlobAsDataUrl(fileOrBlob);
  if (typeof globalThis.document === "undefined") {
    return { dataUrl: rawDataUrl, thumbUrl: rawDataUrl, width: 0, height: 0, mime: fileOrBlob.type || "image/png" };
  }
  const img = await loadImageElement(rawDataUrl);
  const w0 = img.naturalWidth || img.width;
  const h0 = img.naturalHeight || img.height;
  const scale = shrinkScale(w0, h0, maxEdge);
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dataUrl: rawDataUrl, thumbUrl: rawDataUrl, width: w0, height: h0, mime: fileOrBlob.type || "image/png" };
  ctx.drawImage(img, 0, 0, w, h);
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const thumbUrl = await shrinkShot(dataUrl, SHOT_THUMB_EDGE, 0.78);
  return { dataUrl, thumbUrl, width: w, height: h, mime: "image/jpeg" };
}

function releasePinShots(pins) {
  if (!Array.isArray(pins) || typeof URL === "undefined" || typeof URL.revokeObjectURL !== "function") return;
  for (const pin of pins) {
    for (const key of ["screenshot", "thumb", "attachment"]) {
      const val = pin?.[key];
      if (typeof val === "string" && val.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(val);
        } catch {
        }
      }
    }
  }
}

let h2cLoader = null;

function loadHtml2Canvas(apiBase = "") {
  if (typeof globalThis.window === "undefined") return Promise.resolve(null);
  if (typeof globalThis.window.html2canvas === "function") {
    return Promise.resolve(globalThis.window.html2canvas);
  }
  if (h2cLoader) return h2cLoader;

  h2cLoader = new Promise((resolve) => {
    const base = String(apiBase || "").replace(/\/+$/, "");
    const script = document.createElement("script");
    script.src = `${base}/.lr/vendor/html2canvas.min.js`;
    script.async = true;
    script.onload = () => resolve(typeof window.html2canvas === "function" ? window.html2canvas : null);
    script.onerror = () => {
      h2cLoader = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return h2cLoader;
}

async function captureElementCrop(el, options = {}) {
  if (!el || typeof globalThis.window === "undefined") return null;
  const preset = capturePresetOf(options.preset || "balanced");
  const apiBase = options.apiBase || "";
  const padding = Number.isFinite(options.padding) ? options.padding : 28;
  const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 4200;

  const h2c = await loadHtml2Canvas(apiBase);
  if (!h2c) return null;

  const rect = el.getBoundingClientRect();
  const scrollX = window.scrollX || 0;
  const scrollY = window.scrollY || 0;
  const cropX = Math.max(0, Math.floor(rect.left + scrollX - padding));
  const cropY = Math.max(0, Math.floor(rect.top + scrollY - padding));
  const cropW = Math.max(24, Math.min(window.innerWidth, Math.ceil(rect.width + padding * 2)));
  const cropH = Math.max(24, Math.min(window.innerHeight, Math.ceil(rect.height + padding * 2)));

  const renderTask = h2c(document.body, {
    x: cropX,
    y: cropY,
    width: cropW,
    height: cropH,
    scale: Math.min(preset.scale, window.devicePixelRatio || 1.5),
    useCORS: true,
    allowTaint: false,
    logging: false,
    backgroundColor: null,
    ignoreElements: (node) => isOverlayNode(node),
  });

  const outcome = await raceWithTimeout(renderTask, timeoutMs);
  if (outcome.status !== "ok" || !outcome.value) return null;

  try {
    const canvas = outcome.value;
    const raw = canvas.toDataURL("image/jpeg", preset.quality);
    const dataUrl = await shrinkShot(raw, preset.maxEdge, preset.quality);
    const thumbUrl = await shrinkShot(dataUrl, SHOT_THUMB_EDGE, 0.78);
    return { dataUrl, thumbUrl, width: cropW, height: cropH };
  } catch {
    return null;
  }
}

async function captureViewportWithSketch(sketchDataUrl, options = {}) {
  if (typeof globalThis.window === "undefined" || typeof globalThis.document === "undefined") return null;
  const preset = capturePresetOf(options.preset || "balanced");
  const apiBase = options.apiBase || "";
  const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 12000;

  const h2c = await loadHtml2Canvas(apiBase);
  if (!h2c) return null;

  const width = window.innerWidth;
  const height = window.innerHeight;
  const renderTask = h2c(document.body, {
    width,
    height,
    windowWidth: width,
    windowHeight: height,
    scrollX: window.scrollX || 0,
    scrollY: window.scrollY || 0,
    scale: Math.min(preset.scale, window.devicePixelRatio || 1.5),
    useCORS: true,
    allowTaint: false,
    logging: false,
    backgroundColor: "#ffffff",
    ignoreElements: (node) => isOverlayNode(node),
  });

  const outcome = await raceWithTimeout(renderTask, timeoutMs);
  if (outcome.status !== "ok" || !outcome.value) return null;

  try {
    const canvas = outcome.value;
    if (typeof sketchDataUrl === "string" && sketchDataUrl !== "") {
      const sketch = await loadImageElement(sketchDataUrl);
      const sketchWidth = sketch.naturalWidth || sketch.width;
      const sketchHeight = sketch.naturalHeight || sketch.height;
      if (sketchWidth > 0 && sketchHeight > 0) {
        const dscale = canvas.width / sketchWidth;
        canvas.getContext("2d").drawImage(sketch, 0, 0, sketchWidth * dscale, sketchHeight * dscale);
      }
    }
    const raw = canvas.toDataURL("image/jpeg", preset.quality);
    const dataUrl = await shrinkShot(raw, preset.maxEdge, preset.quality);
    const thumbUrl = await shrinkShot(dataUrl, SHOT_THUMB_EDGE, 0.78);
    return { dataUrl, thumbUrl, width, height };
  } catch {
    return null;
  }
}

function pickPointAt(x, y, doc = globalThis.document) {
  if (!doc || typeof doc.elementsFromPoint !== "function") return null;
  const list = doc.elementsFromPoint(x, y);
  for (const el of list) {
    if (!el || el === doc.documentElement || el === doc.body) continue;
    if (isOverlayNode(el)) continue;
    return el;
  }
  return null;
}

  exports.capturePresetOf = capturePresetOf;
  exports.shrinkScale = shrinkScale;
  exports.bufferToBase64 = bufferToBase64;
  exports.pasteWorkerSource = pasteWorkerSource;
  exports.raceWithTimeout = raceWithTimeout;
  exports.shrinkShot = shrinkShot;
  exports.decodePastedImage = decodePastedImage;
  exports.releasePinShots = releasePinShots;
  exports.loadHtml2Canvas = loadHtml2Canvas;
  exports.captureElementCrop = captureElementCrop;
  exports.captureViewportWithSketch = captureViewportWithSketch;
  exports.pickPointAt = pickPointAt;
  exports.CAPTURE_PRESETS = CAPTURE_PRESETS;
  exports.SHOT_THUMB_EDGE = SHOT_THUMB_EDGE;
  };

  __mods["core/store.js"] = function(__req, exports) {
const TOOLBAR_DOCKS = Object.freeze([
  "bottom-center",
  "bottom-left",
  "bottom-right",
  "top-center",
  "top-left",
  "top-right",
]);

const DEFAULT_SETTINGS = Object.freeze({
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

function normalizeViewportPresets(list) {
  const fallback = [390, 768, 1280, 1440];
  if (!Array.isArray(list)) return [...fallback];
  const nums = list
    .map((v) => Math.round(Number(v)))
    .filter((v) => Number.isFinite(v) && v >= 320 && v <= 2560);
  const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
  return unique.length ? unique : [...fallback];
}

function normalizeToolbarDock(dock) {
  const clean = stripDockPrefix(dock);
  return TOOLBAR_DOCKS.includes(clean) ? clean : DEFAULT_SETTINGS.dock;
}

function normalizeDrawDock(dock) {
  const clean = stripDockPrefix(dock);
  if (TOOLBAR_DOCKS.includes(clean)) return clean;
  if (Object.prototype.hasOwnProperty.call(LEGACY_DRAW_DOCK_MAP, clean)) {
    return LEGACY_DRAW_DOCK_MAP[clean];
  }
  return DEFAULT_SETTINGS.drawDock;
}

function normalizeTheme(theme) {
  if (theme === "light" || theme === "hc" || theme === "dark") return theme;
  if (theme === "high-contrast" || theme === "contrast") return "hc";
  return DEFAULT_SETTINGS.theme;
}

function isOverlaySuspended(state) {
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

function hasPreloadedSettings(cfg) {
  if (!cfg || typeof cfg !== "object") return false;
  const s = cfg.settings;
  return Boolean(s && typeof s === "object" && Object.keys(s).length > 0);
}

function normalizeSettingsPatch(base, patch = {}) {
  return mergeNormalizedSettings(base || DEFAULT_SETTINGS, patch);
}

function settingsEqual(a, b) {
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

function createStore(initial = {}) {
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

  exports.normalizeViewportPresets = normalizeViewportPresets;
  exports.normalizeToolbarDock = normalizeToolbarDock;
  exports.normalizeDrawDock = normalizeDrawDock;
  exports.normalizeTheme = normalizeTheme;
  exports.isOverlaySuspended = isOverlaySuspended;
  exports.hasPreloadedSettings = hasPreloadedSettings;
  exports.normalizeSettingsPatch = normalizeSettingsPatch;
  exports.settingsEqual = settingsEqual;
  exports.createStore = createStore;
  exports.TOOLBAR_DOCKS = TOOLBAR_DOCKS;
  exports.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  };

  __mods["core/hyperframes.js"] = function(__req, exports) {
// SPDX-License-Identifier: MIT
// Deterministic Remotion/Hyperframes-compatible motion & timeline engine for Redline Atelier tours and promo reels.

const HYPERFRAMES_FPS = 30;

function clampVal(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const EASING = {
  linear: (t) => t,
  easeOutCubic: (t) => 1 - Math.pow(1 - clampVal(t, 0, 1), 3),
  easeOutQuart: (t) => 1 - Math.pow(1 - clampVal(t, 0, 1), 4),
  easeOutExpo: (t) => {
    const x = clampVal(t, 0, 1);
    return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  },
  easeInOutCubic: (t) => {
    const x = clampVal(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
};

function hfInterpolate(frame, inputRange, outputRange, options = {}) {
  if (!Array.isArray(inputRange) || !Array.isArray(outputRange) || inputRange.length < 2) {
    return Number(outputRange?.[0]) || 0;
  }
  const extrapolateLeft = options.extrapolateLeft || "clamp";
  const extrapolateRight = options.extrapolateRight || "clamp";
  const easing = typeof options.easing === "function" ? options.easing : EASING.linear;

  const n = Math.min(inputRange.length, outputRange.length);
  const f = Number(frame) || 0;

  if (f <= inputRange[0]) {
    if (extrapolateLeft === "clamp") return outputRange[0];
    const span = inputRange[1] - inputRange[0] || 1;
    const rawT = (f - inputRange[0]) / span;
    return outputRange[0] + rawT * (outputRange[1] - outputRange[0]);
  }

  if (f >= inputRange[n - 1]) {
    if (extrapolateRight === "clamp") return outputRange[n - 1];
    const span = inputRange[n - 1] - inputRange[n - 2] || 1;
    const rawT = (f - inputRange[n - 2]) / span;
    return outputRange[n - 2] + rawT * (outputRange[n - 1] - outputRange[n - 2]);
  }

  for (let i = 0; i < n - 1; i += 1) {
    const inStart = inputRange[i];
    const inEnd = inputRange[i + 1];
    if (f >= inStart && f <= inEnd) {
      const span = inEnd - inStart;
      const rawT = span === 0 ? 1 : (f - inStart) / span;
      const eased = easing(clampVal(rawT, 0, 1));
      return outputRange[i] + eased * (outputRange[i + 1] - outputRange[i]);
    }
  }

  return outputRange[n - 1];
}

function hfSpring({ frame, fps = HYPERFRAMES_FPS, delay = 0, config = {} }) {
  const localFrame = (Number(frame) || 0) - (Number(delay) || 0);
  if (localFrame <= 0) return 0;

  const damping = Number(config.damping) > 0 ? Number(config.damping) : 16;
  const stiffness = Number(config.stiffness) > 0 ? Number(config.stiffness) : 170;
  const mass = Number(config.mass) > 0 ? Number(config.mass) : 1;

  const t = localFrame / Math.max(1, Number(fps) || HYPERFRAMES_FPS);
  const omega0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));

  let value;
  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const envelope = Math.exp(-zeta * omega0 * t);
    value = 1 - envelope * (Math.cos(omegaD * t) + ((zeta * omega0) / omegaD) * Math.sin(omegaD * t));
  } else if (Math.abs(zeta - 1) < 1e-4) {
    value = 1 - Math.exp(-omega0 * t) * (1 + omega0 * t);
  } else {
    const s1 = -omega0 * (zeta - Math.sqrt(zeta * zeta - 1));
    const s2 = -omega0 * (zeta + Math.sqrt(zeta * zeta - 1));
    const c2 = s1 / (s1 - s2);
    const c1 = 1 - c2;
    value = 1 - (c1 * Math.exp(s1 * t) + c2 * Math.exp(s2 * t));
  }

  if (Math.abs(1 - value) < 0.001 && t > 0.35) return 1;
  return Number(value.toFixed(4));
}

const PROMO_SCENES = [
  { id: "hero", label: "01 Intro", from: 0, duration: 110 },
  { id: "pin", label: "02 Pin & Context", from: 110, duration: 155 },
  { id: "style", label: "03 Style Workbench", from: 265, duration: 160 },
  { id: "audit-draw", label: "04 A11y & Draw", from: 425, duration: 160 },
  { id: "handoff", label: "05 Dock & Handoff", from: 585, duration: 135 },
];

const PROMO_DURATION_FRAMES = PROMO_SCENES.reduce((acc, s) => Math.max(acc, s.from + s.duration), 0);

const TOUR_CHAPTERS = [
  { id: "pin", index: 0, key: "C", mode: "comment", duration: 150 },
  { id: "style", index: 1, key: "V", mode: "adjust", duration: 150 },
  { id: "audit-draw", index: 2, key: "A", mode: "audit", duration: 165 },
  { id: "handoff", index: 3, key: "L", mode: "ledger", duration: 145 },
];

function resolveScene(frame, scenes = PROMO_SCENES) {
  const list = Array.isArray(scenes) && scenes.length ? scenes : PROMO_SCENES;
  const total = list.reduce((acc, s) => Math.max(acc, s.from + s.duration), 1);
  const f = clampVal(Number(frame) || 0, 0, total - 1);

  let idx = list.length - 1;
  for (let i = 0; i < list.length; i += 1) {
    if (f >= list[i].from && f < list[i].from + list[i].duration) {
      idx = i;
      break;
    }
  }

  const scene = list[idx];
  const localFrame = clampVal(f - scene.from, 0, Math.max(0, scene.duration - 1));
  const progress = scene.duration > 1 ? localFrame / (scene.duration - 1) : 1;
  const enter = hfInterpolate(localFrame, [0, 14], [0, 1], { easing: EASING.easeOutCubic });
  const exit = hfInterpolate(localFrame, [Math.max(1, scene.duration - 12), scene.duration - 1], [1, 0], {
    easing: EASING.easeInOutCubic,
  });

  return {
    index: idx,
    scene,
    frame: f,
    localFrame,
    progress,
    enter,
    exit: idx === list.length - 1 ? 1 : exit,
  };
}

function formatTimecode(frame, fps = HYPERFRAMES_FPS) {
  const safeFps = Math.max(1, Number(fps) || HYPERFRAMES_FPS);
  const secs = Math.max(0, (Number(frame) || 0) / safeFps);
  const mins = Math.floor(secs / 60);
  const rem = secs - mins * 60;
  return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
}

  exports.clampVal = clampVal;
  exports.hfInterpolate = hfInterpolate;
  exports.hfSpring = hfSpring;
  exports.resolveScene = resolveScene;
  exports.formatTimecode = formatTimecode;
  exports.HYPERFRAMES_FPS = HYPERFRAMES_FPS;
  exports.EASING = EASING;
  exports.PROMO_SCENES = PROMO_SCENES;
  exports.PROMO_DURATION_FRAMES = PROMO_DURATION_FRAMES;
  exports.TOUR_CHAPTERS = TOUR_CHAPTERS;
  };

  __mods["core/raf.js"] = function(__req, exports) {
// SPDX-License-Identifier: MIT
// Frame-capped rAF scheduler: one commit per interval, a guaranteed trailing frame, and zero rAF while idle.

function createFrameScheduler(fn, fps = 60, deps = {}) {
  const requestFrame = deps.requestAnimationFrame || ((cb) => requestAnimationFrame(cb));
  const cancelFrame = deps.cancelAnimationFrame || ((id) => cancelAnimationFrame(id));
  const minInterval = 1000 / fps - 1;

  let lastRun = null;
  let pending = false;
  let rafId = 0;

  function commit(ts) {
    const dt = lastRun !== null && ts >= lastRun ? ts - lastRun : 0;
    lastRun = ts;
    fn(ts, dt);
  }

  function frame(ts) {
    rafId = 0;
    const throttled = lastRun !== null && ts >= lastRun && ts - lastRun < minInterval;
    if (!throttled) {
      pending = false;
      commit(ts);
      return;
    }
    rafId = requestFrame(frame);
  }

  function schedule() {
    if (pending) return;
    pending = true;
    rafId = requestFrame(frame);
  }

  function cancel() {
    if (rafId) cancelFrame(rafId);
    rafId = 0;
    pending = false;
    lastRun = null;
  }

  return {
    schedule,
    flush(ts) {
      if (!pending) return;
      if (rafId) cancelFrame(rafId);
      rafId = 0;
      pending = false;
      commit(ts !== undefined ? ts : lastRun !== null ? lastRun : 0);
    },
    cancel,
    isPending() {
      return pending;
    },
  };
}

  exports.createFrameScheduler = createFrameScheduler;
  };

  __mods["ui/icons.js"] = function(__req, exports) {
const ICONS = Object.freeze({
  brand: '<path d="M5 19L19 5M14 5h5v5M5 10V5h5M19 14v5h-5"/>',
  grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
  comment: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8Z"/>',
  sliders: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.2"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.2"/>',
  draw: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  group: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 17.5h7M17.5 14v7"/>',
  ruler: '<path d="M21.3 8.7 15.3 2.7a1 1 0 0 0-1.4 0L2.7 13.9a1 1 0 0 0 0 1.4l6 6a1 1 0 0 0 1.4 0l11.2-11.2a1 1 0 0 0 0-1.4Z"/><path d="m7.5 9.5 2 2M10.5 6.5l2 2M13.5 12.5l2 2"/>',
  audit: '<path d="M12 3 4 7v5c0 5 3.5 8.5 8 9.8 4.5-1.3 8-4.8 8-9.8V7l-8-4Z"/><path d="m9.5 12.2 1.8 1.8 3.7-4"/>',
  ledger: '<path d="M4 6h16M4 12h10M4 18h13"/><circle cx="18.5" cy="12" r="2"/>',
  viewport: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  themeDark: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>',
  themeLight: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  themeHc: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" stroke="none"/>',
  eye: '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.2 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c6.2 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2"/><path d="m2 2 20 20"/>',
  minimize: '<path d="M5 12h14"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  focus: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  duplicate: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/>',
  unlink: '<path d="m18.8 12.2 1.7-1.7a5 5 0 0 0-7.1-7.1l-1.7 1.7M5.2 11.8l-1.7 1.7a5 5 0 0 0 7.1 7.1l1.7-1.7M2 2l20 20"/>',
  eyedropper: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3Z"/>',
  pointer: '<path d="m4 4 7 17 2.5-7.5L21 11Z"/>',
  arrow: '<path d="M5 19 19 5M10 5h9v9"/>',
  line: '<path d="M5 19 19 5"/>',
  rect: '<rect x="4" y="5" width="16" height="14" rx="2"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>',
  step: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M10 10l2-2"/>',
  text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  eraser: '<path d="m7 21-4.3-4.3a2 2 0 0 1 0-2.8l9.9-9.9a2 2 0 0 1 2.8 0l5.9 5.9a2 2 0 0 1 0 2.8L13 21Z"/><path d="M22 21H7"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  spark: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2Z"/>',
});

  exports.ICONS = ICONS;
  };

  __mods["ui/dom-builder.js"] = function(__req, exports) {
const { ICONS } = __req("ui/icons.js");

const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  if (attrs && typeof attrs === "object") {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class" || k === "className") {
        node.className = String(v);
      } else if (k === "text") {
        node.textContent = String(v);
      } else if (k === "style" && typeof v === "object") {
        Object.assign(node.style, v);
      } else if (k === "dataset" && typeof v === "object") {
        for (const [dk, dv] of Object.entries(v)) {
          if (dv != null) node.dataset[dk] = String(dv);
        }
      } else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === true) {
        node.setAttribute(k, "");
      } else {
        node.setAttribute(k, String(v));
      }
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child == null || child === false) continue;
    if (typeof child === "string" || typeof child === "number") {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

function clear(node) {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

function svgIcon(name, size = 16) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = ICONS[name] || ICONS.spark;
  return svg;
}

function makeDraggable(card, handle, onMoved) {
  if (!card || !handle) return () => {};
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;

  function onDown(ev) {
    if (ev.button !== 0) return;
    if (ev.target.closest("button, input, textarea, select")) return;
    dragging = true;
    const rect = card.getBoundingClientRect();
    startX = ev.clientX;
    startY = ev.clientY;
    origLeft = rect.left;
    origTop = rect.top;
    card.style.right = "auto";
    card.style.bottom = "auto";
    card.style.left = `${origLeft}px`;
    card.style.top = `${origTop}px`;
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    ev.preventDefault();
  }

  function onMove(ev) {
    if (!dragging) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = card.offsetWidth || 320;
    const h = card.offsetHeight || 200;
    const nextLeft = Math.max(8, Math.min(vw - w - 8, origLeft + (ev.clientX - startX)));
    const nextTop = Math.max(8, Math.min(vh - Math.min(h, 80) - 8, origTop + (ev.clientY - startY)));
    card.style.left = `${Math.round(nextLeft)}px`;
    card.style.top = `${Math.round(nextTop)}px`;
    if (onMoved) onMoved(nextLeft, nextTop);
  }

  function onUp() {
    if (!dragging) return;
    dragging = false;
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
  }

  handle.addEventListener("pointerdown", onDown);
  return () => {
    handle.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
  };
}

function installScrub(labelEl, getVal, setVal, step = 1, onCommit) {
  if (!labelEl) return;
  labelEl.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    const startX = ev.clientX;
    const startVal = Number(getVal()) || 0;
    let changed = false;
    ev.preventDefault();
    const onMove = (mEv) => {
      const mult = mEv.shiftKey ? 10 : mEv.altKey ? 0.1 : 1;
      const dx = Math.round((mEv.clientX - startX) / 2);
      const next = Math.round((startVal + dx * step * mult) * 100) / 100;
      changed = true;
      setVal(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      if (changed && typeof onCommit === "function") onCommit();
    };
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
  });
}

function installInputScrub(inputEl, { getVal, setVal, onCommit, step = 1, min = -Infinity, max = Infinity }) {
  if (!inputEl) return;
  const DRAG_THRESHOLD = 3;

  inputEl.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    // If already focused for typing, let normal text selection work unless dragged from edge
    const wasFocused = document.activeElement === inputEl || (inputEl.getRootNode && inputEl.getRootNode().activeElement === inputEl);
    if (wasFocused) return;

    const startX = ev.clientX;
    const startVal = Number(getVal()) || 0;
    let scrubbing = false;
    let prevCursor = "";

    ev.preventDefault();

    const onMove = (mEv) => {
      const rawDx = mEv.clientX - startX;
      if (!scrubbing && Math.abs(rawDx) < DRAG_THRESHOLD) return;
      if (!scrubbing) {
        scrubbing = true;
        inputEl.classList.add("is-scrubbing");
        prevCursor = document.body.style.cursor;
        document.body.style.cursor = "ew-resize";
      }
      const mult = mEv.shiftKey ? 10 : mEv.altKey ? 0.1 : 1;
      const dx = Math.round(rawDx / 2);
      const rawNext = Math.round((startVal + dx * step * mult) * 100) / 100;
      const clamped = Math.max(min, Math.min(max, rawNext));
      setVal(clamped);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      if (scrubbing) {
        inputEl.classList.remove("is-scrubbing");
        document.body.style.cursor = prevCursor;
        if (typeof onCommit === "function") onCommit();
      } else {
        inputEl.focus();
        if (typeof inputEl.select === "function") inputEl.select();
      }
    };

    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
  });

  inputEl.addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
    ev.preventDefault();
    const dir = ev.key === "ArrowUp" ? 1 : -1;
    const mult = ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1;
    const cur = Number(getVal()) || 0;
    const rawNext = Math.round((cur + dir * step * mult) * 100) / 100;
    const clamped = Math.max(min, Math.min(max, rawNext));
    setVal(clamped);
    if (typeof onCommit === "function") onCommit();
  });
}

async function copyText(text) {
  const str = String(text || "");
  if (!str) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = str;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    return true;
  } catch {
    return false;
  }
}

  exports.el = el;
  exports.clear = clear;
  exports.svgIcon = svgIcon;
  exports.makeDraggable = makeDraggable;
  exports.installScrub = installScrub;
  exports.installInputScrub = installInputScrub;
  exports.copyText = copyText;
  };

  __mods["ui/tour-toasts.js"] = function(__req, exports) {
const { el, clear, svgIcon } = __req("ui/dom-builder.js");
const { HYPERFRAMES_FPS, EASING, TOUR_CHAPTERS, hfInterpolate, hfSpring, formatTimecode } = __req("core/hyperframes.js");
const { createFrameScheduler } = __req("core/raf.js");

function createToastManager(root) {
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

function createTour(root, { t, actions, onFinish }) {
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

  exports.createToastManager = createToastManager;
  exports.createTour = createTour;
  };

  __mods["ui/reticle.js"] = function(__req, exports) {
const { el, clear } = __req("ui/dom-builder.js");
const { quickLabel, detectComponentName } = __req("core/dom.js");
const { roundPx, boxModelOf, marginBandsFor, paddingBandsFor, gapBandsFor, measureBetween } = __req("core/geometry.js");

function createReticle(root) {
  const layer = el("div", { class: "rl-reticle-layer" });
  const bandsBox = el("div");
  const guidesBox = el("div");
  const groupBox = el("div");
  const reticle = el("div", { class: "rl-reticle", style: { display: "none" } }, [
    el("span", { class: "rl-bracket nw" }),
    el("span", { class: "rl-bracket ne" }),
    el("span", { class: "rl-bracket sw" }),
    el("span", { class: "rl-bracket se" }),
  ]);
  const loupe = el("div", { class: "rl-loupe", style: { display: "none" } });

  layer.appendChild(bandsBox);
  layer.appendChild(groupBox);
  layer.appendChild(reticle);
  layer.appendChild(guidesBox);
  layer.appendChild(loupe);
  root.appendChild(layer);

  function hide() {
    reticle.style.display = "none";
    loupe.style.display = "none";
    clear(bandsBox);
    clear(guidesBox);
  }

  function renderBand(band, cls) {
    if (band.width < 1 || band.height < 1) return;
    const showVal = band.value >= 4 && ((band.width >= 18 && band.height >= 12) || (band.height >= 18 && band.width >= 12));
    bandsBox.appendChild(
      el("div", {
        class: `rl-band ${cls}`,
        text: showVal ? String(band.value) : "",
        style: {
          left: `${Math.round(band.left)}px`,
          top: `${Math.round(band.top)}px`,
          width: `${Math.round(band.width)}px`,
          height: `${Math.round(band.height)}px`,
        },
      })
    );
  }

  function showHover(target, opts = {}) {
    if (!target || typeof target.getBoundingClientRect !== "function") {
      hide();
      return;
    }
    const r = target.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      hide();
      return;
    }

    reticle.style.display = "block";
    reticle.classList.toggle("is-group", opts.mode === "group");
    reticle.style.left = `${Math.round(r.left)}px`;
    reticle.style.top = `${Math.round(r.top)}px`;
    reticle.style.width = `${Math.round(r.width)}px`;
    reticle.style.height = `${Math.round(r.height)}px`;

    // Dual-row optical Loupe HUD
    clear(loupe);
    const label = quickLabel(target);
    const comp = detectComponentName(target);
    const cs = window.getComputedStyle(target);
    const fontSize = cs ? cs.fontSize : "";
    const dims = `${roundPx(r.width)} × ${roundPx(r.height)} px`;

    const row1 = el("div", { class: "rl-loupe-row1" }, [
      el("span", { text: label }),
      comp ? el("span", { class: "rl-loupe-comp", text: `· <${comp}>` }) : null,
    ]);
    const row2 = el("div", { class: "rl-loupe-row2" }, [
      el("span", { text: dims }),
      fontSize ? el("span", { text: `· ${fontSize}` }) : null,
    ]);
    loupe.appendChild(row1);
    loupe.appendChild(row2);
    loupe.style.display = "flex";

    const loupeH = 44;
    const loupeW = Math.min(300, Math.max(150, (label.length + (comp ? comp.length + 5 : 0)) * 7.2 + 24));
    let lx = r.left;
    let ly = r.top - loupeH - 8;
    if (ly < 8) ly = r.bottom + 8;
    if (ly + loupeH > window.innerHeight - 8) ly = Math.max(8, r.top + 8);
    if (lx + loupeW > window.innerWidth - 8) lx = Math.max(8, window.innerWidth - loupeW - 8);
    if (lx < 8) lx = 8;
    loupe.style.left = `${Math.round(lx)}px`;
    loupe.style.top = `${Math.round(ly)}px`;

    // Box-Model overlay bands when rulerOn or adjust mode
    clear(bandsBox);
    if (opts.rulerOn || opts.mode === "adjust") {
      const bm = boxModelOf(target);
      if (bm) {
        for (const b of marginBandsFor(r, bm)) renderBand(b, "rl-band-margin");
        for (const b of paddingBandsFor(r, bm)) renderBand(b, "rl-band-padding");
        for (const b of gapBandsFor(target, bm)) renderBand(b, "rl-band-gap");
      }
    }

    // Alt-hold Figma-style spacing guides against reference element
    clear(guidesBox);
    if (opts.measureRef && opts.measureRef !== target && typeof opts.measureRef.getBoundingClientRect === "function") {
      const refRect = opts.measureRef.getBoundingClientRect();
      const segs = measureBetween(r, refRect);
      for (const seg of segs) {
        if (seg.axis === "h") {
          const w = Math.max(1, seg.end - seg.start);
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide",
              style: { left: `${Math.round(seg.start)}px`, top: `${Math.round(seg.y)}px`, width: `${Math.round(w)}px`, height: "1.5px" },
            })
          );
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide-label",
              text: `${seg.distance}px`,
              style: { left: `${Math.round((seg.start + seg.end) / 2)}px`, top: `${Math.round(seg.y)}px` },
            })
          );
        } else {
          const h = Math.max(1, seg.end - seg.start);
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide",
              style: { left: `${Math.round(seg.x)}px`, top: `${Math.round(seg.start)}px`, width: "1.5px", height: `${Math.round(h)}px` },
            })
          );
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide-label",
              text: `${seg.distance}px`,
              style: { left: `${Math.round(seg.x)}px`, top: `${Math.round((seg.start + seg.end) / 2)}px` },
            })
          );
        }
      }
    }
  }

  function renderGroupSelection(elements = []) {
    clear(groupBox);
    elements.forEach((node, i) => {
      if (!node || typeof node.getBoundingClientRect !== "function") return;
      const r = node.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      groupBox.appendChild(
        el("div", {
          class: "rl-group-outline",
          style: {
            left: `${Math.round(r.left)}px`,
            top: `${Math.round(r.top)}px`,
            width: `${Math.round(r.width)}px`,
            height: `${Math.round(r.height)}px`,
          },
        }, [el("span", { class: "rl-group-index", text: String(i + 1) })])
      );
    });
  }

  function pulseElement(target, variant = "") {
    if (!target || typeof target.getBoundingClientRect !== "function") return;
    const r = target.getBoundingClientRect();
    const ring = el("div", {
      class: variant === "fix" ? "rl-radar-ring is-fix" : "rl-radar-ring",
      style: {
        left: `${Math.round(r.left - 4)}px`,
        top: `${Math.round(r.top - 4)}px`,
        width: `${Math.round(r.width + 8)}px`,
        height: `${Math.round(r.height + 8)}px`,
      },
    });
    layer.appendChild(ring);
    setTimeout(() => ring.remove(), 880);
  }

  return {
    showHover,
    hide,
    renderGroupSelection,
    pulseElement,
    destroy() {
      layer.remove();
    },
  };
}

  exports.createReticle = createReticle;
  };

  __mods["ui/magnetic-dock.js"] = function(__req, exports) {
const { el } = __req("ui/dom-builder.js");
const { TOOLBAR_DOCKS } = __req("core/store.js");
const { computeDockRect, pickBestDock, stepDockTilt } = __req("core/geometry.js");
const { createFrameScheduler } = __req("core/raf.js");

const SVG_NS = "http://www.w3.org/2000/svg";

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

/**
 * Shared magnetic drag, frosted full-size landing preview, dashed tether,
 * velocity tilt, Escape cancel, double-click recenter, and FLIP spring settle
 * controller used by both the main Atelier Dock and the Draw Studio toolbar.
 */
function createMagneticDockController(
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

  const tetherSvg = document.createElementNS(SVG_NS, "svg");
  tetherSvg.setAttribute("class", "rl-dock-tether");
  const tetherLine = document.createElementNS(SVG_NS, "line");
  tetherLine.setAttribute("class", "rl-dock-tether-line");
  const tetherEndDot = document.createElementNS(SVG_NS, "circle");
  tetherEndDot.setAttribute("class", "rl-dock-tether-dot");
  tetherEndDot.setAttribute("r", "3.5");
  tetherSvg.appendChild(tetherLine);
  tetherSvg.appendChild(tetherEndDot);
  dropzones.appendChild(tetherSvg);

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
    const finish = () => {
      if (finished) return;
      finished = true;
      inner.removeEventListener("transitionend", onEnd);
      if (settleTimer) {
        clearTimeout(settleTimer);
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
    settleTimer = setTimeout(finish, duration + 60);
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
    const dragScheduler = createFrameScheduler(renderDragFrame, 60);

    function positionGhost(rect, dockPos, strength, instant = false) {
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      ghost.style.setProperty("--rl-magnet", String(strength));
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
      const dist = Math.hypot(toCx - fromCx, toCy - fromCy);
      const alpha = Math.max(0, Math.min(0.68, (dist - 36) / 140));
      tetherSvg.style.opacity = alpha.toFixed(2);
      if (alpha > 0.01) {
        tetherLine.setAttribute("x1", String(Math.round(fromCx)));
        tetherLine.setAttribute("y1", String(Math.round(fromCy)));
        tetherLine.setAttribute("x2", String(Math.round(toCx)));
        tetherLine.setAttribute("y2", String(Math.round(toCy)));
        tetherEndDot.setAttribute("cx", String(Math.round(toCx)));
        tetherEndDot.setAttribute("cy", String(Math.round(toCy)));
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
      inner.style.transition = "none";

      const vp = { width: window.innerWidth, height: window.innerHeight };
      bestRect = adjustedDockRect(startDock, barSize, vp);
      positionGhost(bestRect, startDock, 1, true);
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

      positionGhost(bestRect, bestDock, magnetStrength, false);
      if (dockChanged) {
        for (const [pos, node] of zoneMap.entries()) {
          node.classList.toggle("is-hot", pos === bestDock);
        }
        ghost.classList.remove("is-slot-pulse");
        void ghost.offsetWidth;
        ghost.classList.add("is-slot-pulse");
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
      // flush commits the final pointer position before measuring; cancel after because flush can re-arm the loop
      if (commit) dragScheduler.flush();

      const dropRect = barEl.getBoundingClientRect();
      dragScheduler.cancel();
      engaged = false;
      dragging = false;

      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      dropzones.classList.remove("is-dragging");
      tetherSvg.style.opacity = "0";
      ghost.classList.remove("is-slot-pulse");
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

  exports.createMagneticDockController = createMagneticDockController;
  };

  __mods["ui/dock.js"] = function(__req, exports) {
const { el, clear, svgIcon } = __req("ui/dom-builder.js");
const { formatHotkey } = __req("core/hotkeys.js");
const { createMagneticDockController } = __req("ui/magnetic-dock.js");

function createDock(root, { store, t, actions }) {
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
    destroy() {
      magnetic.destroy();
      unsub();
      closeVpMenu();
      wrap.remove();
      puck.remove();
    },
  };
}

  exports.createDock = createDock;
  };

  __mods["ui/pins.js"] = function(__req, exports) {
const { el, clear } = __req("ui/dom-builder.js");
const { locate, quickLabel, cssPath } = __req("core/dom.js");
const { pickPointAt } = __req("core/capture.js");
const { clusterEdgePins } = __req("core/geometry.js");
const { createFrameScheduler } = __req("core/raf.js");

function createPinsLayer(root, { store, t, actions }) {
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

  exports.createPinsLayer = createPinsLayer;
  };

  __mods["ui/pin-ledger.js"] = function(__req, exports) {
const { el, clear, svgIcon } = __req("ui/dom-builder.js");
const { locate } = __req("core/dom.js");

function createPinLedger(root, { store, t, actions }) {
  let drawerEl = null;

  function close() {
    if (drawerEl) {
      drawerEl.remove();
      drawerEl = null;
    }
  }

  function render() {
    const state = store.getState();
    if (!state.ledgerOpen || state.minimized) {
      close();
      return;
    }

    if (!drawerEl) {
      drawerEl = el("aside", { class: "rl-drawer", role: "region", "aria-label": t("ledgerTitle", "Pin Ledger") });
      root.appendChild(drawerEl);
    }

    clear(drawerEl);

    const allPins = (state.pins || []).filter((p) => p.kind !== "draw");
    const openPins = allPins.filter((p) => !p.resolved);
    const resolvedPins = allPins.filter((p) => p.resolved);
    const filter = state.ledgerFilter || "all";
    const visible =
      filter === "open" ? openPins : filter === "resolved" ? resolvedPins : allPins;

    const head = el("div", { class: "rl-drawer-head" }, [
      el("div", { class: "rl-drawer-title" }, [
        svgIcon("ledger", 16),
        el("span", { text: t("ledgerTitle", "Pin Ledger") }),
        el("span", { class: "rl-mono", style: { fontSize: "12px", color: "var(--rl-text-dim)" }, text: `${openPins.length}/${allPins.length}` }),
      ]),
      el("div", { class: "rl-pop-actions" }, [
        el("button", {
          class: "rl-icon-btn",
          type: "button",
          title: t("close", "Close"),
          onClick: () => store.setState({ ledgerOpen: false }),
        }, [svgIcon("close", 15)]),
      ]),
    ]);

    const tabs = el("div", { class: "rl-drawer-tabs", role: "tablist" }, [
      filterTab("all", `${t("all", "All")} (${allPins.length})`, filter),
      filterTab("open", `${t("open", "Open")} (${openPins.length})`, filter),
      filterTab("resolved", `${t("resolvedStatus", "Resolved")} (${resolvedPins.length})`, filter),
    ]);

    const body = el("div", { class: "rl-drawer-body" });

    if (!visible.length) {
      body.appendChild(
        el("div", { class: "rl-empty-state" }, [
          svgIcon("comment", 22),
          el("div", { style: { fontWeight: "600", color: "var(--rl-text)" }, text: t("ledgerEmpty", "No pins in this view") }),
          el("div", { style: { fontSize: "12px" }, text: t("ledgerEmptyHint", "Press C to annotate any element or V to record live CSS edits.") }),
        ])
      );
    } else {
      visible.forEach((pin, idx) => {
        const num = pin.index || idx + 1;
        const idxCls = ["rl-list-idx"];
        if (pin.resolved) idxCls.push("is-resolved");
        else if (pin.kind === "style") idxCls.push("is-style");

        const summary =
          pin.comment ||
          (Array.isArray(pin.changes) && pin.changes.length
            ? pin.changes.map((c) => `${c.prop}: ${c.after}`).slice(0, 2).join(" · ")
            : pin.kind === "group"
            ? t("groupedElementsCount", "{n} elements grouped", { n: (pin.selectors || []).length })
            : t("annotationFallback", "Annotation"));

        const item = el("div", {
          class: `rl-list-item${state.selectedPinId === pin.id ? " is-selected" : ""}`,
          onMouseenter: () => {
            const target = pin.selector ? locate(pin.selector) : null;
            if (target) actions.highlightElement(target);
          },
          onMouseleave: () => actions.clearHighlight(),
        }, [
          el("div", { class: "rl-list-top" }, [
            el("button", {
              class: "rl-list-label",
              type: "button",
              onClick: () => actions.jumpToPin(pin.id),
            }, [
              el("span", { class: idxCls.join(" "), text: String(num) }),
              el("span", {
                style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                text: pin.label || pin.selector || t("pseudoElement", "Element"),
              }),
            ]),
            el("div", { class: "rl-pop-actions" }, [
              el("button", {
                class: `rl-icon-btn${pin.resolved ? " is-active" : ""}`,
                type: "button",
                title: pin.resolved ? t("reopen", "Reopen") : t("resolve", "Resolve"),
                onClick: () => actions.toggleResolvePin(pin.id),
              }, [svgIcon("check", 14)]),
              el("button", {
                class: "rl-icon-btn is-danger",
                type: "button",
                title: t("delete", "Delete"),
                onClick: () => actions.deletePin(pin.id),
              }, [svgIcon("trash", 14)]),
            ]),
          ]),
          el("div", { class: "rl-list-text", text: summary }),
          el("div", { class: "rl-list-foot" }, [
            el("span", {
              class: "rl-mono",
              text: `${t(
                pin.kind === "style" ? "pinKindStyle" : pin.kind === "group" ? "pinKindGroup" : "pinKindComment",
                pin.kind || "comment"
              )}${pin.changes?.length ? ` · ${pin.changes.length} Δ` : ""}`,
            }),
            el("button", {
              class: "rl-btn is-ghost is-sm",
              type: "button",
              text: t("inspect", "Inspect"),
              onClick: () => actions.jumpToPin(pin.id),
            }),
          ]),
        ]);

        body.appendChild(item);
      });
    }

    drawerEl.appendChild(head);
    drawerEl.appendChild(tabs);
    drawerEl.appendChild(body);
  }

  function filterTab(id, label, current) {
    return el("button", {
      class: `rl-filter-tab${current === id ? " is-active" : ""}`,
      type: "button",
      role: "tab",
      "aria-selected": String(current === id),
      text: label,
      onClick: () => store.setState({ ledgerFilter: id }),
    });
  }

  const unsub = store.subscribe(render);
  render();

  return {
    render,
    close,
    destroy() {
      unsub();
      close();
    },
  };
}

  exports.createPinLedger = createPinLedger;
  };

  __mods["ui/composer.js"] = function(__req, exports) {
const { el, clear, svgIcon, makeDraggable } = __req("ui/dom-builder.js");
const { quickLabel, cssPath, detectComponentName, detectPseudos } = __req("core/dom.js");
const { placePopover, boxModelOf, roundPx } = __req("core/geometry.js");
const { decodePastedImage } = __req("core/capture.js");
const { dictateLocale } = __req("core/i18n.js");

const MAX_CHARS = 300;

const QUICK_TEMPLATE_DEFS = [
  { id: "spacing", labelKey: "tmplSpacingLabel", fallbackLabel: "Tighten spacing", textKey: "tmplSpacingText", fallbackText: "Tighten padding and alignment here to match surrounding rhythm." },
  { id: "contrast", labelKey: "tmplContrastLabel", fallbackLabel: "Fix contrast", textKey: "tmplContrastText", fallbackText: "Increase text contrast to pass WCAG AA (4.5:1+)." },
  { id: "copy", labelKey: "tmplCopyLabel", fallbackLabel: "Refine copy", textKey: "tmplCopyText", fallbackText: "Shorten and clarify this copy for quicker scannability." },
  { id: "responsive", labelKey: "tmplMobileLabel", fallbackLabel: "Mobile wrap", textKey: "tmplMobileText", fallbackText: "Check mobile wrapping and prevent horizontal overflow." },
];

function createComposer(root, { t, lang, onSubmit, onCancel }) {
  let card = null;
  let cleanupDrag = null;
  let recognition = null;
  let dictating = false;

  function close() {
    stopDictation();
    if (cleanupDrag) {
      cleanupDrag();
      cleanupDrag = null;
    }
    if (card) {
      card.remove();
      card = null;
    }
  }

  function stopDictation() {
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors
      }
      recognition = null;
    }
    dictating = false;
  }

  function open({ target, groupElements = [], clickPoint }) {
    close();
    const isGroup = groupElements.length >= 2;
    const anchorEl = isGroup ? groupElements[0] : target;
    if (!anchorEl) return;

    const label = isGroup
      ? t("groupedElementsCount", "{n} elements grouped", { n: groupElements.length })
      : quickLabel(anchorEl);
    const comp = isGroup ? null : detectComponentName(anchorEl);
    const pseudos = isGroup ? { before: false, after: false } : detectPseudos(anchorEl);
    const bm = boxModelOf(anchorEl);
    const fmtBox = (b) => b ? `${roundPx(b.top)}/${roundPx(b.right)}/${roundPx(b.bottom)}/${roundPx(b.left)}px` : "0px";
    const spacingText = bm ? `M ${fmtBox(bm.margin)} · P ${fmtBox(bm.padding)}` : "M 0px · P 0px";

    let selectedPseudo = "";
    let includeSpacing = false;
    let attachment = null;

    card = el("section", { class: "rl-card", role: "dialog", "aria-label": t("composerTitle", "New Redline Note") });

    const head = el("div", { class: "rl-pop-head" }, [
      el("div", { class: "rl-pop-title-wrap" }, [
        el("div", { class: "rl-pop-title", text: isGroup ? t("groupNoteTitle", "Group Feedback") : t("commentTitle", "Redline Note") }),
        el("div", { class: "rl-pop-sub", text: comp ? `${label} · <${comp}>` : label }),
      ]),
      el("div", { class: "rl-pop-actions" }, [
        el("button", {
          class: "rl-icon-btn",
          type: "button",
          title: t("close", "Close"),
          onClick: () => {
            close();
            if (onCancel) onCancel();
          },
        }, [svgIcon("close", 15)]),
      ]),
    ]);

    const body = el("div", { class: "rl-pop-body" });

    // Scope row: pseudo toggle + spacing context toggle
    const scopeRow = el("div", { class: "rl-scope-row" });
    if (!isGroup && (pseudos.before || pseudos.after)) {
      const seg = el("div", { class: "rl-seg-sm" });
      const opts = [
        { val: "", label: t("pseudoElement", "Element") },
        ...(pseudos.before ? [{ val: "::before", label: "::before" }] : []),
        ...(pseudos.after ? [{ val: "::after", label: "::after" }] : []),
      ];
      const btns = [];
      for (const opt of opts) {
        const b = el("button", {
          class: `rl-seg-btn${opt.val === "" ? " is-active" : ""}`,
          type: "button",
          text: opt.label,
          onClick: () => {
            selectedPseudo = opt.val;
            btns.forEach((x) => x.classList.toggle("is-active", x === b));
          },
        });
        btns.push(b);
        seg.appendChild(b);
      }
      scopeRow.appendChild(seg);
    }

    const spacingBtn = el("button", {
      class: "rl-btn is-sm",
      type: "button",
      title: spacingText,
      text: `+ ${t("attachSpacing", "Box spacing")}`,
      onClick: () => {
        includeSpacing = !includeSpacing;
        spacingBtn.classList.toggle("is-primary", includeSpacing);
      },
    });
    scopeRow.appendChild(spacingBtn);
    body.appendChild(scopeRow);

    // Quick intent templates
    const tmplRow = el("div", { class: "rl-templates" });
    for (const tmpl of QUICK_TEMPLATE_DEFS) {
      const tmplText = t(tmpl.textKey, tmpl.fallbackText);
      tmplRow.appendChild(
        el("button", {
          class: "rl-tmpl-btn",
          type: "button",
          text: t(tmpl.labelKey, tmpl.fallbackLabel),
          onClick: () => {
            textarea.value = textarea.value ? `${textarea.value.trim()} ${tmplText}` : tmplText;
            updateCharMeter();
            textarea.focus();
          },
        })
      );
    }
    body.appendChild(tmplRow);

    // Textarea + bottom 300-char hairline progress bar
    const textarea = el("textarea", {
      class: "rl-textarea",
      placeholder: t("composerPlaceholder", "Describe the change for your agent… (Ctrl/⌘+Enter to send, paste screenshot)"),
      rows: "3",
    });
    const charBar = el("div", { class: "rl-char-bar" });
    const charCount = el("span", { class: "rl-mono", style: { fontSize: "11px", color: "var(--rl-text-muted)" }, text: `0/${MAX_CHARS}` });

    const taShell = el("div", { class: "rl-textarea-shell" }, [
      textarea,
      el("div", { class: "rl-char-track" }, [charBar]),
    ]);
    body.appendChild(taShell);

    const attachSlot = el("div");
    body.appendChild(attachSlot);

    function renderAttachment() {
      clear(attachSlot);
      if (!attachment) return;
      attachSlot.appendChild(
        el("div", { class: "rl-attach-preview" }, [
          el("img", { src: attachment.thumbUrl || attachment.dataUrl, alt: t("pastedReferenceAlt", "Pasted reference") }),
          el("button", {
            class: "rl-attach-remove",
            type: "button",
            title: t("removeImage", "Remove image"),
            onClick: () => {
              attachment = null;
              renderAttachment();
            },
          }, [svgIcon("close", 13)]),
        ])
      );
    }

    function updateCharMeter() {
      const len = textarea.value.length;
      const pct = Math.min(100, Math.round((len / MAX_CHARS) * 100));
      charBar.style.width = `${pct}%`;
      charBar.classList.toggle("is-warn", len >= MAX_CHARS * 0.8 && len <= MAX_CHARS);
      charBar.classList.toggle("is-over", len > MAX_CHARS);
      charCount.textContent = `${len}/${MAX_CHARS}`;
      charCount.style.color = len > MAX_CHARS ? "var(--rl-danger)" : "var(--rl-text-muted)";
    }

    textarea.addEventListener("input", updateCharMeter);

    textarea.addEventListener("paste", async (ev) => {
      const items = ev.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type && item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (!blob) continue;
          ev.preventDefault();
          const decoded = await decodePastedImage(blob);
          if (decoded) {
            attachment = decoded;
            renderAttachment();
          }
          break;
        }
      }
    });

    textarea.addEventListener("keydown", (ev) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
        ev.preventDefault();
        submit();
      }
    });

    // Voice dictation button (if Web Speech API is available)
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = SpeechRec
      ? el("button", {
          class: "rl-icon-btn",
          type: "button",
          title: t("dictate", "Voice dictation"),
          onClick: () => {
            if (dictating) {
              stopDictation();
              micBtn.classList.remove("is-active");
              return;
            }
            try {
              recognition = new SpeechRec();
              recognition.lang = dictateLocale(lang ? lang() : "en");
              recognition.interimResults = false;
              recognition.onresult = (resEv) => {
                const text = resEv.results?.[0]?.[0]?.transcript || "";
                if (text) {
                  textarea.value = textarea.value ? `${textarea.value.trim()} ${text}` : text;
                  updateCharMeter();
                }
              };
              recognition.onend = () => {
                dictating = false;
                micBtn.classList.remove("is-active");
              };
              recognition.onerror = () => {
                dictating = false;
                micBtn.classList.remove("is-active");
              };
              dictating = true;
              micBtn.classList.add("is-active");
              recognition.start();
            } catch {
              dictating = false;
            }
          },
        }, [svgIcon("mic", 15)])
      : null;

    function submit() {
      const comment = textarea.value.trim();
      if (!comment && !attachment) {
        textarea.focus();
        return;
      }
      const rect = anchorEl.getBoundingClientRect();
      const relX =
        clickPoint && rect.width > 0
          ? Math.max(0.05, Math.min(0.96, (clickPoint.x - rect.left) / rect.width))
          : 0.92;
      const relY =
        clickPoint && rect.height > 0
          ? Math.max(0.05, Math.min(0.95, (clickPoint.y - rect.top) / rect.height))
          : 0.14;

      const payload = {
        kind: isGroup ? "group" : "comment",
        target: anchorEl,
        groupElements: isGroup ? [...groupElements] : [],
        selector: cssPath(anchorEl),
        selectors: isGroup ? groupElements.map((n) => cssPath(n)) : [cssPath(anchorEl)],
        label,
        component: comp,
        pseudo: selectedPseudo,
        comment: includeSpacing ? `${comment}\n[Box: ${spacingText}]` : comment,
        attachment: attachment ? attachment.dataUrl : null,
        thumb: attachment ? attachment.thumbUrl : null,
        relX,
        relY,
        pageX: Math.round((clickPoint?.x ?? rect.right) + (window.scrollX || 0)),
        pageY: Math.round((clickPoint?.y ?? rect.top) + (window.scrollY || 0)),
      };

      close();
      if (onSubmit) onSubmit(payload);
    }

    const foot = el("div", { class: "rl-pop-foot" }, [
      el("div", { style: { display: "flex", alignItems: "center", gap: "8px" } }, [
        micBtn,
        charCount,
      ]),
      el("div", { style: { display: "flex", alignItems: "center", gap: "6px" } }, [
        el("button", {
          class: "rl-btn is-ghost is-sm",
          type: "button",
          text: t("cancel", "Cancel"),
          onClick: () => {
            close();
            if (onCancel) onCancel();
          },
        }),
        el("button", {
          class: "rl-btn is-primary is-sm",
          type: "button",
          onClick: submit,
        }, [svgIcon("send", 13), el("span", { text: t("sendPin", "Send Pin") })]),
      ]),
    ]);

    card.appendChild(head);
    card.appendChild(body);
    card.appendChild(foot);
    root.appendChild(card);

    const pos = placePopover(
      anchorEl.getBoundingClientRect(),
      { width: 356, height: 330 },
      { width: window.innerWidth, height: Math.max(360, window.innerHeight - 104) }
    );
    card.style.left = `${Math.round(pos.left)}px`;
    card.style.top = `${Math.round(pos.top)}px`;

    cleanupDrag = makeDraggable(card, head);
    setTimeout(() => textarea.focus(), 20);
  }

  return {
    open,
    close,
    isOpen: () => Boolean(card),
  };
}

  exports.createComposer = createComposer;
  };

  __mods["ui/pin-inspector.js"] = function(__req, exports) {
const { el, clear, svgIcon, makeDraggable, copyText } = __req("ui/dom-builder.js");
const { locate, ancestorTrail, quickLabel } = __req("core/dom.js");
const { placePopover, roundPx } = __req("core/geometry.js");
const { buildCssPatch } = __req("core/css-engine.js");
const { auditElement, imageFormatHint, imageScaleNote } = __req("core/color-a11y.js");

function createPinInspector(root, { store, t, actions }) {
  let card = null;
  let cleanupDrag = null;
  let previewRevert = null;

  function revertPreview() {
    if (previewRevert) {
      previewRevert();
      previewRevert = null;
    }
  }

  function close() {
    revertPreview();
    if (cleanupDrag) {
      cleanupDrag();
      cleanupDrag = null;
    }
    if (card) {
      card.remove();
      card = null;
    }
  }

  function open(pinId) {
    close();
    const state = store.getState();
    const pin = state.pins.find((p) => p.id === pinId);
    if (!pin) return;

    const target = pin.selector ? locate(pin.selector) : null;
    let editingComment = false;

    card = el("section", {
      class: "rl-card",
      role: "dialog",
      "aria-label": t("pinNumberLabel", "Pin #{n}", { n: pin.index || "" }),
    });

    function renderContent() {
      if (!card) return;
      const latest = store.getState().pins.find((p) => p.id === pinId);
      if (!latest) {
        close();
        return;
      }
      clear(card);

      const kindLabel = t(
        latest.kind === "style" ? "pinKindStyle" : latest.kind === "group" ? "pinKindGroup" : "pinKindComment",
        latest.kind || "comment"
      );

      const head = el("div", { class: "rl-pop-head" }, [
        el("div", { class: "rl-pop-title-wrap" }, [
          el("div", {
            class: "rl-pop-title",
            text: `#${latest.index || 1} · ${latest.label || latest.selector || t("pinWord", "Pin")}`,
          }),
          el("div", {
            class: "rl-pop-sub",
            text: `${kindLabel}${latest.pseudo || ""}${latest.resolved ? ` · ${t("resolvedStatus", "Resolved")}` : ""}`,
          }),
        ]),
        el("div", { class: "rl-pop-actions" }, [
          el("button", {
            class: `rl-icon-btn${store.getState().spotlightPinId === latest.id ? " is-active" : ""}`,
            type: "button",
            title: t("spotlight", "Toggle Focus Spotlight"),
            onClick: () => {
              actions.toggleSpotlight(latest.id);
              renderContent();
            },
          }, [svgIcon("focus", 15)]),
          el("button", {
            class: "rl-icon-btn",
            type: "button",
            title: t("duplicate", "Duplicate pin"),
            onClick: () => actions.duplicatePin(latest.id),
          }, [svgIcon("duplicate", 14)]),
          el("button", {
            class: "rl-icon-btn",
            type: "button",
            title: t("close", "Close"),
            onClick: () => {
              close();
              store.setState({ selectedPinId: null, spotlightPinId: null });
            },
          }, [svgIcon("close", 15)]),
        ]),
      ]);

      const body = el("div", { class: "rl-pop-body" });

      // Clickable DOM Ancestor Breadcrumb Trail (outermost -> target)
      if (target) {
        const parents = ancestorTrail(target, 3).reverse();
        const trail = [...parents, { element: target, label: quickLabel(target), selector: latest.selector || "" }];
        if (trail.length) {
          const crumbWrap = el("div", { class: "rl-breadcrumbs" });
          trail.forEach((step, idx) => {
            if (idx > 0) crumbWrap.appendChild(el("span", { class: "rl-crumb-sep", text: "›" }));
            const isLeaf = idx === trail.length - 1;
            crumbWrap.appendChild(
              el("button", {
                class: `rl-crumb${isLeaf ? " is-leaf" : ""}`,
                type: "button",
                text: step.label,
                title: step.selector,
                onMouseenter: () => actions.highlightElement(step.element),
                onMouseleave: () => actions.clearHighlight(),
                onClick: () => {
                  actions.reanchorPin(latest.id, {
                    selector: step.selector,
                    label: quickLabel(step.element),
                  });
                  actions.pulseElement(step.element);
                },
              })
            );
          });
          body.appendChild(crumbWrap);
        }
      }

      // Comment display or inline editor
      if (editingComment) {
        const ta = el("textarea", { class: "rl-textarea", rows: "3" });
        ta.value = latest.comment || "";
        const editBox = el("div", { class: "rl-textarea-shell" }, [ta]);
        const row = el("div", { style: { display: "flex", justifyContent: "flex-end", gap: "6px" } }, [
          el("button", {
            class: "rl-btn is-ghost is-sm",
            type: "button",
            text: t("cancel", "Cancel"),
            onClick: () => {
              editingComment = false;
              renderContent();
            },
          }),
          el("button", {
            class: "rl-btn is-primary is-sm",
            type: "button",
            text: t("save", "Save"),
            onClick: () => {
              actions.updatePinComment(latest.id, ta.value.trim());
              editingComment = false;
              renderContent();
            },
          }),
        ]);
        body.appendChild(editBox);
        body.appendChild(row);
      } else {
        const noteCard = el("div", { class: "rl-diag-card" }, [
          el("div", { class: "rl-diag-head" }, [
            el("span", { text: t("note", "Feedback Note") }),
            el("button", {
              class: "rl-icon-btn",
              type: "button",
              title: t("editNote", "Edit comment"),
              onClick: () => {
                editingComment = true;
                renderContent();
              },
            }, [svgIcon("edit", 14)]),
          ]),
          el("div", {
            style: { fontSize: "12.5px", color: "var(--rl-text)", whiteSpace: "pre-wrap" },
            text: latest.comment || t("noComment", "(No note attached)"),
          }),
        ]);
        body.appendChild(noteCard);
      }

      // Attached / captured screenshot thumbnail
      const imgSrc = latest.thumb || latest.attachment || latest.screenshot;
      if (imgSrc) {
        body.appendChild(
          el("div", { class: "rl-attach-preview" }, [
            el("img", { src: imgSrc, alt: t("capturedPinContextAlt", "Captured pin context") }),
          ])
        );
      }

      // CSS Diff Table + Copy CSS / Copy Selector
      const patchCss = buildCssPatch(latest);
      if (Array.isArray(latest.changes) && latest.changes.length) {
        const table = el("div", { class: "rl-diff-table" });
        for (const ch of latest.changes) {
          table.appendChild(
            el("div", { class: "rl-diff-row" }, [
              el("span", { class: "rl-diff-prop", text: ch.prop }),
              el("span", { class: "rl-diff-vals" }, [
                ch.before ? el("span", { class: "rl-diff-before", text: ch.before }) : null,
                el("span", { class: "rl-diff-after", text: ch.after }),
              ]),
            ])
          );
        }
        body.appendChild(table);
      }

      // Copy utility row
      const copyRow = el("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap", flexShrink: "0" } }, [
        el("button", {
          class: "rl-btn is-sm",
          type: "button",
          onClick: async () => {
            await copyText(latest.selector || "");
            actions.toast(t("copiedSelector", "Selector copied"));
          },
        }, [svgIcon("copy", 13), el("span", { text: t("copySelector", "Copy selector") })]),
        patchCss
          ? el("button", {
              class: "rl-btn is-sm",
              type: "button",
              onClick: async () => {
                await copyText(patchCss);
                actions.toast(t("copiedCss", "CSS patch copied"));
              },
            }, [svgIcon("copy", 13), el("span", { text: t("copyCss", "Copy CSS") })])
          : null,
        target
          ? el("button", {
              class: "rl-btn is-sm",
              type: "button",
              onClick: () => {
                close();
                actions.openStyleWorkbench(target);
              },
            }, [svgIcon("sliders", 13), el("span", { text: t("tweakStyle", "Tweak CSS") })])
          : null,
      ]);
      body.appendChild(copyRow);

      // Image Telemetry if target is <img>
      if (target && target.tagName === "IMG") {
        const r = target.getBoundingClientRect();
        const nat = { w: target.naturalWidth || 0, h: target.naturalHeight || 0 };
        const ren = { w: roundPx(r.width), h: roundPx(r.height) };
        const fmt = imageFormatHint(target.currentSrc || target.src || "");
        const scaleNote = imageScaleNote(nat, ren);
        const scaleStr = scaleNote
          ? ` · ${t(scaleNote.kind === "upscaled" ? "imgScaleUpscaled" : "imgScaleDownscaled", scaleNote.kind)} ${scaleNote.percent}%`
          : "";
        body.appendChild(
          el("div", { class: "rl-diag-card" }, [
            el("div", { class: "rl-diag-head" }, [
              el("span", { text: t("imgDetails", "Image details") }),
              el("span", { class: "rl-mono", style: { fontSize: "11px", color: "var(--rl-sky)" }, text: fmt || "IMG" }),
            ]),
            el("div", {
              class: "rl-diag-meta",
              text: t("imgTelemetryLine", "Natural {nw}×{nh} · Rendered {rw}×{rh}{scale}", {
                nw: nat.w,
                nh: nat.h,
                rw: ren.w,
                rh: ren.h,
                scale: scaleStr,
              }),
            }),
          ])
        );
      }

      // Inline A11y Diagnostics with Preview -> Apply / Discard
      if (target) {
        const findings = auditElement(target).filter((r) => r.status !== "pass");
        if (findings.length) {
          for (const f of findings.slice(0, 2)) {
            const titleMap = {
              contrast: t("auditCheckContrast", "Low text contrast"),
              alt: t("auditCheckAlt", "Missing image alt"),
              name: t("auditCheckName", "Missing accessible name"),
              targetSize: t("auditCheckTargetSize", "Undersized touch target"),
              overflow: t("auditCheckOverflow", "Horizontal overflow"),
            };
            const detail = f.fix
              ? `${f.fix.prop}: ${f.fix.before} → ${f.fix.after}`
              : t("auditMeasured", "Measured {val}", { val: f.value });
            const diagCard = el("div", { class: "rl-diag-card" }, [
              el("div", { class: "rl-diag-head" }, [
                el("span", { style: { color: "var(--rl-amber)" }, text: titleMap[f.check] || f.check }),
                el("span", { class: "rl-mono", style: { fontSize: "11px" }, text: f.value || "" }),
              ]),
              el("div", { class: "rl-diag-meta", text: detail }),
            ]);

            if (f.fix) {
              const fixRow = el("div", { style: { display: "flex", gap: "6px" } });
              const previewBtn = el("button", {
                class: "rl-btn is-sm",
                type: "button",
                text: t("previewFix", "Preview fix"),
                onClick: () => {
                  revertPreview();
                  const undoFn = actions.previewAuditFix(target, f);
                  previewRevert = undoFn;
                  clear(fixRow);
                  fixRow.appendChild(
                    el("button", {
                      class: "rl-btn is-primary is-sm",
                      type: "button",
                      text: t("applyFix", "Apply & Pin"),
                      onClick: () => {
                        previewRevert = null;
                        actions.commitAuditFix(target, f);
                        renderContent();
                      },
                    })
                  );
                  fixRow.appendChild(
                    el("button", {
                      class: "rl-btn is-ghost is-sm",
                      type: "button",
                      text: t("discard", "Discard"),
                      onClick: () => {
                        revertPreview();
                        renderContent();
                      },
                    })
                  );
                },
              });
              fixRow.appendChild(previewBtn);
              diagCard.appendChild(fixRow);
            }
            body.appendChild(diagCard);
          }
        }
      }

      const foot = el("div", { class: "rl-pop-foot" }, [
        el("button", {
          class: `rl-btn is-sm${latest.resolved ? "" : " is-primary"}`,
          type: "button",
          onClick: () => {
            actions.toggleResolvePin(latest.id);
            renderContent();
          },
        }, [
          svgIcon("check", 13),
          el("span", { text: latest.resolved ? t("reopen", "Reopen") : t("resolve", "Resolve") }),
        ]),
        el("button", {
          class: "rl-btn is-ghost is-sm",
          type: "button",
          style: { color: "var(--rl-danger)" },
          onClick: () => {
            close();
            actions.deletePin(latest.id);
          },
        }, [svgIcon("trash", 13), el("span", { text: t("delete", "Delete") })]),
      ]);

      card.appendChild(head);
      card.appendChild(body);
      card.appendChild(foot);

      if (cleanupDrag) cleanupDrag();
      cleanupDrag = makeDraggable(card, head);
    }

    root.appendChild(card);
    renderContent();

    const anchorRect = target
      ? target.getBoundingClientRect()
      : { left: 120, top: 120, right: 160, bottom: 160, width: 40, height: 40 };
    const pos = placePopover(
      anchorRect,
      { width: 356, height: 390 },
      { width: window.innerWidth, height: Math.max(380, window.innerHeight - 104) }
    );
    card.style.left = `${Math.round(pos.left)}px`;
    card.style.top = `${Math.round(pos.top)}px`;
  }

  return {
    open,
    close,
    refresh: () => {
      const id = store.getState().selectedPinId;
      if (card && id) open(id);
    },
    isOpen: () => Boolean(card),
  };
}

  exports.createPinInspector = createPinInspector;
  };

  __mods["ui/style-inspector.js"] = function(__req, exports) {
const { el, clear, svgIcon, makeDraggable, installScrub, installInputScrub } = __req("ui/dom-builder.js");
const { quickLabel, cssPath } = __req("core/dom.js");
const { placePopover, roundPx } = __req("core/geometry.js");
const { parseColor, hexOf } = __req("core/color-a11y.js");
const { FONT_OPTIONS, FORCE_STATE_CLASSES, parseNumeric, formatNumeric, rootFontSizePx, pxToRem, remToPx, cssPasteEntries, parseSimpleShadow, serializeSimpleShadow, parseSimpleTransform, serializeSimpleTransform, collectCustomProps, createLivePatch, buildForceRules, createHistoryStack } = __req("core/css-engine.js");

function createStyleInspector(root, { t, onConfirm, onCancel, onToast }) {
  let card = null;
  let cleanupDrag = null;
  let livePatch = null;
  let forceStyleEl = null;
  let activeTarget = null;
  let activeStates = new Set();

  function clearForceStates() {
    if (activeTarget) {
      for (const cls of Object.values(FORCE_STATE_CLASSES)) {
        activeTarget.classList.remove(cls);
      }
    }
    if (forceStyleEl) {
      forceStyleEl.remove();
      forceStyleEl = null;
    }
    activeStates.clear();
  }

  function syncForceStates() {
    if (!activeTarget) return;
    for (const [key, cls] of Object.entries(FORCE_STATE_CLASSES)) {
      activeTarget.classList.toggle(cls, activeStates.has(key));
    }
    if (forceStyleEl) {
      forceStyleEl.remove();
      forceStyleEl = null;
    }
    const list = Array.from(activeStates);
    if (!list.length) return;
    const css = buildForceRules(activeTarget, list);
    if (css) {
      forceStyleEl = document.createElement("style");
      forceStyleEl.dataset.rlForce = "1";
      forceStyleEl.textContent = css;
      document.head.appendChild(forceStyleEl);
    }
  }

  function close(revert = true) {
    if (revert && livePatch) {
      livePatch.revert();
    }
    clearForceStates();
    if (cleanupDrag) {
      cleanupDrag();
      cleanupDrag = null;
    }
    if (card) {
      card.remove();
      card = null;
    }
    livePatch = null;
    activeTarget = null;
  }

  function open(target) {
    close(true);
    if (!target || target.nodeType !== 1) return;
    activeTarget = target;
    livePatch = createLivePatch(target);
    const history = createHistoryStack(livePatch.snapshot());
    const tokens = collectCustomProps(target);
    const rootPx = rootFontSizePx();
    const label = quickLabel(target);

    let activeTab = "visual"; // visual | layout | type
    let unit = "px"; // px | rem
    let searchQuery = "";
    let linkMargin = false;
    let linkPadding = false;
    let noteText = "";

    card = el("section", {
      class: "rl-card is-workbench",
      role: "dialog",
      "aria-label": t("styleWorkbench", "Style Workbench"),
    });

    // Live CSS Paste anywhere on the workbench
    card.addEventListener("paste", (ev) => {
      const targetNode = ev.target;
      if (targetNode && (targetNode.tagName === "INPUT" || targetNode.tagName === "TEXTAREA")) {
        const text = ev.clipboardData?.getData("text/plain") || "";
        if (!text.includes(":")) return;
        const parsed = cssPasteEntries(text);
        if (parsed.length >= 2 || text.includes(";")) {
          ev.preventDefault();
          for (const entry of parsed) {
            livePatch.set(entry.prop, entry.value);
          }
          history.push(livePatch.snapshot());
          if (onToast) onToast(t("cssPastedApplied", "{n} adjustments applied", { n: parsed.length }));
          renderBody();
          updateMeta();
        }
        return;
      }
      const text = ev.clipboardData?.getData("text/plain") || "";
      const parsed = cssPasteEntries(text);
      if (parsed.length) {
        ev.preventDefault();
        for (const entry of parsed) {
          livePatch.set(entry.prop, entry.value);
        }
        history.push(livePatch.snapshot());
        if (onToast) onToast(t("cssPastedApplied", "{n} adjustments applied", { n: parsed.length }));
        renderBody();
        updateMeta();
      }
    });

    const diffBadge = el("span", { class: "rl-diff-badge", text: "0 Δ" });
    const undoBtn = el("button", {
      class: "rl-icon-btn",
      type: "button",
      title: t("undo", "Undo"),
      onClick: () => {
        const prev = history.undo();
        if (prev) {
          livePatch.applySnapshot(prev);
          renderBody();
          updateMeta();
        }
      },
    }, [svgIcon("undo", 14)]);

    const redoBtn = el("button", {
      class: "rl-icon-btn",
      type: "button",
      title: t("redo", "Redo"),
      onClick: () => {
        const next = history.redo();
        if (next) {
          livePatch.applySnapshot(next);
          renderBody();
          updateMeta();
        }
      },
    }, [svgIcon("redo", 14)]);

    const head = el("div", { class: "rl-pop-head" }, [
      el("div", { class: "rl-pop-title-wrap" }, [
        el("div", { class: "rl-pop-title", text: t("styleWorkbench", "Style Workbench") }),
        el("div", { class: "rl-pop-sub", text: label }),
      ]),
      el("div", { class: "rl-pop-actions" }, [
        diffBadge,
        undoBtn,
        redoBtn,
        el("button", {
          class: "rl-icon-btn",
          type: "button",
          title: t("close", "Close"),
          onClick: () => {
            close(true);
            if (onCancel) onCancel();
          },
        }, [svgIcon("close", 15)]),
      ]),
    ]);

    // Toolbar: Force States + px/rem toggle
    const forceWrap = el("div", { class: "rl-seg-sm" });
    const stateBtns = {};
    for (const st of ["hover", "focus", "active"]) {
      const b = el("button", {
        class: "rl-seg-btn",
        type: "button",
        text: `:${st}`,
        onClick: () => {
          if (activeStates.has(st)) activeStates.delete(st);
          else activeStates.add(st);
          b.classList.toggle("is-active", activeStates.has(st));
          syncForceStates();
          renderBody();
        },
      });
      stateBtns[st] = b;
      forceWrap.appendChild(b);
    }

    const unitWrap = el("div", { class: "rl-seg-sm" });
    const pxBtn = el("button", {
      class: "rl-seg-btn is-active",
      type: "button",
      text: "px",
      onClick: () => {
        unit = "px";
        pxBtn.classList.add("is-active");
        remBtn.classList.remove("is-active");
        renderBody();
      },
    });
    const remBtn = el("button", {
      class: "rl-seg-btn",
      type: "button",
      text: "rem",
      onClick: () => {
        unit = "rem";
        remBtn.classList.add("is-active");
        pxBtn.classList.remove("is-active");
        renderBody();
      },
    });
    unitWrap.appendChild(pxBtn);
    unitWrap.appendChild(remBtn);

    const toolbar = el("div", { class: "rl-insp-toolbar" }, [forceWrap, unitWrap]);

    // 3-Tab Switcher
    const tabBtns = {};
    const tabsRow = el("div", { class: "rl-insp-tabs", role: "tablist" }, [
      makeTab("visual", t("tabVisual", "Visual")),
      makeTab("layout", t("tabLayout", "Layout")),
      makeTab("type", t("tabTypeFx", "Type & FX")),
    ]);

    function makeTab(id, title) {
      const btn = el("button", {
        class: `rl-tab-btn${activeTab === id ? " is-active" : ""}`,
        type: "button",
        role: "tab",
        text: title,
        onClick: () => {
          activeTab = id;
          for (const [k, node] of Object.entries(tabBtns)) {
            node.classList.toggle("is-active", k === id);
          }
          renderBody();
        },
      });
      tabBtns[id] = btn;
      return btn;
    }

    // Global property search
    const searchInput = el("input", {
      class: "rl-input",
      type: "search",
      placeholder: t("searchProps", "Filter properties (e.g. padding, radius, shadow)…"),
      onInput: (ev) => {
        searchQuery = ev.target.value.trim().toLowerCase();
        renderBody();
      },
    });
    const searchRow = el("div", { class: "rl-search-row" }, [searchInput]);

    const body = el("div", { class: "rl-pop-body" });

    // Footer with optional note + Cancel / Confirm
    const noteInput = el("input", {
      class: "rl-input",
      type: "text",
      placeholder: t("styleNotePlaceholder", "Optional note for agent…"),
      style: { flex: "1" },
      onInput: (ev) => {
        noteText = ev.target.value;
      },
    });

    const confirmBtn = el("button", {
      class: "rl-btn is-primary is-sm",
      type: "button",
      onClick: () => {
        const changes = livePatch.diff();
        const edits = livePatch.editsObject();
        const rect = activeTarget.getBoundingClientRect();
        const payload = {
          kind: "style",
          target: activeTarget,
          selector: cssPath(activeTarget),
          label,
          comment:
            noteText.trim() ||
            (changes.length
              ? t("styleAdjustedComment", "Adjusted {n} style property(ies)", { n: changes.length })
              : t("styleInspectionNote", "Style inspection note")),
          changes,
          edits,
          relX: 0.92,
          relY: 0.14,
          pageX: Math.round(rect.right + (window.scrollX || 0)),
          pageY: Math.round(rect.top + (window.scrollY || 0)),
        };
        close(false);
        if (onConfirm) onConfirm(payload);
      },
    }, [svgIcon("check", 13), el("span", { text: t("confirmPin", "Confirm & Pin") })]);

    const foot = el("div", { class: "rl-pop-foot", style: { flexDirection: "column", alignItems: "stretch", gap: "8px" } }, [
      noteInput,
      el("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, [
        el("button", {
          class: "rl-btn is-ghost is-sm",
          type: "button",
          text: t("cancelRevert", "Cancel & Revert"),
          onClick: () => {
            close(true);
            if (onCancel) onCancel();
          },
        }),
        confirmBtn,
      ]),
    ]);

    card.appendChild(head);
    card.appendChild(toolbar);
    card.appendChild(tabsRow);
    card.appendChild(searchRow);
    card.appendChild(body);
    card.appendChild(foot);
    root.appendChild(card);

    function updateMeta() {
      const count = livePatch.diff().length;
      diffBadge.textContent = `${count} Δ`;
      undoBtn.disabled = !history.canUndo();
      redoBtn.disabled = !history.canRedo();
    }

    function applyProp(prop, val, commitHistory = true) {
      livePatch.set(prop, val);
      if (commitHistory) history.push(livePatch.snapshot());
      updateMeta();
    }

    function isChanged(prop) {
      return livePatch.diff().some((d) => d.prop === prop);
    }

    function displayLength(prop) {
      const raw = livePatch.getComputed(prop);
      const p = parseNumeric(raw);
      if (!p) return raw || "";
      if (unit === "rem" && p.unit === "px") {
        return formatNumeric(pxToRem(p.num, rootPx), "rem");
      }
      if (unit === "px" && p.unit === "rem") {
        return formatNumeric(remToPx(p.num, rootPx), "px");
      }
      return formatNumeric(p.num, p.unit || unit);
    }

    function normalizeLengthInput(raw) {
      const s = String(raw || "").trim();
      if (!s) return "";
      if (/^-?\d+(\.\d+)?$/.test(s)) return `${s}${unit}`;
      return s;
    }

    function matchesSearch(...keywords) {
      if (!searchQuery) return true;
      return keywords.some((k) => String(k).toLowerCase().includes(searchQuery));
    }

    function numericField(prop, title, step = 1) {
      const val = displayLength(prop);
      const labelNode = el("label", { class: `rl-field-label${isChanged(prop) ? " is-changed" : ""}` }, [
        el("span", { text: title }),
      ]);
      const input = el("input", {
        class: "rl-input rl-mono",
        type: "text",
        value: val,
        onChange: () => {
          applyProp(prop, normalizeLengthInput(input.value));
          labelNode.classList.toggle("is-changed", isChanged(prop));
        },
      });
      installScrub(
        labelNode,
        () => {
          const p = parseNumeric(input.value);
          return p ? p.num : 0;
        },
        (nextNum) => {
          const formatted = formatNumeric(nextNum, unit);
          input.value = formatted;
          applyProp(prop, formatted, false);
          labelNode.classList.toggle("is-changed", isChanged(prop));
        },
        unit === "rem" ? 0.125 : step
      );
      labelNode.addEventListener("pointerup", () => history.push(livePatch.snapshot()));
      return el("div", { class: "rl-field" }, [labelNode, input]);
    }

    function colorField(prop, title) {
      const current = livePatch.getComputed(prop);
      const parsed = parseColor(current);
      const hex = parsed ? hexOf(parsed) : "#000000";
      const labelNode = el("label", { class: `rl-field-label${isChanged(prop) ? " is-changed" : ""}` }, [
        el("span", { text: title }),
      ]);
      const swatch = el("input", {
        class: "rl-swatch-input",
        type: "color",
        value: hex,
        onInput: () => {
          textIn.value = swatch.value;
          applyProp(prop, swatch.value, false);
          labelNode.classList.toggle("is-changed", isChanged(prop));
        },
        onChange: () => history.push(livePatch.snapshot()),
      });
      const textIn = el("input", {
        class: "rl-input rl-mono",
        type: "text",
        value: hex,
        onChange: () => {
          const v = textIn.value.trim();
          applyProp(prop, v);
          const p = parseColor(v);
          if (p) swatch.value = hexOf(p);
          labelNode.classList.toggle("is-changed", isChanged(prop));
        },
      });

      const eyeBtn =
        typeof window.EyeDropper === "function"
          ? el("button", {
              class: "rl-icon-btn",
              type: "button",
              title: t("eyedropper", "Pick a color from the page"),
              onClick: async () => {
                try {
                  const picked = await new window.EyeDropper().open();
                  if (picked?.sRGBHex) {
                    swatch.value = picked.sRGBHex;
                    textIn.value = picked.sRGBHex;
                    applyProp(prop, picked.sRGBHex);
                    labelNode.classList.toggle("is-changed", isChanged(prop));
                  }
                } catch {
                  // Cancelled eyedropper
                }
              },
            }, [svgIcon("eyedropper", 14)])
          : null;

      const tokenStrip =
        tokens.colorTokens.length > 0
          ? el(
              "div",
              { class: "rl-token-strip" },
              tokens.colorTokens.slice(0, 10).map((tok) =>
                el("button", {
                  class: "rl-token-chip",
                  type: "button",
                  title: `${tok.name}: ${tok.value}`,
                  style: { background: tok.value },
                  onClick: () => {
                    textIn.value = tok.varRef;
                    const pTok = parseColor(tok.value);
                    if (pTok) swatch.value = hexOf(pTok);
                    applyProp(prop, tok.varRef);
                    labelNode.classList.toggle("is-changed", isChanged(prop));
                  },
                })
              )
            )
          : null;

      return el("div", { class: "rl-field" }, [
        labelNode,
        el("div", { class: "rl-color-row" }, [swatch, textIn, eyeBtn]),
        tokenStrip,
      ]);
    }

    function selectField(prop, title, options) {
      const cur = livePatch.getComputed(prop);
      const labelNode = el("label", { class: `rl-field-label${isChanged(prop) ? " is-changed" : ""}` }, [
        el("span", { text: title }),
      ]);
      const sel = el("select", {
        class: "rl-select",
        onChange: () => {
          applyProp(prop, sel.value);
          labelNode.classList.toggle("is-changed", isChanged(prop));
        },
      });
      for (const opt of options) {
        const val = typeof opt === "string" ? opt : opt.value;
        const text = typeof opt === "string" ? opt : opt.label;
        const o = el("option", { value: val, text });
        if (val && cur.toLowerCase().includes(val.toLowerCase().split(",")[0].replace(/"/g, ""))) {
          o.selected = true;
        }
        sel.appendChild(o);
      }
      return el("div", { class: "rl-field" }, [labelNode, sel]);
    }

    function buildVisualSections() {
      const nodes = [];

      // Direct Text Editor
      if (livePatch.canEditText && matchesSearch("text", "copy", "content", "label")) {
        const textInput = el("input", {
          class: "rl-input",
          type: "text",
          value: livePatch.getText() || "",
          onInput: () => {
            livePatch.setText(textInput.value);
            updateMeta();
          },
          onChange: () => history.push(livePatch.snapshot()),
        });
        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head", text: t("directText", "Text Content") }),
            textInput,
          ])
        );
      }

      // Color & Surface
      if (matchesSearch("color", "background", "fill", "opacity", "token")) {
        const opVal = Math.round((parseFloat(livePatch.getComputed("opacity")) || 1) * 100);
        const opReadout = el("span", { class: "rl-mono", text: `${opVal}%` });
        const opRange = el("input", {
          class: "rl-range",
          type: "range",
          min: "0",
          max: "100",
          value: String(opVal),
          onInput: () => {
            opReadout.textContent = `${opRange.value}%`;
            applyProp("opacity", String(Number(opRange.value) / 100), false);
          },
          onChange: () => history.push(livePatch.snapshot()),
        });

        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head", text: t("surfaceColor", "Color & Tokens") }),
            colorField("color", t("prop.color", "Text color")),
            colorField("background-color", t("prop.background-color", "Background")),
            el("div", { class: "rl-field" }, [
              el("div", { class: "rl-field-label" }, [el("span", { text: t("prop.opacity", "Opacity") }), opReadout]),
              el("div", { class: "rl-range-row" }, [opRange]),
            ]),
          ])
        );
      }

      // Border & Radius
      if (matchesSearch("border", "radius", "corner", "stroke")) {
        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head", text: t("borderRadius", "Border & Radius") }),
            el("div", { class: "rl-grid-2" }, [
              numericField("border-radius", t("prop.border-radius", "Border radius")),
              numericField("border-width", t("prop.border-width", "Border width")),
            ]),
            el("div", { class: "rl-grid-2" }, [
              selectField("border-style", t("prop.border-style", "Border style"), ["none", "solid", "dashed", "dotted"]),
              colorField("border-color", t("prop.border-color", "Border color")),
            ]),
          ])
        );
      }

      // Structured Box Shadow
      if (matchesSearch("shadow", "elevation", "glow", "box-shadow")) {
        const sh = parseSimpleShadow(livePatch.getComputed("box-shadow"));
        const commitShadow = () => applyProp("box-shadow", serializeSimpleShadow(sh));
        const toggleBtn = el("button", {
          class: `rl-btn is-sm${sh.enabled ? " is-primary" : ""}`,
          type: "button",
          text: sh.enabled ? t("toggleOn", "On") : t("toggleOff", "Off"),
          onClick: () => {
            sh.enabled = !sh.enabled;
            toggleBtn.textContent = sh.enabled ? t("toggleOn", "On") : t("toggleOff", "Off");
            toggleBtn.classList.toggle("is-primary", sh.enabled);
            commitShadow();
          },
        });
        const mkNum = (key, lbl) => {
          const inp = el("input", {
            class: "rl-input rl-mono",
            type: "number",
            value: String(sh[key]),
            onInput: () => {
              sh.enabled = true;
              sh[key] = Number(inp.value) || 0;
              commitShadow();
            },
          });
          return el("div", { class: "rl-field" }, [el("span", { class: "rl-field-label", text: lbl }), inp]);
        };
        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head" }, [el("span", { text: t("elevationShadow", "Elevation Shadow") }), toggleBtn]),
            el("div", { class: "rl-grid-2" }, [mkNum("x", t("shadowSX", "Offset X")), mkNum("y", t("shadowSY", "Offset Y"))]),
            el("div", { class: "rl-grid-2" }, [mkNum("blur", t("shadowBlur", "Blur")), mkNum("spread", t("shadowSpread", "Spread"))]),
          ])
        );
      }

      return nodes;
    }

    function buildLayoutSections() {
      const nodes = [];

      // Interactive Visual CSS Box-Model Diagram!
      if (matchesSearch("margin", "padding", "box", "spacing", "model")) {
        const SIDES = ["top", "right", "bottom", "left"];
        const rect = activeTarget.getBoundingClientRect();
        const coreEl = el("div", { class: "rl-bm-core", text: `${roundPx(rect.width)}×${roundPx(rect.height)}` });
        const sideInputs = { margin: {}, padding: {} };
        const scrubStep = unit === "rem" ? 0.125 : 1;

        const refreshCoreDims = () => {
          const r = activeTarget.getBoundingClientRect();
          coreEl.textContent = `${roundPx(r.width)}×${roundPx(r.height)}`;
        };

        const applyBoxValue = (prefix, side, nextNum, allSides, commitHistory) => {
          const safeNum = prefix === "padding" ? Math.max(0, nextNum) : nextNum;
          const formatted = formatNumeric(safeNum, unit);
          const displayNum = String(safeNum);
          if (allSides) {
            for (const s of SIDES) {
              const pName = `${prefix}-${s}`;
              livePatch.set(pName, formatted);
              const peer = sideInputs[prefix][s];
              if (peer) {
                peer.value = displayNum;
                peer.classList.toggle("is-changed", isChanged(pName));
              }
            }
            if (commitHistory) history.push(livePatch.snapshot());
            updateMeta();
          } else {
            const pName = `${prefix}-${side}`;
            applyProp(pName, formatted, commitHistory);
            const peer = sideInputs[prefix][side];
            if (peer) {
              peer.value = displayNum;
              peer.classList.toggle("is-changed", isChanged(pName));
            }
          }
          refreshCoreDims();
        };

        const mkBmInput = (prefix, side, linked) => {
          const prop = `${prefix}-${side}`;
          const p = parseNumeric(livePatch.getComputed(prop));
          const val = p ? (unit === "rem" ? pxToRem(p.num, rootPx) : roundPx(p.num)) : 0;
          const inp = el("input", {
            class: `rl-bm-input${isChanged(prop) ? " is-changed" : ""}`,
            type: "text",
            value: String(val),
            title: t("boxScrubHint", "{prop} — drag left/right to scrub, click to type", { prop: t(`prop.${prop}`, prop) }),
            "aria-label": t(`prop.${prop}`, prop),
            onChange: () => {
              const parsed = parseNumeric(normalizeLengthInput(inp.value));
              if (parsed) {
                applyBoxValue(prefix, side, parsed.num, linked(), true);
              } else {
                const normalized = normalizeLengthInput(inp.value);
                if (linked()) {
                  for (const s of SIDES) livePatch.set(`${prefix}-${s}`, normalized);
                  history.push(livePatch.snapshot());
                  updateMeta();
                  renderBody();
                } else {
                  applyProp(prop, normalized);
                  inp.classList.toggle("is-changed", isChanged(prop));
                  refreshCoreDims();
                }
              }
            },
          });

          installInputScrub(inp, {
            getVal: () => {
              const parsed = parseNumeric(inp.value);
              return parsed ? parsed.num : 0;
            },
            setVal: (nextNum) => applyBoxValue(prefix, side, nextNum, linked(), false),
            onCommit: () => {
              history.push(livePatch.snapshot());
              updateMeta();
            },
            step: scrubStep,
            min: prefix === "padding" ? 0 : -Infinity,
          });

          sideInputs[prefix][side] = inp;
          return inp;
        };

        const mLinkBtn = el("button", {
          class: `rl-icon-btn${linkMargin ? " is-active" : ""}`,
          type: "button",
          title: t("linkMarginSides", "Link all margin sides"),
          onClick: () => {
            linkMargin = !linkMargin;
            renderBody();
          },
        }, [svgIcon(linkMargin ? "link" : "unlink", 13)]);

        const pLinkBtn = el("button", {
          class: `rl-icon-btn${linkPadding ? " is-active" : ""}`,
          type: "button",
          title: t("linkPaddingSides", "Link all padding sides"),
          onClick: () => {
            linkPadding = !linkPadding;
            renderBody();
          },
        }, [svgIcon(linkPadding ? "link" : "unlink", 13)]);

        const marginTag = el("span", {
          class: "rl-bm-tag is-scrubbable",
          title: t("scrubMarginHint", "Drag left/right to scrub all margin sides"),
          text: `${t("marginQ", "Margin")} (${unit})`,
        });
        installScrub(
          marginTag,
          () => {
            const p = parseNumeric(sideInputs.margin.top?.value);
            return p ? p.num : 0;
          },
          (nextNum) => applyBoxValue("margin", "top", nextNum, true, false),
          scrubStep,
          () => {
            history.push(livePatch.snapshot());
            updateMeta();
          }
        );

        const paddingTag = el("span", {
          class: "rl-bm-tag is-scrubbable",
          title: t("scrubPaddingHint", "Drag left/right to scrub all padding sides"),
          text: `${t("paddingQ", "Padding")} (${unit})`,
        });
        installScrub(
          paddingTag,
          () => {
            const p = parseNumeric(sideInputs.padding.top?.value);
            return p ? p.num : 0;
          },
          (nextNum) => applyBoxValue("padding", "top", Math.max(0, nextNum), true, false),
          scrubStep,
          () => {
            history.push(livePatch.snapshot());
            updateMeta();
          }
        );

        const diagram = el("div", { class: "rl-boxmodel" }, [
          el("div", { style: { width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" } }, [
            marginTag,
            mLinkBtn,
          ]),
          mkBmInput("margin", "top", () => linkMargin),
          el("div", { class: "rl-bm-mid" }, [
            mkBmInput("margin", "left", () => linkMargin),
            el("div", { class: "rl-bm-pad-frame" }, [
              el("div", { style: { width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" } }, [
                paddingTag,
                pLinkBtn,
              ]),
              mkBmInput("padding", "top", () => linkPadding),
              el("div", { class: "rl-bm-mid" }, [
                mkBmInput("padding", "left", () => linkPadding),
                coreEl,
                mkBmInput("padding", "right", () => linkPadding),
              ]),
              mkBmInput("padding", "bottom", () => linkPadding),
            ]),
            mkBmInput("margin", "right", () => linkMargin),
          ]),
          mkBmInput("margin", "bottom", () => linkMargin),
        ]);

        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head", text: t("visualBoxModel", "Interactive Box Model") }),
            diagram,
          ])
        );
      }

      // Dimensions
      if (matchesSearch("width", "height", "size", "min", "max")) {
        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head", text: t("dimensions", "Dimensions") }),
            el("div", { class: "rl-grid-2" }, [
              numericField("width", t("prop.width", "Width")),
              numericField("height", t("prop.height", "Height")),
              numericField("min-width", t("prop.min-width", "Min width")),
              numericField("max-width", t("prop.max-width", "Max width")),
            ]),
          ])
        );
      }

      // Display, Flex/Grid, Gap, Position
      if (matchesSearch("display", "flex", "grid", "gap", "align", "justify", "position", "z-index", "overflow")) {
        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head", text: t("layoutFlow", "Layout & Flow") }),
            el("div", { class: "rl-grid-2" }, [
              selectField("display", t("prop.display", "Display"), ["block", "flex", "inline-flex", "grid", "inline-block", "none"]),
              numericField("gap", t("prop.gap", "Gap")),
              selectField("flex-direction", t("prop.flex-direction", "Flex direction"), ["row", "column", "row-reverse", "column-reverse"]),
              selectField("align-items", t("prop.align-items", "Align items"), ["stretch", "flex-start", "center", "flex-end", "baseline"]),
              selectField("justify-content", t("prop.justify-content", "Justify content"), ["flex-start", "center", "flex-end", "space-between", "space-around"]),
              selectField("overflow", t("prop.overflow", "Overflow"), ["visible", "hidden", "auto", "clip"]),
              selectField("position", t("prop.position", "Position"), ["static", "relative", "absolute", "fixed", "sticky"]),
              numericField("z-index", t("prop.z-index", "Z-Index"), 1),
            ]),
          ])
        );
      }

      return nodes;
    }

    function buildTypeFxSections() {
      const nodes = [];

      // Typography
      if (matchesSearch("font", "type", "size", "weight", "line", "letter", "align", "case", "typography")) {
        const curAlign = livePatch.getComputed("text-align");
        const alignSeg = el("div", { class: "rl-seg-sm", style: { width: "100%", display: "grid", gridTemplateColumns: "repeat(4, 1fr)" } });
        const alignBtns = [];
        const alignDefs = [
          { val: "left", key: "alignL", fb: "L", titleKey: "alignLeft", titleFb: "Align left" },
          { val: "center", key: "alignC", fb: "C", titleKey: "alignCenter", titleFb: "Align center" },
          { val: "right", key: "alignR", fb: "R", titleKey: "alignRight", titleFb: "Align right" },
          { val: "justify", key: "alignJ", fb: "J", titleKey: "alignJustify", titleFb: "Align justify" },
        ];
        for (const a of alignDefs) {
          const b = el("button", {
            class: `rl-seg-btn${curAlign === a.val ? " is-active" : ""}`,
            type: "button",
            text: t(a.key, a.fb),
            title: t(a.titleKey, a.titleFb),
            onClick: () => {
              applyProp("text-align", a.val);
              alignBtns.forEach((x) => x.classList.toggle("is-active", x === b));
            },
          });
          alignBtns.push(b);
          alignSeg.appendChild(b);
        }

        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head", text: t("typography", "Typography") }),
            selectField("font-family", t("prop.font-family", "Font"), FONT_OPTIONS),
            el("div", { class: "rl-grid-2" }, [
              numericField("font-size", t("prop.font-size", "Font size")),
              selectField("font-weight", t("prop.font-weight", "Weight"), ["300", "400", "500", "600", "700", "800"]),
              numericField("line-height", t("prop.line-height", "Line height")),
              numericField("letter-spacing", t("prop.letter-spacing", "Letter spacing")),
            ]),
            el("div", { class: "rl-grid-2" }, [
              el("div", { class: "rl-field" }, [el("span", { class: "rl-field-label", text: t("prop.text-align", "Alignment") }), alignSeg]),
              selectField("text-transform", t("prop.text-transform", "Case"), ["none", "uppercase", "lowercase", "capitalize"]),
            ]),
          ])
        );
      }

      // Structured Transform FX
      if (matchesSearch("transform", "rotate", "scale", "translate", "move", "fx")) {
        const tr = parseSimpleTransform(livePatch.getComputed("transform"));
        const commitTr = () => applyProp("transform", serializeSimpleTransform(tr));
        const mkTr = (key, lbl, step = 1) => {
          const inp = el("input", {
            class: "rl-input rl-mono",
            type: "number",
            step: String(step),
            value: String(tr[key]),
            onInput: () => {
              tr[key] = Number(inp.value) || 0;
              commitTr();
            },
          });
          return el("div", { class: "rl-field" }, [el("span", { class: "rl-field-label", text: lbl }), inp]);
        };

        nodes.push(
          el("div", { class: "rl-section" }, [
            el("div", { class: "rl-section-head" }, [
              el("span", { text: t("transformFx", "Transform FX") }),
              el("button", {
                class: "rl-btn is-ghost is-sm",
                type: "button",
                text: t("reset", "Reset"),
                onClick: () => {
                  tr.tx = 0;
                  tr.ty = 0;
                  tr.rotate = 0;
                  tr.scale = 1;
                  commitTr();
                  renderBody();
                },
              }),
            ]),
            el("div", { class: "rl-grid-2" }, [
              mkTr("tx", `${t("tfTX", "Move X")} (px)`, 1),
              mkTr("ty", `${t("tfTY", "Move Y")} (px)`, 1),
              mkTr("rotate", `${t("tfRot", "Rotate")} (deg)`, 1),
              mkTr("scale", t("tfScale", "Scale"), 0.05),
            ]),
          ])
        );
      }

      return nodes;
    }

    function renderBody() {
      clear(body);
      let sections = [];
      if (searchQuery) {
        sections = [...buildVisualSections(), ...buildLayoutSections(), ...buildTypeFxSections()];
      } else if (activeTab === "visual") {
        sections = buildVisualSections();
      } else if (activeTab === "layout") {
        sections = buildLayoutSections();
      } else {
        sections = buildTypeFxSections();
      }

      if (!sections.length) {
        body.appendChild(
          el("div", { class: "rl-empty-state" }, [
            el("div", { text: t("noPropMatches", "No matching CSS properties") }),
          ])
        );
        return;
      }
      for (const s of sections) body.appendChild(s);
    }

    renderBody();
    updateMeta();

    const panelH = Math.min(560, Math.max(400, window.innerHeight - 124));
    const pos = placePopover(
      target.getBoundingClientRect(),
      { width: 392, height: panelH },
      { width: window.innerWidth, height: Math.max(420, window.innerHeight - 108) }
    );
    card.style.left = `${Math.round(pos.left)}px`;
    card.style.top = `${Math.round(Math.max(12, Math.min(pos.top, window.innerHeight - 112 - panelH)))}px`;

    cleanupDrag = makeDraggable(card, head);
  }

  return {
    open,
    close,
    isOpen: () => Boolean(card),
  };
}

  exports.createStyleInspector = createStyleInspector;
  };

  __mods["ui/audit-drawer.js"] = function(__req, exports) {
const { el, clear, svgIcon } = __req("ui/dom-builder.js");
const { isOverlayNode, quickLabel, cssPath } = __req("core/dom.js");
const { auditElement, groupAuditFindings } = __req("core/color-a11y.js");
const { createFrameScheduler } = __req("core/raf.js");

const CHECK_TITLE_KEYS = {
  contrast: ["auditCheckContrast", "Low text contrast"],
  alt: ["auditCheckAlt", "Missing image alt"],
  name: ["auditCheckName", "Missing accessible name"],
  targetSize: ["auditCheckTargetSize", "Undersized touch target"],
  overflow: ["auditCheckOverflow", "Horizontal overflow"],
};

function createAuditDrawer(root, { store, t, actions }) {
  let drawerEl = null;
  let cancelToken = 0;
  let scanScheduler = null;
  let rescanRaf = 0;

  function stopScan() {
    cancelToken += 1;
    if (scanScheduler) {
      scanScheduler.cancel();
      scanScheduler = null;
    }
    if (rescanRaf) {
      cancelAnimationFrame(rescanRaf);
      rescanRaf = 0;
    }
    if (store.getState().auditScanning) {
      store.setState({ auditScanning: false });
    }
  }

  function close() {
    stopScan();
    if (drawerEl) {
      drawerEl.remove();
      drawerEl = null;
    }
  }

  function runScan() {
    if (scanScheduler) {
      scanScheduler.cancel();
      scanScheduler = null;
    }
    if (rescanRaf) {
      cancelAnimationFrame(rescanRaf);
      rescanRaf = 0;
    }
    const token = ++cancelToken;
    const allNodes = Array.from(document.body.querySelectorAll("*")).filter((node) => !isOverlayNode(node));
    const total = Math.max(1, allNodes.length);
    const collected = [];
    let cursor = 0;
    let lastProgress = 0;
    let lastProgressTs = null;

    store.setState({ auditScanning: true, auditProgress: 0, auditFindings: [] });

    const scheduler = createFrameScheduler(step, 60);
    scanScheduler = scheduler;

    function step(ts) {
      if (token !== cancelToken) return;
      const end = Math.min(allNodes.length, cursor + 45);
      for (; cursor < end; cursor++) {
        const node = allNodes[cursor];
        const rect = node.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        const rows = auditElement(node);
        for (const r of rows) {
          if (r.status === "pass") continue;
          const titleMeta = CHECK_TITLE_KEYS[r.check];
          collected.push({
            ...r,
            element: node,
            label: quickLabel(node),
            selector: cssPath(node),
            title: titleMeta ? t(titleMeta[0], titleMeta[1]) : r.check,
            detail: r.fix
              ? (r.check === "targetSize"
                  ? t("auditFixTargetSummary", "Resize target {before} → ≥{after}", { before: r.fix.before, after: r.fix.after })
                  : r.check === "overflow"
                  ? t("auditFixOverflowSummary", "Constrain {excess} overflow ({after})", { excess: r.value || r.fix.before, after: r.fix.after })
                  : (r.fix.summary || t("auditFixPropSummary", "Fix {prop}: {before} → {after}", { prop: r.fix.prop, before: r.fix.before, after: r.fix.after })))
              : t("auditMeasured", "Measured {val}", { val: r.value }),
          });
        }
      }
      const progress = Math.min(100, Math.round((cursor / total) * 100));
      if (cursor < allNodes.length) {
        if (progress !== lastProgress && (lastProgressTs === null || ts - lastProgressTs >= 50 || ts < lastProgressTs)) {
          lastProgress = progress;
          lastProgressTs = ts;
          store.setState({ auditProgress: progress });
        }
        scheduler.schedule();
      } else {
        store.setState({
          auditScanning: false,
          auditProgress: 100,
          auditFindings: collected,
        });
        if (scanScheduler === scheduler) scanScheduler = null;
      }
    }

    scheduler.schedule();
  }

  function render() {
    const state = store.getState();
    if (state.mode !== "audit" || state.minimized) {
      close();
      return;
    }

    if (!drawerEl) {
      drawerEl = el("aside", { class: "rl-drawer", role: "region", "aria-label": t("auditTitle", "A11y & Overflow Audit") });
      root.appendChild(drawerEl);
    }

    clear(drawerEl);

    const findings = state.auditFindings || [];
    const groupedArr = groupAuditFindings(findings);
    const byCheck = Object.fromEntries(groupedArr.map((g) => [g.check, g.items]));
    const filter = state.auditFilter || "all";
    const visible = filter === "all" ? findings : byCheck[filter] || [];

    const head = el("div", { class: "rl-drawer-head" }, [
      el("div", { class: "rl-drawer-title" }, [
        svgIcon("audit", 16),
        el("span", { text: t("auditTitle", "A11y & Overflow Audit") }),
      ]),
      el("div", { class: "rl-pop-actions" }, [
        state.auditScanning
          ? el("button", {
              class: "rl-btn is-sm",
              type: "button",
              text: t("cancel", "Cancel"),
              onClick: stopScan,
            })
          : el("button", {
              class: "rl-btn is-sm",
              type: "button",
              text: t("rescan", "Rescan"),
              onClick: runScan,
            }),
        el("button", {
          class: "rl-icon-btn",
          type: "button",
          title: t("close", "Close"),
          onClick: () => actions.exitMode(),
        }, [svgIcon("close", 15)]),
      ]),
    ]);

    const progressBar = state.auditScanning
      ? el("div", { class: "rl-progress-bar" }, [
          el("div", { class: "rl-progress-fill", style: { width: `${state.auditProgress}%` } }),
        ])
      : null;

    const tabs = el("div", { class: "rl-drawer-tabs", role: "tablist" }, [
      catTab("all", t("all", "All"), findings.length, filter),
      catTab("contrast", t("a11yAuditGroupContrast", "Contrast"), (byCheck.contrast || []).length, filter),
      catTab("alt", t("auditTabAlt", "Alt"), (byCheck.alt || []).length, filter),
      catTab("targetSize", t("auditTabTarget", "Target"), (byCheck.targetSize || []).length, filter),
      catTab("overflow", t("auditTabOverflow", "Overflow"), (byCheck.overflow || []).length, filter),
    ]);

    const body = el("div", { class: "rl-drawer-body" });

    if (state.auditScanning) {
      body.appendChild(
        el("div", { class: "rl-empty-state" }, [
          el("div", { class: "rl-mono", text: t("auditScanningProgress", "Scanning DOM… {p}%", { p: state.auditProgress }) }),
        ])
      );
    } else if (!visible.length) {
      body.appendChild(
        el("div", { class: "rl-empty-state" }, [
          svgIcon("check", 22),
          el("div", { style: { fontWeight: "600", color: "var(--rl-text)" }, text: t("auditClean", "No issues in this category") }),
          el("div", { style: { fontSize: "12px" }, text: t("auditCleanHint", "All scanned elements passed this check.") }),
        ])
      );
    } else {
      for (const item of visible) {
        const severityColor = item.status === "fail" ? "var(--rl-ink)" : "var(--rl-amber)";
        const swatchPair = item.check === "contrast" && item.fix
          ? el("span", { class: "rl-swatch-pair", "aria-hidden": "true" }, [
              el("span", { class: "rl-swatch-dot", style: { background: item.fix.before } }),
              el("span", { class: "rl-swatch-arrow", text: "→" }),
              el("span", { class: "rl-swatch-dot", style: { background: item.fix.after } }),
            ])
          : null;
        body.appendChild(
          el("div", {
            class: "rl-list-item",
            onMouseenter: () => item.element && actions.highlightElement(item.element),
            onMouseleave: () => actions.clearHighlight(),
          }, [
            el("div", { class: "rl-list-top" }, [
              el("span", { style: { fontWeight: "600", color: severityColor, fontSize: "12px" }, text: item.title }),
              el("span", { class: "rl-mono", style: { fontSize: "11px", color: "var(--rl-text-dim)", flexShrink: "0" }, text: item.value || "" }),
            ]),
            el("div", {
              class: "rl-mono rl-list-selector",
              title: item.selector || item.label || "",
              text: item.label || item.selector || "",
            }),
            el("div", { class: "rl-list-text rl-audit-detail" }, [
              swatchPair,
              el("span", { text: item.detail || "" }),
            ]),
            el("div", { class: "rl-list-foot" }, [
              el("button", {
                class: "rl-btn is-sm",
                type: "button",
                text: t("jump", "Jump"),
                onClick: () => {
                  if (item.element) {
                    item.element.scrollIntoView({ behavior: "smooth", block: "center" });
                    actions.pulseElement(item.element);
                  }
                },
              }),
              item.fix
                ? el("button", {
                    class: "rl-btn is-primary is-sm",
                    type: "button",
                    text: t("fixAndPin", "Fix & Pin"),
                    onClick: () => {
                      actions.commitAuditFix(item.element, item);
                      if (rescanRaf) cancelAnimationFrame(rescanRaf);
                      rescanRaf = requestAnimationFrame(() => {
                        rescanRaf = 0;
                        if (!drawerEl) return;
                        runScan();
                      });
                    },
                  })
                : null,
            ]),
          ])
        );
      }
    }

    drawerEl.appendChild(head);
    if (progressBar) drawerEl.appendChild(progressBar);
    drawerEl.appendChild(tabs);
    drawerEl.appendChild(body);
  }

  function catTab(id, label, count, current) {
    return el("button", {
      class: `rl-filter-tab${current === id ? " is-active" : ""}`,
      type: "button",
      role: "tab",
      "aria-selected": current === id ? "true" : "false",
      onClick: () => store.setState({ auditFilter: id }),
    }, [
      el("span", { text: label }),
      el("span", { class: "rl-tab-count", text: String(count) }),
    ]);
  }

  const unsub = store.subscribe((st, changed) => {
    if (changed.includes("mode") && st.mode === "audit") {
      render();
      runScan();
      return;
    }
    if (changed.some((k) => ["mode", "minimized", "settings", "auditScanning", "auditProgress", "auditFindings", "auditFilter"].includes(k))) {
      render();
    }
  });

  return {
    runScan,
    render,
    close,
    destroy() {
      unsub();
      close();
    },
  };
}

  exports.createAuditDrawer = createAuditDrawer;
  };

  __mods["ui/draw-studio.js"] = function(__req, exports) {
const { el, clear, svgIcon } = __req("ui/dom-builder.js");
const { createFrameScheduler } = __req("core/raf.js");
const { snapAngle } = __req("core/geometry.js");
const { createMagneticDockController } = __req("ui/magnetic-dock.js");
const { SHAPE_DEFS, DRAW_COLORS, DRAW_WIDTHS, hitTestHandle, hitTestDraw, resizeHandleCursor, moveDrawItem, applyResize, renderDrawItem, renderTypingDraft, createDrawDocument, shouldShowDrawCanvas, clientToPagePoint } = __req("core/draw-engine.js");

const SHAPE_IDS = new Set(SHAPE_DEFS.map((s) => s.id));

function createDrawStudio(root, { store, t, actions, onSend, onClose }) {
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

  exports.createDrawStudio = createDrawStudio;
  };

  __mods["index.js"] = function(__req, exports) {
const { OVERLAY_HOST_ID, isOverlayNode, locate, cssPath, quickLabel, captureViewport } = __req("core/dom.js");
const { hotkeyMatches, isEditableEventTarget } = __req("core/hotkeys.js");
const { createTranslator, resolveUiLanguage } = __req("core/i18n.js");
const { captureElementCrop, captureViewportWithSketch, pickPointAt, releasePinShots } = __req("core/capture.js");
const { applyAuditFixLive } = __req("core/color-a11y.js");
const { createStore, isOverlaySuspended, hasPreloadedSettings, normalizeSettingsPatch, settingsEqual } = __req("core/store.js");
const { createFrameScheduler } = __req("core/raf.js");
const { createToastManager, createTour } = __req("ui/tour-toasts.js");
const { createReticle } = __req("ui/reticle.js");
const { createDock } = __req("ui/dock.js");
const { createPinsLayer } = __req("ui/pins.js");
const { createPinLedger } = __req("ui/pin-ledger.js");
const { createComposer } = __req("ui/composer.js");
const { createPinInspector } = __req("ui/pin-inspector.js");
const { createStyleInspector } = __req("ui/style-inspector.js");
const { createAuditDrawer } = __req("ui/audit-drawer.js");
const { createDrawStudio } = __req("ui/draw-studio.js");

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

function bootRedlineOverlay({ cssText = "", locales = {} } = {}) {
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

  exports.bootRedlineOverlay = bootRedlineOverlay;
  };

  const REDLINE_CSS = "@import url(\"https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=JetBrains+Mono:wght@400;500;600&display=swap\");\n\n:host {\n  all: initial;\n  position: fixed;\n  inset: 0;\n  z-index: 2147483640;\n  pointer-events: none;\n  font-family: \"DM Sans\", system-ui, -apple-system, sans-serif;\n  -webkit-font-smoothing: antialiased;\n  text-rendering: optimizeLegibility;\n}\n\n#rl-root {\n  --rl-font-display: \"Bricolage Grotesque\", \"DM Sans\", system-ui, sans-serif;\n  --rl-font-sans: \"DM Sans\", system-ui, -apple-system, sans-serif;\n  --rl-font-mono: \"JetBrains Mono\", ui-monospace, SFMono-Regular, Menlo, monospace;\n\n  /* Obsidian Studio (Default) */\n  --rl-bg: rgba(16, 18, 23, 0.94);\n  --rl-bg-solid: #13151b;\n  --rl-surface: #1b1e26;\n  --rl-surface-hover: #242834;\n  --rl-recessed: #0e1015;\n  --rl-border: rgba(255, 255, 255, 0.1);\n  --rl-border-strong: rgba(255, 255, 255, 0.18);\n  --rl-specular: inset 0 1px 0 rgba(255, 255, 255, 0.08);\n  --rl-text: #f3f2ee;\n  --rl-text-dim: #9ba1ae;\n  --rl-text-muted: #6d7382;\n\n  --rl-ink: #e11d2e;\n  --rl-ink-hover: #f02e3f;\n  --rl-ink-soft: rgba(225, 29, 46, 0.16);\n  --rl-ink-fg: #ffffff;\n\n  --rl-amber: #f59e0b;\n  --rl-amber-soft: rgba(245, 158, 11, 0.18);\n  --rl-emerald: #22c55e;\n  --rl-emerald-soft: rgba(34, 197, 94, 0.16);\n  --rl-sky: #38bdf8;\n  --rl-sky-soft: rgba(56, 189, 248, 0.16);\n  --rl-danger: #f43f5e;\n\n  --rl-shadow-island: 0 20px 50px -12px rgba(0, 0, 0, 0.68), 0 4px 16px -4px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.06);\n  --rl-shadow-card: 0 24px 60px -14px rgba(0, 0, 0, 0.72), 0 6px 20px -6px rgba(0, 0, 0, 0.48);\n  --rl-radius-island: 16px;\n  --rl-radius-card: 14px;\n  --rl-radius-ctrl: 9px;\n\n  --rl-ease: cubic-bezier(0.22, 1, 0.36, 1);\n  --rl-spring: cubic-bezier(0.34, 1.4, 0.64, 1);\n\n  position: fixed;\n  inset: 0;\n  pointer-events: none;\n  color: var(--rl-text);\n  font-family: var(--rl-font-sans);\n  font-size: 13px;\n  line-height: 1.45;\n}\n\n#rl-root[data-theme=\"light\"] {\n  --rl-bg: rgba(250, 249, 246, 0.96);\n  --rl-bg-solid: #faf9f6;\n  --rl-surface: #ffffff;\n  --rl-surface-hover: #f1efe9;\n  --rl-recessed: #edeae2;\n  --rl-border: rgba(21, 23, 28, 0.11);\n  --rl-border-strong: rgba(21, 23, 28, 0.22);\n  --rl-specular: inset 0 1px 0 rgba(255, 255, 255, 0.85);\n  --rl-text: #15171c;\n  --rl-text-dim: #545a68;\n  --rl-text-muted: #767d8c;\n\n  --rl-ink: #c81424;\n  --rl-ink-hover: #a60e1c;\n  --rl-ink-soft: rgba(200, 20, 36, 0.12);\n  --rl-ink-fg: #ffffff;\n\n  --rl-amber: #d97706;\n  --rl-amber-soft: rgba(217, 119, 6, 0.15);\n  --rl-emerald: #15803d;\n  --rl-emerald-soft: rgba(21, 128, 61, 0.13);\n  --rl-sky: #0284c7;\n  --rl-sky-soft: rgba(2, 132, 199, 0.14);\n  --rl-danger: #be123c;\n\n  --rl-shadow-island: 0 18px 44px -10px rgba(17, 20, 28, 0.18), 0 4px 14px -4px rgba(17, 20, 28, 0.1), 0 0 0 1px rgba(21, 23, 28, 0.08);\n  --rl-shadow-card: 0 24px 56px -12px rgba(17, 20, 28, 0.22), 0 6px 18px -6px rgba(17, 20, 28, 0.12);\n}\n\n#rl-root[data-theme=\"hc\"] {\n  --rl-bg: #000000;\n  --rl-bg-solid: #000000;\n  --rl-surface: #0c0d10;\n  --rl-surface-hover: #1c1e26;\n  --rl-recessed: #000000;\n  --rl-border: #ffffff;\n  --rl-border-strong: #ffffff;\n  --rl-specular: none;\n  --rl-text: #ffffff;\n  --rl-text-dim: #e5e7eb;\n  --rl-text-muted: #d1d5db;\n\n  --rl-ink: #ff3b4a;\n  --rl-ink-hover: #ff616e;\n  --rl-ink-soft: rgba(255, 59, 74, 0.28);\n  --rl-ink-fg: #000000;\n\n  --rl-amber: #ffd166;\n  --rl-amber-soft: rgba(255, 209, 102, 0.25);\n  --rl-emerald: #4ade80;\n  --rl-emerald-soft: rgba(74, 222, 128, 0.25);\n  --rl-sky: #7dd3fc;\n  --rl-sky-soft: rgba(125, 211, 252, 0.25);\n  --rl-danger: #ff6b81;\n\n  --rl-shadow-island: 0 0 0 2px #ffffff, 0 18px 40px rgba(0, 0, 0, 0.9);\n  --rl-shadow-card: 0 0 0 2px #ffffff, 0 20px 44px rgba(0, 0, 0, 0.92);\n}\n\n:where(#rl-root *, #rl-root *::before, #rl-root *::after) {\n  box-sizing: border-box;\n}\n\n#rl-root svg {\n  width: 16px;\n  height: 16px;\n  flex-shrink: 0;\n  display: block;\n}\n\n:where(#rl-root button, #rl-root input, #rl-root textarea, #rl-root select) {\n  font-family: inherit;\n  color: inherit;\n}\n\n:where(#rl-root button) {\n  cursor: pointer;\n  border: 0;\n  background: transparent;\n  padding: 0;\n}\n\n#rl-root :focus-visible {\n  outline: 2px solid var(--rl-ink);\n  outline-offset: 2px;\n}\n\n.rl-mono {\n  font-family: var(--rl-font-mono);\n  font-variant-numeric: tabular-nums;\n}\n\n.rl-sr-only {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  overflow: hidden;\n  clip: rect(0, 0, 0, 0);\n  white-space: nowrap;\n}\n\n/* ============================================================\n   KEYFRAME ANIMATIONS\n   ============================================================ */\n@keyframes rl-enter-up {\n  from { opacity: 0; transform: translateY(10px) scale(0.97); }\n  to { opacity: 1; transform: translateY(0) scale(1); }\n}\n\n@keyframes rl-enter-right {\n  from { opacity: 0; transform: translateX(20px); }\n  to { opacity: 1; transform: translateX(0); }\n}\n\n@keyframes rl-pin-pop {\n  0% { opacity: 0; transform: translate(-50%, -100%) scale(0.45); }\n  70% { opacity: 1; transform: translate(-50%, -100%) scale(1.08); }\n  100% { opacity: 1; transform: translate(-50%, -100%) scale(1); }\n}\n\n@keyframes rl-radar {\n  0% { opacity: 0.9; transform: scale(0.92); }\n  100% { opacity: 0; transform: scale(1.38); }\n}\n\n@keyframes rl-ribbon-in {\n  from { opacity: 0; transform: translateY(5px); }\n  to { opacity: 1; transform: translateY(0); }\n}\n\n/* ============================================================\n   MAGNETIC DROPZONES & FULL-SIZE LANDING GHOST PREVIEW\n   ============================================================ */\n.rl-dropzones {\n  position: fixed;\n  inset: 0;\n  pointer-events: none;\n  z-index: 64;\n  opacity: 0;\n  transition: opacity 180ms var(--rl-ease);\n}\n\n.rl-dropzones.is-dragging {\n  opacity: 1;\n}\n\n.rl-drop-scrim {\n  position: fixed;\n  inset: 0;\n  background: radial-gradient(ellipse 85% 70% at 50% 50%, transparent 45%, rgba(9, 11, 15, 0.22) 100%);\n  opacity: 0;\n  transition: opacity 220ms var(--rl-ease);\n}\n\n#rl-root[data-theme=\"light\"] .rl-drop-scrim {\n  background: radial-gradient(ellipse 85% 70% at 50% 50%, transparent 45%, rgba(21, 23, 28, 0.1) 100%);\n}\n\n.rl-dropzones.is-dragging .rl-drop-scrim {\n  opacity: 1;\n}\n\n.rl-dock-tether {\n  position: fixed;\n  inset: 0;\n  width: 100vw;\n  height: 100vh;\n  overflow: visible;\n  opacity: 0;\n  transition: opacity 140ms var(--rl-ease);\n}\n\n.rl-dock-tether-line {\n  stroke: var(--rl-ink);\n  stroke-width: 1.5;\n  stroke-dasharray: 4 5;\n  stroke-linecap: round;\n  opacity: 0.72;\n}\n\n.rl-dock-tether-dot {\n  fill: var(--rl-ink);\n  opacity: 0.9;\n}\n\n/* 6 quiet edge anchor rails — communicate all valid dock positions without clutter */\n.rl-dropzone {\n  position: fixed;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 96px;\n  height: 14px;\n  opacity: 0;\n  transition: opacity 200ms var(--rl-ease), transform 200ms var(--rl-ease);\n}\n\n.rl-dropzone-rail {\n  width: 60px;\n  height: 5px;\n  border-radius: 999px;\n  background: rgba(16, 18, 23, 0.34);\n  border: 1px solid rgba(255, 255, 255, 0.38);\n  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22);\n  transition: width 200ms var(--rl-ease), background 180ms var(--rl-ease), opacity 180ms var(--rl-ease), transform 200ms var(--rl-ease);\n}\n\n.rl-dropzones.is-dragging .rl-dropzone {\n  opacity: 0.85;\n}\n\n.rl-dropzone.is-hot {\n  opacity: 0 !important;\n}\n\n.rl-dropzone[data-dock=\"bottom-center\"] { bottom: 26px; left: 50%; transform: translateX(-50%); }\n.rl-dropzone[data-dock=\"bottom-left\"]   { bottom: 26px; left: 32px; justify-content: flex-start; }\n.rl-dropzone[data-dock=\"bottom-right\"]  { bottom: 26px; right: 32px; justify-content: flex-end; }\n.rl-dropzone[data-dock=\"top-center\"]    { top: 26px; left: 50%; transform: translateX(-50%); }\n.rl-dropzone[data-dock=\"top-left\"]      { top: 26px; left: 32px; justify-content: flex-start; }\n.rl-dropzone[data-dock=\"top-right\"]     { top: 26px; right: 32px; justify-content: flex-end; }\n\n/* Single morphing full-size landing silhouette (frosted glass preview) */\n.rl-dock-ghost {\n  --rl-magnet: 0;\n  position: fixed;\n  top: 0;\n  left: 0;\n  border-radius: var(--rl-radius-island);\n  border: 1.5px dashed color-mix(in srgb, var(--rl-ink) 84%, transparent);\n  background: linear-gradient(\n    180deg,\n    rgba(225, 29, 46, 0.14) 0%,\n    rgba(19, 21, 27, 0.34) 100%\n  );\n  backdrop-filter: blur(10px) saturate(140%);\n  box-shadow:\n    0 0 0 1px color-mix(in srgb, var(--rl-ink) calc(18% + var(--rl-magnet) * 28%), transparent),\n    0 14px 36px -10px color-mix(in srgb, var(--rl-ink) calc(22% + var(--rl-magnet) * 30%), transparent),\n    inset 0 1px 0 rgba(255, 255, 255, 0.18);\n  opacity: 0;\n  will-change: transform, opacity;\n  transition:\n    transform 240ms cubic-bezier(0.22, 1, 0.36, 1),\n    opacity 180ms var(--rl-ease),\n    box-shadow 180ms var(--rl-ease),\n    border-color 180ms var(--rl-ease);\n}\n\n#rl-root[data-theme=\"light\"] .rl-dock-ghost {\n  background: linear-gradient(\n    180deg,\n    rgba(200, 20, 36, 0.1) 0%,\n    rgba(255, 255, 255, 0.56) 100%\n  );\n}\n\n#rl-root[data-theme=\"hc\"] .rl-dock-ghost {\n  background: rgba(0, 0, 0, 0.78);\n  border: 2px dashed var(--rl-ink);\n}\n\n.rl-dropzones.is-dragging .rl-dock-ghost {\n  opacity: 1;\n}\n\n.rl-dock-ghost.is-instant {\n  transition: none !important;\n}\n\n.rl-dock-ghost.is-slot-pulse {\n  animation: rl-ghost-pulse 240ms var(--rl-ease);\n}\n\n@keyframes rl-ghost-pulse {\n  0% { filter: brightness(1.18); }\n  100% { filter: brightness(1); }\n}\n\n.rl-ghost-corner {\n  position: absolute;\n  width: 9px;\n  height: 9px;\n  border-color: var(--rl-ink);\n  border-style: solid;\n  border-width: 0;\n  pointer-events: none;\n  opacity: 0.92;\n}\n\n.rl-ghost-corner.is-tl { top: -2px; left: -2px; border-top-width: 2px; border-left-width: 2px; border-top-left-radius: 6px; }\n.rl-ghost-corner.is-tr { top: -2px; right: -2px; border-top-width: 2px; border-right-width: 2px; border-top-right-radius: 6px; }\n.rl-ghost-corner.is-bl { bottom: -2px; left: -2px; border-bottom-width: 2px; border-left-width: 2px; border-bottom-left-radius: 6px; }\n.rl-ghost-corner.is-br { bottom: -2px; right: -2px; border-bottom-width: 2px; border-right-width: 2px; border-bottom-right-radius: 6px; }\n\n.rl-dock-ghost-wire {\n  width: 100%;\n  height: 100%;\n  padding: 0 12px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n\n.rl-ghost-block {\n  height: 22px;\n  border-radius: 7px;\n  background: color-mix(in srgb, var(--rl-ink) 14%, transparent);\n  border: 1px solid color-mix(in srgb, var(--rl-ink) 18%, transparent);\n  flex-shrink: 0;\n}\n\n.rl-ghost-block.is-brand {\n  width: 24px;\n  border-radius: 7px;\n}\n\n.rl-ghost-block.is-track {\n  flex: 1;\n  max-width: 140px;\n  opacity: 0.65;\n}\n\n.rl-ghost-block.is-utils {\n  flex: 1;\n  max-width: 120px;\n  opacity: 0.55;\n}\n\n.rl-dock-ghost-label {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 600;\n  letter-spacing: 0.04em;\n  color: var(--rl-text);\n  background: var(--rl-bg-solid);\n  border: 1px solid color-mix(in srgb, var(--rl-ink) 45%, var(--rl-border));\n  border-radius: 7px;\n  padding: 3px 9px;\n  white-space: nowrap;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.24);\n}\n\n#rl-root[data-theme=\"light\"] .rl-dock-ghost-label {\n  box-shadow: 0 4px 12px rgba(21, 23, 28, 0.12);\n}\n\n/* ============================================================\n   TWO-TIER STUDIO DRAFTING ISLAND (DOCK + ATTACHED RIBBON)\n   ============================================================ */\n.rl-dock-wrap {\n  position: fixed;\n  z-index: 60;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  pointer-events: none;\n}\n\n.rl-dock-inner {\n  display: flex;\n  flex-direction: inherit;\n  align-items: inherit;\n  gap: 7px;\n  pointer-events: none;\n  will-change: transform;\n}\n\n.rl-dock-wrap[data-dock=\"bottom-center\"] { bottom: 16px; left: 50%; transform: translateX(-50%); }\n.rl-dock-wrap[data-dock=\"bottom-left\"]   { bottom: 16px; left: 16px; align-items: flex-start; }\n.rl-dock-wrap[data-dock=\"bottom-right\"]  { bottom: 16px; right: 16px; align-items: flex-end; }\n.rl-dock-wrap[data-dock=\"top-center\"]    { top: 16px; left: 50%; transform: translateX(-50%); flex-direction: column-reverse; }\n.rl-dock-wrap[data-dock=\"top-left\"]      { top: 16px; left: 16px; align-items: flex-start; flex-direction: column-reverse; }\n.rl-dock-wrap[data-dock=\"top-right\"]     { top: 16px; right: 16px; align-items: flex-end; flex-direction: column-reverse; }\n\n.rl-ribbon-slot {\n  display: flex;\n  justify-content: inherit;\n  transition: opacity 150ms var(--rl-ease), transform 180ms var(--rl-ease);\n}\n\n.rl-dock-wrap.is-dragging-dock .rl-ribbon-slot {\n  opacity: 0;\n  transform: scale(0.96);\n  pointer-events: none;\n}\n\n.rl-ribbon {\n  pointer-events: auto;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 5px 10px 5px 12px;\n  border-radius: 10px;\n  background: var(--rl-bg);\n  backdrop-filter: blur(18px) saturate(150%);\n  border: 1px solid var(--rl-border);\n  box-shadow: var(--rl-shadow-island), var(--rl-specular);\n  font-size: 12px;\n  color: var(--rl-text-dim);\n  animation: rl-ribbon-in 180ms var(--rl-ease);\n  max-width: min(92vw, 560px);\n}\n\n.rl-ribbon-tag {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  color: var(--rl-ink);\n  white-space: nowrap;\n}\n\n.rl-ribbon-sep {\n  color: var(--rl-text-muted);\n}\n\n.rl-ribbon-hint {\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.rl-ribbon-action {\n  margin-left: 4px;\n  padding: 3px 8px;\n  border-radius: 6px;\n  background: var(--rl-surface);\n  border: 1px solid var(--rl-border);\n  color: var(--rl-text);\n  font-size: 11px;\n  font-weight: 600;\n  white-space: nowrap;\n  transition: background 140ms var(--rl-ease), border-color 140ms var(--rl-ease);\n}\n\n.rl-ribbon-action:hover {\n  background: var(--rl-surface-hover);\n  border-color: var(--rl-border-strong);\n}\n\n.rl-ribbon-action.is-primary {\n  background: var(--rl-ink);\n  border-color: transparent;\n  color: var(--rl-ink-fg);\n}\n\n.rl-dock {\n  pointer-events: auto;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 6px 8px;\n  border-radius: var(--rl-radius-island);\n  background: var(--rl-bg);\n  backdrop-filter: blur(22px) saturate(165%);\n  border: 1px solid var(--rl-border);\n  box-shadow: var(--rl-shadow-island), var(--rl-specular);\n  user-select: none;\n  animation: rl-enter-up 240ms var(--rl-ease);\n  transition: box-shadow 200ms var(--rl-ease), border-color 200ms var(--rl-ease), opacity 180ms var(--rl-ease);\n}\n\n.rl-dock-wrap.is-dragging-dock {\n  z-index: 75;\n}\n\n.rl-dock-wrap.is-dragging-dock .rl-dock {\n  cursor: grabbing;\n  border-color: color-mix(in srgb, var(--rl-ink) 55%, var(--rl-border-strong));\n  box-shadow:\n    0 28px 64px -12px rgba(0, 0, 0, 0.76),\n    0 10px 24px -6px rgba(0, 0, 0, 0.5),\n    0 0 0 1px color-mix(in srgb, var(--rl-ink) 38%, transparent),\n    var(--rl-specular);\n}\n\n#rl-root[data-theme=\"light\"] .rl-dock-wrap.is-dragging-dock .rl-dock {\n  box-shadow:\n    0 26px 56px -12px rgba(17, 20, 28, 0.28),\n    0 8px 20px -6px rgba(17, 20, 28, 0.16),\n    0 0 0 1px color-mix(in srgb, var(--rl-ink) 38%, transparent),\n    var(--rl-specular);\n}\n\n.rl-dock-wrap.is-dragging-dock .rl-grip {\n  cursor: grabbing;\n  color: var(--rl-ink);\n  background: var(--rl-ink-soft);\n}\n\n.rl-dock.is-landed {\n  animation: rl-dock-land 300ms var(--rl-ease);\n}\n\n@keyframes rl-dock-land {\n  0% {\n    box-shadow:\n      0 0 0 3px color-mix(in srgb, var(--rl-ink) 45%, transparent),\n      var(--rl-shadow-island),\n      var(--rl-specular);\n    border-color: var(--rl-ink);\n  }\n  100% {\n    box-shadow: var(--rl-shadow-island), var(--rl-specular);\n    border-color: var(--rl-border);\n  }\n}\n\n.rl-grip {\n  width: 22px;\n  height: 34px;\n  display: grid;\n  place-items: center;\n  color: var(--rl-text-muted);\n  cursor: grab;\n  border-radius: 7px;\n  transition: color 140ms var(--rl-ease), background 140ms var(--rl-ease), transform 140ms var(--rl-ease);\n}\n\n.rl-grip:hover {\n  color: var(--rl-text);\n  background: var(--rl-surface);\n}\n\n.rl-grip:active {\n  cursor: grabbing;\n}\n\n.rl-brand-mark {\n  cursor: grab;\n  width: 26px;\n  height: 26px;\n  border-radius: 8px;\n  background: linear-gradient(135deg, var(--rl-ink), #c73221);\n  color: #ffffff;\n  display: grid;\n  place-items: center;\n  flex-shrink: 0;\n  box-shadow: 0 4px 12px rgba(225, 29, 46, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25);\n}\n\n.rl-brand-mark svg {\n  width: 14px;\n  height: 14px;\n}\n\n.rl-seg-track {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  padding: 3px;\n  border-radius: 11px;\n  background: var(--rl-recessed);\n  border: 1px solid var(--rl-border);\n}\n\n.rl-tool-btn {\n  position: relative;\n  height: 32px;\n  padding: 0 10px;\n  border-radius: 8px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  font-size: 12.5px;\n  font-weight: 500;\n  color: var(--rl-text-dim);\n  white-space: nowrap;\n  transition: background 150ms var(--rl-ease), color 150ms var(--rl-ease), box-shadow 150ms var(--rl-ease), transform 120ms var(--rl-ease);\n}\n\n.rl-tool-btn:hover {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n}\n\n.rl-tool-btn:active {\n  transform: scale(0.97);\n}\n\n.rl-tool-btn.is-icon {\n  width: 32px;\n  padding: 0;\n}\n\n.rl-tool-btn.is-active {\n  background: var(--rl-ink);\n  color: var(--rl-ink-fg);\n  box-shadow: 0 4px 14px rgba(225, 29, 46, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.22);\n}\n\n.rl-tool-btn.is-active:hover {\n  background: var(--rl-ink-hover);\n  color: var(--rl-ink-fg);\n}\n\n.rl-tool-btn.is-passive {\n  background: var(--rl-surface);\n  color: var(--rl-text);\n  box-shadow: inset 0 0 0 1px var(--rl-border-strong);\n}\n\n.rl-tool-btn .rl-kbd {\n  font-family: var(--rl-font-mono);\n  font-size: 10px;\n  opacity: 0.65;\n  padding: 1px 4px;\n  border-radius: 4px;\n  background: rgba(255, 255, 255, 0.07);\n}\n\n#rl-root[data-theme=\"light\"] .rl-tool-btn .rl-kbd {\n  background: rgba(21, 23, 28, 0.07);\n}\n\n.rl-tool-btn.is-active .rl-kbd {\n  background: rgba(0, 0, 0, 0.22);\n  color: var(--rl-ink-fg);\n  opacity: 0.9;\n}\n\n.rl-count {\n  font-family: var(--rl-font-mono);\n  font-variant-numeric: tabular-nums;\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--rl-ink);\n  min-width: 14px;\n  text-align: center;\n}\n\n.rl-tool-btn.is-active .rl-count {\n  color: var(--rl-ink-fg);\n}\n\n.rl-divider {\n  width: 1px;\n  height: 20px;\n  background: var(--rl-border);\n  margin: 0 2px;\n  flex-shrink: 0;\n}\n\n/* Viewport Popover */\n.rl-vp-menu {\n  position: fixed;\n  z-index: 70;\n  pointer-events: auto;\n  width: 210px;\n  padding: 6px;\n  border-radius: 12px;\n  background: var(--rl-bg);\n  backdrop-filter: blur(20px);\n  border: 1px solid var(--rl-border);\n  box-shadow: var(--rl-shadow-card), var(--rl-specular);\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  animation: rl-enter-up 150ms var(--rl-ease);\n}\n\n.rl-vp-item {\n  width: 100%;\n  padding: 7px 10px;\n  border-radius: 8px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-size: 12.5px;\n  color: var(--rl-text-dim);\n  transition: background 120ms var(--rl-ease), color 120ms var(--rl-ease);\n}\n\n.rl-vp-item:hover {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n}\n\n.rl-vp-item.is-selected {\n  background: var(--rl-ink-soft);\n  color: var(--rl-ink);\n  font-weight: 600;\n}\n\n/* Minimized Stealth Puck */\n.rl-puck {\n  position: fixed;\n  bottom: 18px;\n  right: 18px;\n  z-index: 65;\n  pointer-events: auto;\n  height: 40px;\n  padding: 0 14px 0 10px;\n  border-radius: 12px;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  background: var(--rl-bg);\n  backdrop-filter: blur(18px);\n  border: 1px solid var(--rl-border);\n  box-shadow: var(--rl-shadow-island), var(--rl-specular);\n  color: var(--rl-text);\n  font-size: 12.5px;\n  font-weight: 600;\n  animation: rl-enter-up 180ms var(--rl-ease);\n  transition: transform 150ms var(--rl-ease), border-color 150ms var(--rl-ease);\n}\n\n.rl-puck:hover {\n  transform: translateY(-2px);\n  border-color: var(--rl-ink);\n}\n\n/* ============================================================\n   OPTICAL VIEWFINDER RETICLE, BOX-MODEL BANDS & MEASUREMENT GUIDES\n   ============================================================ */\n.rl-reticle-layer {\n  position: fixed;\n  inset: 0;\n  pointer-events: none;\n  z-index: 20;\n}\n\n.rl-reticle {\n  position: fixed;\n  border: 1px solid var(--rl-ink);\n  background: rgba(225, 29, 46, 0.06);\n  pointer-events: none;\n  transition: top 70ms linear, left 70ms linear, width 70ms linear, height 70ms linear;\n}\n\n.rl-reticle.is-group {\n  border-color: var(--rl-sky);\n  background: rgba(56, 189, 248, 0.08);\n}\n\n.rl-bracket {\n  position: absolute;\n  width: 9px;\n  height: 9px;\n  border-color: var(--rl-ink);\n  border-style: solid;\n  border-width: 0;\n}\n\n.rl-reticle.is-group .rl-bracket {\n  border-color: var(--rl-sky);\n}\n\n.rl-bracket.nw { top: -2px; left: -2px; border-top-width: 2.5px; border-left-width: 2.5px; }\n.rl-bracket.ne { top: -2px; right: -2px; border-top-width: 2.5px; border-right-width: 2.5px; }\n.rl-bracket.sw { bottom: -2px; left: -2px; border-bottom-width: 2.5px; border-left-width: 2.5px; }\n.rl-bracket.se { bottom: -2px; right: -2px; border-bottom-width: 2.5px; border-right-width: 2.5px; }\n\n.rl-loupe {\n  position: fixed;\n  padding: 5px 9px;\n  border-radius: 8px;\n  background: var(--rl-bg-solid);\n  border: 1px solid var(--rl-border-strong);\n  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45);\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  max-width: 300px;\n  pointer-events: none;\n}\n\n.rl-loupe-row1 {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--rl-text);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.rl-loupe-comp {\n  color: var(--rl-sky);\n  font-weight: 500;\n}\n\n.rl-loupe-row2 {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-family: var(--rl-font-mono);\n  font-size: 10.5px;\n  color: var(--rl-text-dim);\n}\n\n.rl-band {\n  position: fixed;\n  pointer-events: none;\n  display: grid;\n  place-items: center;\n  font-family: var(--rl-font-mono);\n  font-size: 9.5px;\n  font-weight: 600;\n}\n\n.rl-band-margin {\n  background: rgba(245, 158, 11, 0.22);\n  color: #fbbf24;\n}\n\n.rl-band-padding {\n  background: rgba(34, 197, 94, 0.2);\n  color: #4ade80;\n}\n\n.rl-band-gap {\n  background: repeating-linear-gradient(\n    -45deg,\n    rgba(168, 85, 247, 0.22),\n    rgba(168, 85, 247, 0.22) 4px,\n    rgba(168, 85, 247, 0.08) 4px,\n    rgba(168, 85, 247, 0.08) 8px\n  );\n  color: #d8b4fe;\n}\n\n.rl-guide {\n  position: fixed;\n  background: var(--rl-ink);\n  pointer-events: none;\n}\n\n.rl-guide-ext {\n  position: fixed;\n  border-color: rgba(225, 29, 46, 0.45);\n  pointer-events: none;\n}\n\n.rl-guide-label {\n  position: fixed;\n  padding: 2px 5px;\n  border-radius: 4px;\n  background: var(--rl-ink);\n  color: #ffffff;\n  font-family: var(--rl-font-mono);\n  font-size: 10px;\n  font-weight: 600;\n  transform: translate(-50%, -50%);\n  pointer-events: none;\n  white-space: nowrap;\n}\n\n.rl-radar-ring {\n  position: fixed;\n  border: 2px solid var(--rl-ink);\n  border-radius: 8px;\n  pointer-events: none;\n  animation: rl-radar 750ms var(--rl-ease) forwards;\n}\n\n.rl-radar-ring.is-fix {\n  border-color: var(--rl-emerald);\n  background: rgba(34, 197, 94, 0.12);\n  box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.2);\n}\n\n.rl-group-outline {\n  position: fixed;\n  border: 1.5px solid var(--rl-sky);\n  background: rgba(56, 189, 248, 0.1);\n  border-radius: 4px;\n  pointer-events: none;\n}\n\n.rl-group-index {\n  position: absolute;\n  top: -10px;\n  left: -10px;\n  width: 20px;\n  height: 20px;\n  border-radius: 6px;\n  background: var(--rl-sky);\n  color: #09131d;\n  font-family: var(--rl-font-mono);\n  font-size: 10.5px;\n  font-weight: 700;\n  display: grid;\n  place-items: center;\n}\n\n/* ============================================================\n   SCULPTED ARCHITECTURAL SPATIAL PINS, EDGE COMPASS & SPOTLIGHT\n   ============================================================ */\n.rl-pins-layer {\n  position: fixed;\n  inset: 0;\n  pointer-events: none;\n  z-index: 35;\n  will-change: transform;\n}\n\n.rl-spotlight {\n  position: fixed;\n  border-radius: 8px;\n  box-shadow: 0 0 0 9999px rgba(7, 9, 13, 0.62), 0 0 0 2px var(--rl-ink);\n  pointer-events: none;\n  z-index: 25;\n  transition: all 220ms var(--rl-ease);\n}\n\n.rl-pin {\n  position: fixed;\n  pointer-events: auto;\n  transform: translate(-50%, -100%);\n  width: 28px;\n  height: 32px;\n  display: grid;\n  place-items: start center;\n  cursor: pointer;\n  animation: rl-pin-pop 280ms var(--rl-spring);\n  transition: transform 150ms var(--rl-ease), filter 150ms var(--rl-ease);\n}\n\n.rl-pin:hover {\n  transform: translate(-50%, -106%) scale(1.08);\n  z-index: 5;\n}\n\n.rl-pin-head {\n  width: 26px;\n  height: 26px;\n  border-radius: 9px 9px 9px 2px;\n  transform: rotate(-45deg);\n  background: var(--rl-ink);\n  border: 2px solid #ffffff;\n  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(0, 0, 0, 0.25);\n  display: grid;\n  place-items: center;\n  transition: background 150ms var(--rl-ease), box-shadow 150ms var(--rl-ease);\n}\n\n.rl-pin-num {\n  transform: rotate(45deg);\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 700;\n  color: #ffffff;\n  line-height: 1;\n}\n\n.rl-pin.is-style .rl-pin-head {\n  background: var(--rl-amber);\n}\n\n.rl-pin.is-style .rl-pin-num {\n  color: #151208;\n}\n\n.rl-pin.is-group .rl-pin-head {\n  background: var(--rl-sky);\n}\n\n.rl-pin.is-group .rl-pin-num {\n  color: #071724;\n}\n\n.rl-pin.is-resolved .rl-pin-head {\n  background: var(--rl-emerald);\n  opacity: 0.72;\n}\n\n.rl-pin.is-selected .rl-pin-head {\n  box-shadow: 0 0 0 4px rgba(225, 29, 46, 0.35), 0 8px 20px rgba(0, 0, 0, 0.55);\n}\n\n.rl-pin-preview {\n  position: fixed;\n  z-index: 55;\n  pointer-events: none;\n  max-width: 250px;\n  padding: 8px 11px;\n  border-radius: 10px;\n  background: var(--rl-bg-solid);\n  border: 1px solid var(--rl-border-strong);\n  box-shadow: var(--rl-shadow-card);\n  animation: rl-enter-up 140ms var(--rl-ease);\n}\n\n.rl-pin-preview-title {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  color: var(--rl-ink);\n  font-weight: 600;\n  margin-bottom: 3px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.rl-pin-preview-body {\n  font-size: 12px;\n  color: var(--rl-text);\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n\n.rl-compass {\n  position: fixed;\n  z-index: 42;\n  pointer-events: auto;\n  padding: 5px 10px;\n  border-radius: 9px;\n  background: var(--rl-bg);\n  backdrop-filter: blur(16px);\n  border: 1px solid var(--rl-border-strong);\n  box-shadow: var(--rl-shadow-island);\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--rl-text);\n  transition: border-color 140ms var(--rl-ease), transform 140ms var(--rl-ease);\n}\n\n.rl-compass:hover {\n  border-color: var(--rl-ink);\n  transform: scale(1.04);\n}\n\n/* ============================================================\n   SHARED FLOATING CARDS (COMPOSER, PIN INSPECTOR, STYLE WORKBENCH)\n   ============================================================ */\n.rl-card {\n  position: fixed;\n  z-index: 65;\n  pointer-events: auto;\n  width: 356px;\n  max-width: calc(100vw - 24px);\n  max-height: calc(100vh - 118px);\n  display: flex;\n  flex-direction: column;\n  border-radius: var(--rl-radius-card);\n  background: var(--rl-bg);\n  backdrop-filter: blur(24px) saturate(165%);\n  border: 1px solid var(--rl-border);\n  box-shadow: var(--rl-shadow-card), var(--rl-specular);\n  overflow: hidden;\n  contain: layout style;\n  animation: rl-enter-up 200ms var(--rl-ease);\n}\n\n.rl-card.is-workbench {\n  width: 392px;\n  max-height: min(560px, calc(100vh - 124px));\n}\n\n.rl-pop-head {\n  flex-shrink: 0;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 11px 12px 10px 14px;\n  border-bottom: 1px solid var(--rl-border);\n  background: rgba(255, 255, 255, 0.02);\n  cursor: move;\n  user-select: none;\n}\n\n.rl-pop-title-wrap {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.rl-pop-title {\n  font-family: var(--rl-font-display);\n  font-size: 14px;\n  font-weight: 600;\n  color: var(--rl-text);\n  letter-spacing: -0.01em;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.rl-pop-sub {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  color: var(--rl-text-dim);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.rl-pop-actions {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.rl-icon-btn {\n  width: 28px;\n  height: 28px;\n  border-radius: 7px;\n  display: grid;\n  place-items: center;\n  color: var(--rl-text-dim);\n  transition: background 130ms var(--rl-ease), color 130ms var(--rl-ease);\n}\n\n.rl-icon-btn:hover {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n}\n\n.rl-icon-btn.is-active {\n  background: var(--rl-ink-soft);\n  color: var(--rl-ink);\n}\n\n.rl-icon-btn.is-danger:hover {\n  background: rgba(244, 63, 94, 0.16);\n  color: var(--rl-danger);\n}\n\n.rl-icon-btn:disabled {\n  opacity: 0.35;\n  cursor: not-allowed;\n}\n\n.rl-pop-body {\n  min-height: 0;\n  flex: 1;\n  overflow-y: auto;\n  padding: 12px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 11px;\n}\n\n.rl-pop-body::-webkit-scrollbar,\n.rl-drawer-body::-webkit-scrollbar {\n  width: 6px;\n}\n\n.rl-pop-body::-webkit-scrollbar-thumb,\n.rl-drawer-body::-webkit-scrollbar-thumb {\n  background: var(--rl-border-strong);\n  border-radius: 6px;\n}\n\n.rl-pop-foot {\n  flex-shrink: 0;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 10px 14px;\n  border-top: 1px solid var(--rl-border);\n  background: rgba(0, 0, 0, 0.14);\n}\n\n#rl-root[data-theme=\"light\"] .rl-pop-foot {\n  background: rgba(21, 23, 28, 0.03);\n}\n\n/* Buttons */\n.rl-btn {\n  height: 32px;\n  padding: 0 12px;\n  border-radius: 8px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  font-size: 12.5px;\n  font-weight: 600;\n  background: var(--rl-surface);\n  border: 1px solid var(--rl-border);\n  color: var(--rl-text);\n  transition: background 140ms var(--rl-ease), border-color 140ms var(--rl-ease), transform 100ms var(--rl-ease);\n}\n\n.rl-btn:hover {\n  background: var(--rl-surface-hover);\n  border-color: var(--rl-border-strong);\n}\n\n.rl-btn:active {\n  transform: scale(0.98);\n}\n\n.rl-btn.is-primary {\n  background: var(--rl-ink);\n  border-color: transparent;\n  color: var(--rl-ink-fg);\n  box-shadow: 0 4px 14px rgba(225, 29, 46, 0.32);\n}\n\n.rl-btn.is-primary:hover {\n  background: var(--rl-ink-hover);\n}\n\n.rl-btn.is-sm {\n  height: 26px;\n  padding: 0 9px;\n  font-size: 11.5px;\n  border-radius: 7px;\n}\n\n.rl-btn.is-ghost {\n  background: transparent;\n  border-color: transparent;\n  color: var(--rl-text-dim);\n}\n\n.rl-btn.is-ghost:hover {\n  background: var(--rl-surface);\n  color: var(--rl-text);\n}\n\n/* ============================================================\n   COMPOSER SPECIFICS\n   ============================================================ */\n.rl-scope-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-shrink: 0;\n}\n\n.rl-seg-sm {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  padding: 2px;\n  border-radius: 8px;\n  background: var(--rl-recessed);\n  border: 1px solid var(--rl-border);\n}\n\n.rl-seg-btn {\n  height: 24px;\n  padding: 0 8px;\n  border-radius: 6px;\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--rl-text-dim);\n  transition: background 130ms var(--rl-ease), color 130ms var(--rl-ease);\n}\n\n.rl-seg-btn:hover {\n  color: var(--rl-text);\n}\n\n.rl-seg-btn.is-active {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);\n}\n\n.rl-templates {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n  flex-shrink: 0;\n}\n\n.rl-tmpl-btn {\n  padding: 4px 8px;\n  border-radius: 7px;\n  background: var(--rl-surface);\n  border: 1px solid var(--rl-border);\n  font-size: 11.5px;\n  color: var(--rl-text-dim);\n  transition: border-color 130ms var(--rl-ease), color 130ms var(--rl-ease), background 130ms var(--rl-ease);\n}\n\n.rl-tmpl-btn:hover {\n  border-color: var(--rl-ink);\n  color: var(--rl-text);\n  background: var(--rl-ink-soft);\n}\n\n.rl-textarea-shell {\n  position: relative;\n  border-radius: 10px;\n  background: var(--rl-recessed);\n  border: 1px solid var(--rl-border);\n  overflow: hidden;\n  transition: border-color 140ms var(--rl-ease);\n}\n\n.rl-textarea-shell:focus-within {\n  border-color: var(--rl-ink);\n}\n\n.rl-textarea {\n  width: 100%;\n  min-height: 78px;\n  max-height: 180px;\n  padding: 10px 11px 12px;\n  border: 0;\n  background: transparent;\n  color: var(--rl-text);\n  font-size: 13px;\n  line-height: 1.5;\n  resize: vertical;\n  outline: none;\n}\n\n.rl-textarea::placeholder {\n  color: var(--rl-text-muted);\n}\n\n.rl-char-track {\n  height: 2.5px;\n  width: 100%;\n  background: rgba(255, 255, 255, 0.06);\n}\n\n.rl-char-bar {\n  height: 100%;\n  width: 0%;\n  background: var(--rl-ink);\n  transition: width 120ms var(--rl-ease), background 160ms var(--rl-ease);\n}\n\n.rl-char-bar.is-warn {\n  background: var(--rl-amber);\n}\n\n.rl-char-bar.is-over {\n  background: var(--rl-danger);\n}\n\n.rl-attach-preview {\n  position: relative;\n  border-radius: 9px;\n  overflow: hidden;\n  border: 1px solid var(--rl-border);\n  background: var(--rl-recessed);\n}\n\n.rl-attach-preview img {\n  display: block;\n  width: 100%;\n  max-height: 132px;\n  object-fit: cover;\n}\n\n.rl-attach-remove {\n  position: absolute;\n  top: 6px;\n  right: 6px;\n  width: 24px;\n  height: 24px;\n  border-radius: 6px;\n  background: rgba(12, 14, 18, 0.85);\n  color: #ffffff;\n  display: grid;\n  place-items: center;\n}\n\n/* ============================================================\n   PIN INSPECTOR (BREADCRUMBS, DIFFS, INLINE A11Y FIX)\n   ============================================================ */\n.rl-breadcrumbs {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 3px;\n  padding: 6px 8px;\n  border-radius: 8px;\n  background: var(--rl-recessed);\n  border: 1px solid var(--rl-border);\n  flex-shrink: 0;\n}\n\n.rl-crumb {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  color: var(--rl-text-dim);\n  padding: 2px 5px;\n  border-radius: 5px;\n}\n\n.rl-crumb:hover {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n}\n\n.rl-crumb.is-leaf {\n  color: var(--rl-ink);\n  font-weight: 600;\n}\n\n.rl-crumb-sep {\n  color: var(--rl-text-muted);\n  font-size: 10px;\n}\n\n.rl-diff-table {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 8px 10px;\n  border-radius: 9px;\n  background: var(--rl-recessed);\n  border: 1px solid var(--rl-border);\n  flex-shrink: 0;\n}\n\n.rl-diff-row {\n  display: grid;\n  grid-template-columns: minmax(86px, auto) 1fr;\n  gap: 8px;\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  align-items: baseline;\n}\n\n.rl-diff-prop {\n  color: var(--rl-sky);\n}\n\n.rl-diff-vals {\n  color: var(--rl-text);\n  overflow-wrap: anywhere;\n}\n\n.rl-diff-before {\n  color: var(--rl-text-muted);\n  text-decoration: line-through;\n  margin-right: 6px;\n}\n\n.rl-diff-after {\n  color: var(--rl-emerald);\n  font-weight: 600;\n}\n\n.rl-diag-card {\n  padding: 9px 10px;\n  border-radius: 9px;\n  background: var(--rl-surface);\n  border: 1px solid var(--rl-border);\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  flex-shrink: 0;\n}\n\n.rl-diag-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  font-size: 12px;\n  font-weight: 600;\n}\n\n.rl-diag-meta {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  color: var(--rl-text-dim);\n}\n\n/* ============================================================\n   3-TAB STUDIO STYLE WORKBENCH + VISUAL BOX-MODEL DIAGRAM\n   ============================================================ */\n.rl-insp-toolbar {\n  flex-shrink: 0;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  padding: 8px 14px;\n  border-bottom: 1px solid var(--rl-border);\n  background: var(--rl-recessed);\n}\n\n.rl-insp-tabs {\n  flex-shrink: 0;\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 4px;\n  padding: 6px 14px;\n  border-bottom: 1px solid var(--rl-border);\n}\n\n.rl-tab-btn {\n  height: 30px;\n  border-radius: 8px;\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--rl-text-dim);\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  transition: background 140ms var(--rl-ease), color 140ms var(--rl-ease);\n}\n\n.rl-tab-btn:hover {\n  color: var(--rl-text);\n  background: var(--rl-surface);\n}\n\n.rl-tab-btn.is-active {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n  box-shadow: inset 0 0 0 1px var(--rl-border-strong);\n}\n\n.rl-search-row {\n  flex-shrink: 0;\n  padding: 8px 14px 0;\n}\n\n.rl-input,\n.rl-select {\n  width: 100%;\n  height: 30px;\n  padding: 0 9px;\n  border-radius: 7px;\n  background: var(--rl-recessed);\n  border: 1px solid var(--rl-border);\n  color: var(--rl-text);\n  font-size: 12px;\n  outline: none;\n  transition: border-color 130ms var(--rl-ease);\n}\n\n.rl-input:focus,\n.rl-select:focus {\n  border-color: var(--rl-ink);\n}\n\n.rl-section {\n  flex-shrink: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px 11px;\n  border-radius: 10px;\n  background: var(--rl-surface);\n  border: 1px solid var(--rl-border);\n}\n\n.rl-section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-size: 11px;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  color: var(--rl-text-dim);\n}\n\n.rl-grid-2 {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n}\n\n.rl-grid-3 {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 6px;\n}\n\n.rl-field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.rl-field-label {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-size: 11px;\n  color: var(--rl-text-dim);\n  cursor: ew-resize;\n  user-select: none;\n}\n\n.rl-field-label.is-changed {\n  color: var(--rl-ink);\n  font-weight: 600;\n}\n\n.rl-color-row {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.rl-swatch-input {\n  width: 30px;\n  height: 30px;\n  padding: 2px;\n  border-radius: 7px;\n  border: 1px solid var(--rl-border-strong);\n  background: var(--rl-recessed);\n  cursor: pointer;\n  flex-shrink: 0;\n}\n\n.rl-token-strip {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n  margin-top: 2px;\n}\n\n.rl-token-chip {\n  width: 20px;\n  height: 20px;\n  border-radius: 5px;\n  border: 1.5px solid rgba(255, 255, 255, 0.25);\n  transition: transform 120ms var(--rl-ease), border-color 120ms var(--rl-ease);\n}\n\n.rl-token-chip:hover {\n  transform: scale(1.18);\n  border-color: var(--rl-text);\n}\n\n.rl-range-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.rl-range {\n  flex: 1;\n  accent-color: var(--rl-ink);\n}\n\n/* Interactive Visual CSS Box-Model Diagram */\n.rl-boxmodel {\n  position: relative;\n  border-radius: 10px;\n  padding: 10px 12px 12px;\n  background: rgba(245, 158, 11, 0.1);\n  border: 1px dashed rgba(245, 158, 11, 0.55);\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 6px;\n}\n\n.rl-bm-tag {\n  align-self: flex-start;\n  font-family: var(--rl-font-mono);\n  font-size: 9.5px;\n  font-weight: 700;\n  letter-spacing: 0.06em;\n  text-transform: uppercase;\n  color: var(--rl-amber);\n}\n\n.rl-bm-tag.is-scrubbable {\n  cursor: ew-resize;\n  user-select: none;\n}\n\n.rl-bm-pad-frame {\n  width: 100%;\n  border-radius: 8px;\n  padding: 8px 10px 10px;\n  background: rgba(34, 197, 94, 0.1);\n  border: 1px solid rgba(34, 197, 94, 0.5);\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 6px;\n}\n\n.rl-bm-pad-frame .rl-bm-tag {\n  color: var(--rl-emerald);\n}\n\n.rl-bm-mid {\n  width: 100%;\n  display: grid;\n  grid-template-columns: 52px 1fr 52px;\n  align-items: center;\n  gap: 6px;\n}\n\n.rl-bm-core {\n  height: 34px;\n  border-radius: 6px;\n  background: var(--rl-recessed);\n  border: 1px solid var(--rl-border-strong);\n  display: grid;\n  place-items: center;\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--rl-sky);\n  font-variant-numeric: tabular-nums;\n}\n\n.rl-bm-input {\n  width: 52px;\n  height: 24px;\n  padding: 0 4px;\n  border-radius: 5px;\n  background: var(--rl-bg-solid);\n  border: 1px solid var(--rl-border-strong);\n  text-align: center;\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  color: var(--rl-text);\n  outline: none;\n  cursor: ew-resize;\n  user-select: none;\n  transition: border-color 120ms var(--rl-ease), background 120ms var(--rl-ease), box-shadow 120ms var(--rl-ease);\n}\n\n.rl-bm-input:hover {\n  border-color: var(--rl-ink);\n  background: var(--rl-surface-hover);\n}\n\n.rl-bm-input:focus {\n  border-color: var(--rl-ink);\n  cursor: text;\n  user-select: text;\n}\n\n.rl-bm-input.is-scrubbing {\n  border-color: var(--rl-ink);\n  background: var(--rl-ink-soft);\n  color: var(--rl-ink);\n  box-shadow: 0 0 0 2px rgba(225, 29, 46, 0.22);\n  cursor: ew-resize;\n}\n\n.rl-bm-input.is-changed {\n  border-color: var(--rl-ink);\n  color: var(--rl-ink);\n  font-weight: 600;\n}\n\n.rl-diff-badge {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 700;\n  color: var(--rl-ink);\n}\n\n/* ============================================================\n   RIGHT-SIDE STUDIO DRAWERS (PIN LEDGER & A11Y AUDIT STUDIO)\n   ============================================================ */\n.rl-drawer {\n  position: fixed;\n  top: 16px;\n  right: 16px;\n  bottom: 84px;\n  width: min(416px, calc(100vw - 24px));\n  max-width: calc(100vw - 24px);\n  z-index: 62;\n  pointer-events: auto;\n  display: flex;\n  flex-direction: column;\n  border-radius: 16px;\n  background: var(--rl-bg);\n  backdrop-filter: blur(24px) saturate(165%);\n  border: 1px solid var(--rl-border);\n  box-shadow: var(--rl-shadow-card), var(--rl-specular);\n  overflow: hidden;\n  contain: layout style;\n  animation: rl-enter-right 220ms var(--rl-ease);\n}\n\n.rl-drawer-head {\n  flex-shrink: 0;\n  min-width: 0;\n  padding: 12px 14px 10px;\n  border-bottom: 1px solid var(--rl-border);\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.rl-drawer-title {\n  min-width: 0;\n  font-family: var(--rl-font-display);\n  font-size: 14.5px;\n  font-weight: 700;\n  letter-spacing: -0.015em;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  overflow: hidden;\n}\n\n.rl-drawer-title span {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.rl-drawer-tabs {\n  flex-shrink: 0;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px;\n  padding: 8px 12px;\n  border-bottom: 1px solid var(--rl-border);\n  background: var(--rl-recessed);\n  overflow-x: hidden;\n}\n\n.rl-filter-tab {\n  height: 26px;\n  padding: 0 8px;\n  border-radius: 7px;\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--rl-text-dim);\n  white-space: nowrap;\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  flex-shrink: 0;\n  font-variant-numeric: tabular-nums;\n  transition: background 130ms var(--rl-ease), color 130ms var(--rl-ease);\n}\n\n.rl-tab-count {\n  font-family: var(--rl-font-mono);\n  font-size: 10.5px;\n  font-weight: 600;\n  opacity: 0.72;\n}\n\n.rl-filter-tab.is-active .rl-tab-count {\n  color: var(--rl-ink);\n  opacity: 1;\n}\n\n.rl-filter-tab:hover {\n  color: var(--rl-text);\n  background: var(--rl-surface);\n}\n\n.rl-filter-tab.is-active {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n  box-shadow: inset 0 0 0 1px var(--rl-border-strong);\n}\n\n.rl-drawer-body {\n  min-height: 0;\n  flex: 1;\n  overflow-x: hidden;\n  overflow-y: auto;\n  scrollbar-width: thin;\n  padding: 10px 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.rl-list-item {\n  flex-shrink: 0;\n  min-width: 0;\n  padding: 10px 11px;\n  border-radius: 10px;\n  background: var(--rl-surface);\n  border: 1px solid var(--rl-border);\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  overflow: hidden;\n  transition: border-color 140ms var(--rl-ease), background 140ms var(--rl-ease);\n}\n\n.rl-list-item:hover {\n  border-color: var(--rl-border-strong);\n  background: var(--rl-surface-hover);\n}\n\n.rl-list-item.is-selected {\n  border-color: var(--rl-ink);\n}\n\n.rl-list-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 4px 8px;\n  min-width: 0;\n}\n\n.rl-list-label {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  min-width: 0;\n  font-family: var(--rl-font-mono);\n  font-size: 11.5px;\n  font-weight: 600;\n  color: var(--rl-text);\n}\n\n.rl-list-selector {\n  font-size: 11px;\n  color: var(--rl-sky);\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.rl-audit-detail {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.rl-swatch-pair {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.rl-swatch-dot {\n  width: 11px;\n  height: 11px;\n  border-radius: 3px;\n  border: 1px solid var(--rl-border-strong);\n  display: inline-block;\n}\n\n.rl-swatch-arrow {\n  font-size: 10px;\n  color: var(--rl-text-muted);\n}\n\n.rl-list-idx {\n  width: 20px;\n  height: 20px;\n  border-radius: 6px;\n  background: var(--rl-ink);\n  color: #ffffff;\n  font-size: 10.5px;\n  display: grid;\n  place-items: center;\n  flex-shrink: 0;\n}\n\n.rl-list-idx.is-style {\n  background: var(--rl-amber);\n  color: #141007;\n}\n\n.rl-list-idx.is-resolved {\n  background: var(--rl-emerald);\n}\n\n.rl-list-text {\n  font-size: 12.5px;\n  color: var(--rl-text-dim);\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n  min-width: 0;\n}\n\n.rl-list-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 6px 8px;\n  font-size: 11px;\n  color: var(--rl-text-muted);\n}\n\n.rl-progress-bar {\n  height: 3px;\n  width: 100%;\n  background: var(--rl-recessed);\n  overflow: hidden;\n  flex-shrink: 0;\n}\n\n.rl-progress-fill {\n  height: 100%;\n  background: var(--rl-ink);\n  transition: width 140ms linear;\n}\n\n.rl-empty-state {\n  padding: 36px 16px;\n  text-align: center;\n  color: var(--rl-text-dim);\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 8px;\n}\n\n/* ============================================================\n   VECTOR DRAWING STUDIO\n   ============================================================ */\n.rl-draw-canvas {\n  position: fixed;\n  inset: 0;\n  z-index: 50;\n  pointer-events: auto;\n  cursor: crosshair;\n  outline: none;\n}\n\n.rl-draw-canvas.is-passive {\n  z-index: 30;\n  pointer-events: none;\n  cursor: default;\n}\n\n.rl-draw-wrap {\n  position: fixed;\n  z-index: 68;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  pointer-events: none;\n}\n\n.rl-draw-inner {\n  display: flex;\n  flex-direction: inherit;\n  align-items: inherit;\n  pointer-events: none;\n  will-change: transform;\n}\n\n.rl-draw-wrap[data-dock=\"top-center\"]    { top: 16px; left: 50%; transform: translateX(-50%); }\n.rl-draw-wrap[data-dock=\"top-left\"]      { top: 16px; left: 16px; align-items: flex-start; }\n.rl-draw-wrap[data-dock=\"top-right\"]     { top: 16px; right: 16px; align-items: flex-end; }\n.rl-draw-wrap[data-dock=\"bottom-center\"] { bottom: 16px; left: 50%; transform: translateX(-50%); }\n.rl-draw-wrap[data-dock=\"bottom-left\"]   { bottom: 16px; left: 16px; align-items: flex-start; }\n.rl-draw-wrap[data-dock=\"bottom-right\"]  { bottom: 16px; right: 16px; align-items: flex-end; }\n\n/* Non-overlapping offset when Draw bar shares the same edge as the Main Dock */\n.rl-draw-wrap[data-same-slot=\"true\"][data-dock^=\"top-\"]    { top: 108px; }\n.rl-draw-wrap[data-same-slot=\"true\"][data-dock^=\"bottom-\"] { bottom: 108px; }\n\n.rl-draw-wrap.is-dragging-dock {\n  z-index: 75;\n}\n\n.rl-draw-bar {\n  pointer-events: auto;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 6px 9px;\n  border-radius: 14px;\n  background: var(--rl-bg);\n  backdrop-filter: blur(22px) saturate(165%);\n  border: 1px solid var(--rl-border);\n  box-shadow: var(--rl-shadow-island), var(--rl-specular);\n  max-width: calc(100vw - 24px);\n  overflow-x: auto;\n  user-select: none;\n  animation: rl-enter-up 180ms var(--rl-ease);\n  transition: box-shadow 200ms var(--rl-ease), border-color 200ms var(--rl-ease), opacity 180ms var(--rl-ease);\n}\n\n.rl-draw-wrap.is-dragging-dock .rl-draw-bar {\n  cursor: grabbing;\n  border-color: color-mix(in srgb, var(--rl-ink) 55%, var(--rl-border-strong));\n  box-shadow:\n    0 28px 64px -12px rgba(0, 0, 0, 0.76),\n    0 10px 24px -6px rgba(0, 0, 0, 0.5),\n    0 0 0 1px color-mix(in srgb, var(--rl-ink) 38%, transparent),\n    var(--rl-specular);\n}\n\n#rl-root[data-theme=\"light\"] .rl-draw-wrap.is-dragging-dock .rl-draw-bar {\n  box-shadow:\n    0 26px 56px -12px rgba(17, 20, 28, 0.28),\n    0 8px 20px -6px rgba(17, 20, 28, 0.16),\n    0 0 0 1px color-mix(in srgb, var(--rl-ink) 38%, transparent),\n    var(--rl-specular);\n}\n\n.rl-draw-wrap.is-dragging-dock .rl-grip {\n  cursor: grabbing;\n  color: var(--rl-ink);\n  background: var(--rl-ink-soft);\n}\n\n.rl-draw-bar.is-landed {\n  animation: rl-dock-land 300ms var(--rl-ease);\n}\n\n.rl-swatch-btn {\n  width: 22px;\n  height: 22px;\n  border-radius: 6px;\n  border: 2px solid transparent;\n  display: grid;\n  place-items: center;\n  transition: transform 120ms var(--rl-ease), border-color 120ms var(--rl-ease);\n}\n\n.rl-swatch-btn:hover {\n  transform: scale(1.12);\n}\n\n.rl-swatch-btn.is-active {\n  border-color: #ffffff;\n  box-shadow: 0 0 0 1.5px var(--rl-ink);\n}\n\n.rl-width-btn {\n  width: 26px;\n  height: 26px;\n  border-radius: 7px;\n  display: grid;\n  place-items: center;\n  color: var(--rl-text-dim);\n}\n\n.rl-width-btn:hover {\n  background: var(--rl-surface-hover);\n}\n\n.rl-width-btn.is-active {\n  background: var(--rl-surface-hover);\n  box-shadow: inset 0 0 0 1px var(--rl-border-strong);\n}\n\n.rl-width-dot {\n  border-radius: 50%;\n  background: var(--rl-text);\n}\n\n.rl-tool-grouped {\n  padding: 0 7px 0 8px;\n  gap: 4px;\n}\n\n.rl-dchev {\n  display: inline-flex;\n  align-items: center;\n  opacity: 0.7;\n}\n\n.rl-dchev svg {\n  width: 11px !important;\n  height: 11px !important;\n}\n\n.rl-dcolor-dot {\n  width: 14px;\n  height: 14px;\n  border-radius: 4px;\n  border: 1.5px solid rgba(255, 255, 255, 0.28);\n  flex-shrink: 0;\n  display: inline-block;\n}\n\n.rl-dwidth-line {\n  width: 18px;\n  border-radius: 99px;\n  background: var(--rl-text);\n  flex-shrink: 0;\n  display: inline-block;\n}\n\n.rl-dmenu {\n  position: fixed;\n  z-index: 76;\n  pointer-events: auto;\n  min-width: 158px;\n  padding: 5px;\n  border-radius: 12px;\n  background: var(--rl-bg);\n  backdrop-filter: blur(22px) saturate(160%);\n  border: 1px solid var(--rl-border-strong);\n  box-shadow: var(--rl-shadow-card), var(--rl-specular);\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  animation: rl-enter-up 140ms var(--rl-ease);\n}\n\n.rl-dmenu-item {\n  width: 100%;\n  height: 32px;\n  padding: 0 10px;\n  border-radius: 8px;\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  font-size: 12.5px;\n  font-weight: 500;\n  color: var(--rl-text-dim);\n  text-align: left;\n  transition: background 120ms var(--rl-ease), color 120ms var(--rl-ease);\n}\n\n.rl-dmenu-item:hover {\n  background: var(--rl-surface-hover);\n  color: var(--rl-text);\n}\n\n.rl-dmenu-item.is-active {\n  background: var(--rl-ink-soft);\n  color: var(--rl-ink);\n  font-weight: 600;\n}\n\n/* ============================================================\n   ONBOARDING TOUR & STACKED ACTION TOASTS\n   ============================================================ */\n.rl-tour-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 80;\n  pointer-events: auto;\n  background: rgba(7, 9, 13, 0.64);\n  backdrop-filter: blur(8px);\n  display: grid;\n  place-items: center;\n  padding: 20px;\n}\n\n.rl-tour-card {\n  width: min(660px, calc(100vw - 24px));\n  max-width: 100%;\n  max-height: calc(100vh - 32px);\n  overflow-y: auto;\n  border-radius: 18px;\n  background: var(--rl-bg-solid);\n  border: 1px solid var(--rl-border-strong);\n  box-shadow: var(--rl-shadow-card), var(--rl-specular);\n  padding: 18px 20px 18px;\n  display: flex;\n  flex-direction: column;\n  gap: 13px;\n}\n\n.rl-tour-card.is-entering {\n  animation: rl-enter-up 220ms var(--rl-ease);\n}\n\n.rl-tour-topbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n}\n\n.rl-tour-brand-row {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.rl-tour-emblem {\n  width: 22px;\n  height: 22px;\n  border-radius: 6px;\n  background: var(--rl-ink);\n  color: var(--rl-ink-fg);\n  display: grid;\n  place-items: center;\n  flex: none;\n}\n\n.rl-tour-top-right {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n}\n\n.rl-tour-timecode {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  color: var(--rl-text-muted);\n  white-space: nowrap;\n}\n\n.rl-tour-kicker {\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--rl-ink);\n  letter-spacing: 0.06em;\n  text-transform: uppercase;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n/* Interactive Hyperframes Preview Stage */\n.rl-tour-stage-shell {\n  border-radius: 13px;\n  border: 1px solid var(--rl-border-strong);\n  background: #0c0e13;\n  overflow: hidden;\n  display: flex;\n  flex-direction: column;\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);\n}\n\n.rl-hf-scene {\n  position: relative;\n  height: 244px;\n  width: 100%;\n  overflow: hidden;\n  background-color: #0d1016;\n  background-image:\n    radial-gradient(480px 220px at 85% 0%, rgba(225, 29, 46, 0.14), transparent 65%),\n    radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 0);\n  background-size: auto, 18px 18px;\n  color: #f3f5f8;\n  user-select: none;\n}\n\n/* Chapter 01: Pin & Context */\n.rl-hf-mock-card {\n  position: absolute;\n  left: 22px;\n  top: 22px;\n  width: 288px;\n  background: #f6f4ef;\n  color: #14161b;\n  border-radius: 12px;\n  padding: 14px 16px;\n  border: 1px solid rgba(20, 22, 27, 0.14);\n  box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.65);\n}\n\n.rl-hf-mock-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  gap: 8px;\n}\n\n.rl-hf-mock-title {\n  font-family: var(--rl-font-display);\n  font-size: 14px;\n  font-weight: 700;\n  letter-spacing: -0.02em;\n}\n\n.rl-hf-mock-sub {\n  font-size: 11px;\n  color: #5a606d;\n  margin-top: 2px;\n}\n\n.rl-hf-mock-price {\n  font-family: var(--rl-font-mono);\n  font-size: 12px;\n  font-weight: 700;\n  color: #14161b;\n}\n\n.rl-hf-mock-lines {\n  margin-top: 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.rl-hf-skel {\n  height: 7px;\n  border-radius: 4px;\n  background: #e2dfd7;\n}\n\n.rl-hf-mock-cta-wrap {\n  position: relative;\n  margin-top: 16px;\n  display: inline-block;\n}\n\n.rl-hf-mock-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 8px 15px;\n  border-radius: 8px;\n  background: #c81424;\n  color: #ffffff;\n  font-size: 12px;\n  font-weight: 600;\n}\n\n.rl-hf-reticle {\n  position: absolute;\n  inset: -4px;\n  border: 1.5px solid #f02e3f;\n  border-radius: 11px;\n  background: rgba(225, 29, 46, 0.08);\n  opacity: 0;\n  pointer-events: none;\n}\n\n.rl-hf-reticle-tag {\n  position: absolute;\n  left: 0;\n  top: -21px;\n  padding: 2px 6px;\n  border-radius: 5px;\n  background: #e11d2e;\n  color: #ffffff;\n  font-family: var(--rl-font-mono);\n  font-size: 9.5px;\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.rl-hf-pin-dot {\n  position: absolute;\n  right: -11px;\n  top: -11px;\n  width: 24px;\n  height: 24px;\n  border-radius: 999px;\n  background: #e11d2e;\n  color: #ffffff;\n  border: 2px solid #ffffff;\n  box-shadow: 0 6px 14px rgba(225, 29, 46, 0.5);\n  display: grid;\n  place-items: center;\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 700;\n  opacity: 0;\n}\n\n.rl-hf-popover {\n  position: absolute;\n  right: 20px;\n  top: 40px;\n  width: 264px;\n  background: #171a22;\n  border: 1px solid rgba(255, 255, 255, 0.14);\n  border-radius: 12px;\n  padding: 12px;\n  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.55);\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  opacity: 0;\n}\n\n.rl-hf-pop-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n\n.rl-hf-pop-kicker {\n  font-family: var(--rl-font-mono);\n  font-size: 10px;\n  color: #ff5c6c;\n  font-weight: 600;\n}\n\n.rl-hf-sent-badge {\n  font-family: var(--rl-font-mono);\n  font-size: 9.5px;\n  font-weight: 600;\n  padding: 2px 6px;\n  border-radius: 5px;\n  background: rgba(34, 197, 94, 0.16);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.35);\n  opacity: 0;\n}\n\n.rl-hf-pop-input {\n  min-height: 44px;\n  border-radius: 8px;\n  background: #101218;\n  border: 1px solid rgba(255, 255, 255, 0.1);\n  padding: 8px 9px;\n  font-size: 12px;\n  color: #f3f5f8;\n  line-height: 1.4;\n}\n\n.rl-hf-caret {\n  display: inline-block;\n  width: 1.5px;\n  height: 12px;\n  background: #f02e3f;\n  vertical-align: -2px;\n  margin-left: 2px;\n}\n\n.rl-hf-pop-meta {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-family: var(--rl-font-mono);\n  font-size: 10px;\n  color: #9ba3b4;\n}\n\n.rl-hf-pop-send {\n  padding: 3px 8px;\n  border-radius: 6px;\n  background: #e11d2e;\n  color: #ffffff;\n  font-weight: 600;\n}\n\n.rl-hf-cursor {\n  position: absolute;\n  left: 0;\n  top: 0;\n  color: #ffffff;\n  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.65));\n  pointer-events: none;\n  z-index: 5;\n}\n\n/* Chapter 02: Style Workbench & Box-Model Scrub */\n.rl-hf-scene-style,\n.rl-hf-scene-audit,\n.rl-hf-scene-handoff {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);\n  gap: 14px;\n  padding: 16px 18px;\n  align-items: stretch;\n}\n\n.rl-hf-style-left,\n.rl-hf-style-right,\n.rl-hf-audit-pane,\n.rl-hf-draw-pane,\n.rl-hf-dock-stage,\n.rl-hf-json-pane {\n  background: #141720;\n  border: 1px solid rgba(255, 255, 255, 0.1);\n  border-radius: 11px;\n  padding: 12px;\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.rl-hf-mini-label,\n.rl-hf-wb-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  font-family: var(--rl-font-mono);\n  font-size: 10px;\n  font-weight: 600;\n  color: #9ba3b4;\n  letter-spacing: 0.05em;\n}\n\n.rl-hf-live-box {\n  flex: 1;\n  border-radius: 8px;\n  background: #f6f4ef;\n  display: grid;\n  place-items: center;\n  padding: 10px;\n}\n\n.rl-hf-live-btn {\n  background: #c81424;\n  color: #ffffff;\n  font-size: 12.5px;\n  font-weight: 600;\n  white-space: nowrap;\n  box-shadow: 0 8px 18px -6px rgba(200, 20, 36, 0.5);\n}\n\n.rl-hf-diff-card {\n  border-radius: 8px;\n  background: #0d1016;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  padding: 8px 10px;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.rl-hf-diff-head {\n  font-family: var(--rl-font-mono);\n  font-size: 9px;\n  color: #6f778a;\n  letter-spacing: 0.05em;\n}\n\n.rl-hf-diff-row {\n  font-family: var(--rl-font-mono);\n  font-size: 10.5px;\n  color: #7dd3fc;\n  font-variant-numeric: tabular-nums;\n}\n\n.rl-hf-scrub-pill {\n  padding: 2px 6px;\n  border-radius: 5px;\n  background: rgba(225, 29, 46, 0.16);\n  color: #ff6b7a;\n  font-size: 9.5px;\n  transition: opacity 150ms ease;\n}\n\n.rl-hf-bm-margin {\n  flex: 1;\n  border-radius: 9px;\n  border: 1px dashed rgba(245, 158, 11, 0.55);\n  background: rgba(245, 158, 11, 0.09);\n  padding: 8px 10px 10px;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.rl-hf-bm-pad {\n  flex: 1;\n  border-radius: 8px;\n  border: 1px solid rgba(34, 197, 94, 0.5);\n  background: rgba(34, 197, 94, 0.11);\n  padding: 8px;\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n  gap: 6px;\n}\n\n.rl-hf-bm-cap {\n  font-family: var(--rl-font-mono);\n  font-size: 9px;\n  font-weight: 700;\n  letter-spacing: 0.06em;\n}\n.rl-hf-bm-cap.is-amber { color: #fbbf24; }\n.rl-hf-bm-cap.is-emerald { color: #4ade80; }\n\n.rl-hf-bm-grid {\n  display: grid;\n  grid-template-columns: 1fr auto 1fr;\n  align-items: center;\n  justify-items: center;\n  gap: 5px;\n}\n\n.rl-hf-bm-val {\n  min-width: 34px;\n  padding: 3px 6px;\n  border-radius: 5px;\n  background: #10131a;\n  border: 1px solid rgba(255, 255, 255, 0.14);\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  color: #f3f5f8;\n  text-align: center;\n}\n\n.rl-hf-bm-val.is-active {\n  border-color: #f02e3f;\n  box-shadow: 0 0 0 2px rgba(225, 29, 46, 0.35);\n  color: #ffffff;\n}\n\n.rl-hf-bm-core {\n  padding: 5px 8px;\n  border-radius: 5px;\n  background: #0d1016;\n  border: 1px solid rgba(56, 189, 248, 0.35);\n  font-family: var(--rl-font-mono);\n  font-size: 10.5px;\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n  color: #38bdf8;\n}\n\n/* Chapter 03: Live A11y Fix & 3-Point Vector */\n.rl-hf-ratio-pill {\n  padding: 2px 6px;\n  border-radius: 5px;\n  font-family: var(--rl-font-mono);\n  font-size: 9.5px;\n  font-weight: 700;\n}\n.rl-hf-ratio-pill.is-fail {\n  background: rgba(239, 68, 68, 0.16);\n  color: #f87171;\n  border: 1px solid rgba(239, 68, 68, 0.35);\n}\n.rl-hf-ratio-pill.is-pass {\n  background: rgba(34, 197, 94, 0.16);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.35);\n}\n\n.rl-hf-a11y-card {\n  flex: 1;\n  border-radius: 9px;\n  background: #ffffff;\n  padding: 14px;\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n  gap: 14px;\n}\n\n.rl-hf-a11y-sample {\n  font-family: var(--rl-font-display);\n  font-size: 16px;\n  font-weight: 700;\n  letter-spacing: -0.02em;\n}\n\n.rl-hf-a11y-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding-top: 10px;\n  border-top: 1px solid rgba(20, 22, 27, 0.1);\n}\n\n.rl-hf-a11y-meta {\n  font-family: var(--rl-font-mono);\n  font-size: 10px;\n  color: #6b7280;\n}\n\n.rl-hf-fix-btn {\n  padding: 4px 10px;\n  border-radius: 6px;\n  background: #e11d2e;\n  color: #ffffff;\n  font-size: 11px;\n  font-weight: 600;\n  transition: background 180ms ease;\n}\n.rl-hf-fix-btn.is-done {\n  background: #15803d;\n}\n\n.rl-hf-mini-tag {\n  padding: 2px 6px;\n  border-radius: 5px;\n  background: rgba(255, 255, 255, 0.08);\n  color: #cbd5e1;\n  font-size: 9.5px;\n}\n\n.rl-hf-draw-stage {\n  position: relative;\n  flex: 1;\n  min-height: 146px;\n  border-radius: 9px;\n  background: #0b0e14;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  overflow: hidden;\n}\n\n#rl-root .rl-hf-draw-svg {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  display: block;\n}\n\n.rl-hf-draw-guide {\n  fill: none;\n  stroke: #94a3b8;\n  stroke-width: 1.2;\n  stroke-dasharray: 4 4;\n}\n\n.rl-hf-draw-curve {\n  fill: none;\n  stroke: #e11d2e;\n  stroke-width: 3.2;\n  stroke-linecap: round;\n}\n\n.rl-hf-draw-head {\n  fill: #e11d2e;\n}\n\n.rl-hf-handle {\n  fill: #ffffff;\n  stroke: #e11d2e;\n  stroke-width: 2;\n}\n.rl-hf-handle.is-mid {\n  fill: #fbbf24;\n  stroke: #11141c;\n}\n\n.rl-hf-canvas-text {\n  position: absolute;\n  left: 16px;\n  top: 16px;\n  font-family: var(--rl-font-display);\n  font-size: 13px;\n  font-weight: 700;\n  color: #ffffff;\n  background: rgba(225, 29, 46, 0.16);\n  border: 1px dashed rgba(225, 29, 46, 0.7);\n  border-radius: 6px;\n  padding: 3px 7px;\n  pointer-events: none;\n}\n\n/* Chapter 04: Magnetic Dock & Handoff */\n.rl-hf-dock-stage {\n  position: relative;\n  overflow: hidden;\n  background:\n    radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 0),\n    #0e1118;\n  background-size: 14px 14px;\n}\n\n.rl-hf-dock-ghost {\n  position: absolute;\n  left: 108px;\n  top: 34px;\n  width: 132px;\n  height: 30px;\n  border-radius: 10px;\n  border: 1.5px dashed rgba(240, 46, 63, 0.85);\n  background: rgba(225, 29, 46, 0.14);\n  backdrop-filter: blur(6px);\n  display: grid;\n  place-items: center;\n  opacity: 0;\n}\n\n.rl-hf-ghost-label {\n  font-family: var(--rl-font-mono);\n  font-size: 8.5px;\n  font-weight: 700;\n  letter-spacing: 0.08em;\n  color: #ff7a86;\n}\n\n.rl-hf-tether {\n  position: absolute;\n  left: 118px;\n  top: 64px;\n  width: 2px;\n  height: 76px;\n  border-left: 1.5px dashed rgba(240, 46, 63, 0.7);\n  transform: rotate(22deg);\n  transform-origin: top left;\n  opacity: 0;\n}\n\n.rl-hf-mini-dock {\n  position: absolute;\n  left: 0;\n  top: 0;\n  width: 132px;\n  height: 30px;\n  border-radius: 10px;\n  background: rgba(24, 28, 38, 0.96);\n  border: 1px solid rgba(255, 255, 255, 0.18);\n  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.55);\n  padding: 0 8px;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.rl-hf-mini-dock.is-dragging {\n  border-color: rgba(240, 46, 63, 0.85);\n  box-shadow: 0 16px 32px rgba(0, 0, 0, 0.65), 0 0 0 2px rgba(225, 29, 46, 0.25);\n}\n\n.rl-hf-dock-brand {\n  width: 14px;\n  height: 14px;\n  border-radius: 4px;\n  background: #e11d2e;\n}\n\n.rl-hf-dock-pill {\n  flex: 1;\n  height: 12px;\n  border-radius: 4px;\n  background: rgba(255, 255, 255, 0.1);\n}\n.rl-hf-dock-pill.is-on {\n  background: rgba(225, 29, 46, 0.45);\n}\n\n.rl-hf-json-body {\n  margin: 0;\n  flex: 1;\n  border-radius: 8px;\n  background: #0b0e14;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  padding: 10px 11px;\n  font-family: var(--rl-font-mono);\n  font-size: 10.5px;\n  line-height: 1.65;\n  color: #cbd5e1;\n  overflow: hidden;\n  white-space: pre-wrap;\n}\n\n/* Transport Bar & Chapter Tabs */\n.rl-tour-transport {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 8px 12px;\n  background: #12151d;\n  border-top: 1px solid rgba(255, 255, 255, 0.08);\n}\n\n.rl-tour-play-btn {\n  padding: 3px 9px;\n  border-radius: 6px;\n  border: 1px solid rgba(255, 255, 255, 0.14);\n  background: rgba(255, 255, 255, 0.06);\n  color: #f3f5f8;\n  font-family: var(--rl-font-mono);\n  font-size: 10.5px;\n  font-weight: 600;\n  cursor: pointer;\n  flex: none;\n}\n.rl-tour-play-btn:hover {\n  background: rgba(255, 255, 255, 0.14);\n}\n\n.rl-tour-scrub-track {\n  flex: 1;\n  height: 6px;\n  border-radius: 999px;\n  background: rgba(255, 255, 255, 0.12);\n  overflow: hidden;\n  cursor: pointer;\n}\n\n.rl-tour-scrub-fill {\n  height: 100%;\n  width: 0%;\n  background: linear-gradient(90deg, #e11d2e, #ff5c6c);\n  border-radius: 999px;\n}\n\n.rl-tour-tabs {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 6px;\n}\n\n.rl-tour-tab {\n  padding: 7px 8px;\n  border-radius: 8px;\n  border: 1px solid var(--rl-border);\n  background: var(--rl-surface);\n  color: var(--rl-text-dim);\n  font-family: var(--rl-font-mono);\n  font-size: 11px;\n  font-weight: 600;\n  cursor: pointer;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  transition: border-color 140ms ease, background 140ms ease, color 140ms ease;\n}\n.rl-tour-tab:hover {\n  color: var(--rl-text);\n  border-color: var(--rl-border-strong);\n}\n.rl-tour-tab.is-active {\n  background: var(--rl-ink-soft);\n  border-color: var(--rl-ink);\n  color: var(--rl-ink);\n}\n\n.rl-tour-copy {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\n\n.rl-tour-title {\n  font-family: var(--rl-font-display);\n  font-size: 18.5px;\n  font-weight: 700;\n  letter-spacing: -0.02em;\n  color: var(--rl-text);\n}\n\n.rl-tour-desc {\n  font-size: 13px;\n  color: var(--rl-text-dim);\n  line-height: 1.52;\n}\n\n.rl-tour-footer {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 8px;\n  padding-top: 6px;\n  border-top: 1px solid var(--rl-border);\n}\n\n.rl-tour-footer-left,\n.rl-tour-footer-right {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.rl-tour-try-btn {\n  border-color: var(--rl-border-strong);\n}\n\n@media (max-width: 680px) {\n  .rl-tour-backdrop {\n    padding: 12px;\n  }\n  .rl-tour-card {\n    padding: 14px;\n    gap: 10px;\n  }\n  .rl-hf-scene {\n    height: auto;\n    min-height: 204px;\n  }\n  .rl-hf-scene-pin {\n    height: 220px;\n  }\n  .rl-hf-mock-card {\n    left: 10px;\n    top: 12px;\n    width: 196px;\n    padding: 10px;\n  }\n  .rl-hf-popover {\n    right: 10px;\n    top: 58px;\n    width: 178px;\n    padding: 8px;\n  }\n  .rl-hf-scene-style,\n  .rl-hf-scene-audit,\n  .rl-hf-scene-handoff {\n    grid-template-columns: 1fr;\n    padding: 10px;\n    gap: 8px;\n  }\n  .rl-hf-draw-stage {\n    min-height: 112px;\n  }\n  .rl-hf-style-left .rl-hf-diff-card,\n  .rl-hf-dock-stage {\n    display: none;\n  }\n  .rl-tour-tabs {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n.rl-toast-stack {\n  position: fixed;\n  top: 18px;\n  left: 50%;\n  transform: translateX(-50%);\n  z-index: 85;\n  pointer-events: none;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 8px;\n}\n\n.rl-toast {\n  pointer-events: auto;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 9px 13px;\n  border-radius: 10px;\n  background: var(--rl-bg-solid);\n  border: 1px solid var(--rl-border-strong);\n  box-shadow: var(--rl-shadow-island);\n  font-size: 12.5px;\n  color: var(--rl-text);\n  animation: rl-enter-up 180ms var(--rl-ease);\n}\n\n.rl-toast-action {\n  padding: 3px 8px;\n  border-radius: 6px;\n  background: var(--rl-ink);\n  color: var(--rl-ink-fg);\n  font-size: 11.5px;\n  font-weight: 600;\n}\n\n/* ============================================================\n   RESPONSIVE & REDUCED MOTION\n   ============================================================ */\n@media (max-width: 680px) {\n  .rl-grip,\n  .rl-divider,\n  .rl-tool-btn .rl-kbd,\n  .rl-tool-btn .rl-btn-text {\n    display: none;\n  }\n\n  .rl-dock {\n    padding: 5px 6px;\n    gap: 4px;\n    max-width: calc(100vw - 16px);\n  }\n\n  .rl-tool-btn {\n    width: 32px;\n    padding: 0;\n  }\n\n  .rl-tool-btn.has-count,\n  .rl-tool-btn.rl-tool-grouped {\n    width: auto;\n    padding: 0 7px;\n  }\n\n  .rl-drawer {\n    top: auto;\n    left: 10px;\n    right: 10px;\n    bottom: 72px;\n    width: auto;\n    max-width: none;\n    height: min(56vh, 460px);\n  }\n\n  .rl-drawer-head {\n    padding: 10px 12px 9px;\n  }\n\n  .rl-drawer-title {\n    font-size: 13.5px;\n  }\n\n  .rl-drawer-tabs {\n    padding: 7px 10px;\n    gap: 4px;\n  }\n\n  .rl-filter-tab {\n    padding: 0 7px;\n    font-size: 11px;\n  }\n\n  .rl-drawer-body {\n    padding: 8px 10px;\n  }\n\n  .rl-card,\n  .rl-card.is-workbench {\n    width: calc(100vw - 20px);\n    left: 10px !important;\n    max-height: calc(100vh - 110px);\n  }\n\n  .rl-draw-wrap[data-dock^=\"top-\"] {\n    top: 10px;\n    left: 10px;\n    right: 10px;\n    transform: none;\n  }\n\n  .rl-draw-wrap[data-dock^=\"bottom-\"] {\n    bottom: 76px;\n    left: 10px;\n    right: 10px;\n    transform: none;\n  }\n\n  .rl-draw-bar {\n    max-width: 100%;\n    flex-wrap: wrap;\n    justify-content: center;\n    gap: 5px;\n    row-gap: 6px;\n    padding: 6px 8px;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #rl-root *,\n  #rl-root *::before,\n  #rl-root *::after {\n    animation-duration: 0.01ms !important;\n    transition-duration: 0.01ms !important;\n  }\n}\n";
  const UI_LOCALES = {"en":{"pickHint":"Click any element to attach a prompt · Esc cancels","adjustHint":"Click an element to adjust · Esc cancels","commentTool":"Comment","commentTitle":"Comment","adjustTool":"Adjust","adjustTitle":"Adjust","composerPlaceholder":"What should change here?","sendTitle":"Save annotation (Enter)","shotOn":"Screenshot attached","composerClose":"Close and cancel the comment","pasteTooLarge":"Image too large (max 4 MB)","pasteRemove":"Remove attached image","charCountHint":"Recommended up to 300 characters","undo":"Undo","pseudoElement":"Element","cssPastedApplied":"{n} adjustments applied","cssPastedIgnored":"{n} values ignored","eyedropper":"Pick a color from the page","eyedropperPickHint":"Sample the color from the capture (approximate) · Esc cancels","eyedropperFail":"Could not capture the page to pick a color","templatesLabel":"Templates","templateAlignDesign":"Align with the design","templateReduceSpacing":"Reduce spacing","templateIncreaseContrast":"Increase contrast","templateFixOverflow":"Fix overflow","templateExplainWhy":"Explain why this is a problem","attachesTo":"attaches to the session chat","savedHint":"Saved. Use Send on the card above the composer to dispatch","saveFailed":"Failed to save: ","editComment":"Edit the comment…","saveEdit":"Save edit","resolved":"Resolve","reopen":"Reopen","del":"Delete","pinStale":"Target not found. The pin is stale. Drag the marker to re-anchor.","ambiguousSelectorWarning":"This selector matches {n} elements on the page.","ambiguousSelectorDetail":"Selector: {selector}","focusMode":"Focus","focusModeExit":"Exit focus","focusModeActive":"Focusing: {label}. Press Esc to exit.","focusModeDismiss":"Dismiss focus mode","duplicatePin":"Duplicate","duplicateHint":"Click an element to duplicate this pin. Press Esc to cancel.","duplicateDone":"Pin duplicated.","pinDimensions":"Dimensions","ancestorTrail":"Click an ancestor to re-anchor","copyCss":"Copy CSS","cssCopied":"CSS copied to clipboard","cssCopyFailed":"Could not copy CSS","copySelector":"Copy selector","selectorCopied":"Selector copied","tokenSuggestions":"Design tokens","a11yTitle":"Accessibility","imgDetails":"Image details","unitToggle":"Toggle px / rem","viewportCustomHint":"200–4000 px","viewportCustomAdd":"Save custom width","viewportCustomInvalid":"Width must be between 200 and 4000 px","dictateTitle":"Dictate the comment","dictateListening":"Listening…","dictateDenied":"Microphone access was denied","dictateError":"Dictation failed","dictateUnsupported":"Dictation is not supported in this browser","tourSkip":"Skip","tourNext":"Next","tourFinish":"Finish","tourComment":"Comment mode: point at any element and write what should change.","tourAdjust":"Adjust mode: edit styles live with undo and redo.","tourDraw":"Draw mode: sketch over the page with brush and eraser.","tourSend":"Send the comment and the pending counter appears here until the agent resolves it.","imgDetailsFormat":"Format","imgDetailsSize":"Natural → rendered","imgDetailsUpscaled":"Served smaller than displayed ({p}% larger)","imgDetailsDownscaled":"Served larger than displayed ({p}% smaller)","imgDetailsAltMissing":"Missing alt attribute","a11yContrast":"Text contrast","a11yAccessibleName":"Accessible name","a11yImgAlt":"Image alt","a11yRole":"Role","a11yTargetSize":"Target size","a11yPass":"Pass","a11yFail":"Fail","a11yWarn":"Warn","a11yUnknown":"Unknown","a11yNotApplicable":"n/a","a11yFixApply":"Apply","a11yFixDiscard":"Discard","a11yFixContrastProposal":"Contrast {before} → {after} (ratio {ratioBefore} → {ratioAfter})","a11yFixAltProposal":"Alt text: {value}","a11yFixApplied":"Fix applied.","a11yFixDiscarded":"Fix discarded.","pinDeleted":"Annotation deleted.","a11yNoAutoFix":"No automatic fix for this check.","a11yFixContrastUnavailable":"This background cannot reach a 4.5:1 contrast ratio. Change the background instead.","auditFixComment":"Accessibility fix (text contrast)","auditFixCommentAlt":"Accessibility fix (image alt text)","groupBtn":"Group","groupHint":"Click elements to group, then press Enter","groupCreated":"Group created","viewportLabel":"Preview width","viewportReset":"Full width","rulerOnTitle":"Ruler on: hold Alt to measure","rulerOffTitle":"Ruler off","rulerAria":"Ruler","rulerAnchorHint":"Hold Alt and hover to measure · C to comment · Esc to clear","rulerMeasureSuffix":"Alt to measure","rulerParent":"Parent","rulerSpacingTitle":"Don't send the spacing","rulerSpacingAria":"Remove spacing","inspectorStates":"States","quality":"Capture quality","qualityDesc":"JPEG quality and maximum size of the crops","qualityLight":"Light","qualityStandard":"Standard","qualityHigh":"High","timeout":"Capture timeout (s)","timeoutDesc":"Seconds before a slow capture falls back to a simplified crop. 0 waits forever.","captureRunning":"Capturing the page…","captureSimplified":"Capturing without images…","captureCancel":"Cancel","captureTimeoutFallback":"The capture took too long; trying without images","captureTimeoutFailed":"The capture did not finish in time","auditCancel":"Cancel","auditPartial":"Partial results; the audit was interrupted","auditLimit":"Audit element limit","auditLimitDesc":"Maximum elements checked by the page audit (50 to 2000)","drawDock":"Drawing dock position","drawDockDesc":"Where the drawing toolbar docks","drawDockLeft":"Left (vertical)","drawDockTop":"Top (horizontal)","drawDockRight":"Right (vertical)","drawDockBottom":"Bottom (above the main dock)","toolbarDock":"Toolbar position","toolbarDockDesc":"Where the main toolbar docks","toolbarHide":"Hide the main toolbar","toolbarHideDesc":"Collapse the toolbar into a small grip","mainToolbarDock":"Toolbar position","mainToolbarDockDesc":"Where the main toolbar docks","mainToolbarDockBottomLeft":"Bottom left","mainToolbarDockBottomCenter":"Bottom center","mainToolbarDockBottomRight":"Bottom right","mainToolbarDockTopLeft":"Top left","mainToolbarDockTopCenter":"Top center","mainToolbarDockTopRight":"Top right","mainToolbarHide":"Hide the main toolbar","mainToolbarHideDesc":"Collapse the toolbar into a small grip","inspectorFilterPlaceholder":"Filter properties","inspectorFilterNoResults":"No properties match this filter","inspectorFilterClear":"Clear the filter","viewPending":"View pending annotations","sendNow":"Send the annotations to the agent now","sendBtn":"Send","discard":"Discard annotations","removePin":"Remove this pin","noComment":"(no comment)","panelClose":"Close (discards the preview)","commentOptional":"Comment (optional when there are adjustments)","cancelBtn":"Cancel","confirmBtn":"✓ Confirm","resetPrefix":"Restore · ","dragHint":"drag to adjust","presets":"presets","linkOn":"Unlink values","linkOff":"Link values","rawHint":"raw value (CSS syntax)","adjustSaved":"Adjustments saved. They attach to your next prompt.","deliveredToast":"Annotations delivered to the agent with your message","secText":"Text","secFill":"Fill","secTypography":"Typography","secSize":"Size & layout","secSpacing":"Spacing","secBorder":"Border","secConstraints":"Constraints & position","secEffects":"Effects","sizeWH":"Width × Height","marginQ":"Margin","paddingQ":"Padding","radiusQ":"Border radius","styleBold":"Bold","styleItalic":"Italic","styleUnderline":"Underline","shadowSX":"Offset X","shadowSY":"Offset Y","shadowBlur":"Blur","shadowSpread":"Spread","shadowColor":"Color","shadowInset":"Inset","tfTX":"Move X","tfTY":"Move Y","tfSX":"Scale X","tfSY":"Scale Y","tfRot":"Rotate","alignL":"L","alignC":"C","alignR":"R","alignJ":"J","prop.color":"Text color","prop.background-color":"Background","prop.opacity":"Opacity","prop.font-family":"Font","prop.font-weight":"Weight","prop.font-style":"Font style","prop.font-size":"Font size","prop.line-height":"Line height","prop.letter-spacing":"Letter spacing","prop.text-align":"Alignment","prop.text-decoration":"Decoration","prop.text-transform":"Case","prop.width":"Width","prop.height":"Height","prop.min-width":"Min width","prop.max-width":"Max width","prop.min-height":"Min height","prop.max-height":"Max height","prop.display":"Display","prop.position":"Position","prop.top":"Top","prop.right":"Right","prop.bottom":"Bottom","prop.left":"Left","prop.z-index":"Layer","prop.flex-direction":"Flex direction","prop.flex-wrap":"Flex wrap","prop.justify-content":"Justify content","prop.align-items":"Align items","prop.align-content":"Align content","prop.gap":"Gap","prop.row-gap":"Row gap","prop.column-gap":"Column gap","prop.overflow":"Overflow","prop.margin-top":"Margin top","prop.margin-right":"Margin right","prop.margin-bottom":"Margin bottom","prop.margin-left":"Margin left","prop.padding-top":"Padding top","prop.padding-right":"Padding right","prop.padding-bottom":"Padding bottom","prop.padding-left":"Padding left","prop.border-width":"Border width","prop.border-style":"Border style","prop.border-color":"Border color","prop.border-radius":"Border radius","prop.box-shadow":"Shadow","prop.transform":"Transform","drawTool":"Draw","drawTitle":"Free canvas","drawHint":"Draw over the page. Esc exits.","drawBrush":"Brush","drawErase":"Erase","drawText":"Text","drawRect":"Rectangle","drawCircle":"Ellipse","drawArrow":"Arrow","drawClear":"Clear drawings","drawExit":"Exit canvas","drawBlack":"Black","drawRed":"Red, for corrections","drawBlue":"Blue, for highlights","drawGreen":"Green","drawShapes":"Shapes","drawLine":"Line","drawStep":"Step","drawUndo":"Undo","drawRedo":"Redo","adjustUndo":"Undo","adjustRedo":"Redo","drawSend":"Add to chat","drawColor":"Color","drawWidth":"Thickness","drawThin":"Thin","drawMedium":"Medium","drawThick":"Thick","drawSentHint":"Added to chat. It follows your next message.","drawShotFail":"Could not capture the screen","drawWhite":"White","eyeTitle":"Show/hide pins","statusTitle":"Live Review active","toolbarMoveTitle":"Move toolbar (drag or click to dock · double-click to reset)","toolbarMoveAria":"Move toolbar","toolbarHiddenTitle":"Show toolbar","toolbarHideTitle":"Hide toolbar","toolbarDockedToast":"Toolbar docked {position}","pendingTitle":"Annotations waiting for your next prompt in the chat","pendingCount":"{n} pending","restoredPins":"Redline: {n} pin(s) restored","a11yAuditPage":"Page accessibility audit","a11yAuditScanned":"Scanned {scanned} elements, {findings} findings","a11yAuditNoIssues":"No accessibility issues found in the scanned elements.","a11yAuditGroupContrast":"Contrast","a11yAuditGroupName":"Accessible name","a11yAuditGroupAlt":"Image alt","a11yAuditGroupRole":"Role","a11yAuditGroupTargetSize":"Target size","a11yAuditGroupOverflow":"Horizontal overflow","a11yAuditIssuesCount":"{n} issues","title":"Point at elements on the page — the agent fixes the code","lang":"Language","langDesc":"Overlay and chat card language. Auto follows this app.","auto":"Auto (follow the app)","theme":"Theme","themeDesc":"How the overlay looks on the page","themeDark":"Dark","themeLight":"Light","themeContrast":"High contrast","hotkeys":"Shortcuts","hotkeyComment":"Comment mode key","hotkeyAdjust":"Adjust mode key","hotkeyDraw":"Draw mode key","capture":"Click here and press a key","duplicateKey":"That shortcut is already used by another mode. Pick a different one.","screenshot":"Screenshot","screenshotDesc":"Attach a cropped screenshot of the marked region with each pin","pad":"Context padding (px)","links":"Project","repo":"GitHub repository","issues":"Report an issue","saveError":"The settings were not saved","notLoaded":"The settings could not be read from the service, so they were not changed","unreachable":"Redline service unreachable","savedNote":"Saved","panelDrag":"Drag to move · double-click to reset","tplTitle":"Comment templates","tplDesc":"One-click messages inserted into the comment composer. Changes apply on save.","tplAdd":"Add template","tplEdit":"Edit","tplRemove":"Remove","tplSave":"Save","tplCancel":"Cancel","tplEmpty":"No custom templates - the built-in ones are used.","tplReset":"Restore defaults","tplPlaceholder":"Template text","tourReplay":"Show the tour again","tourReplayDesc":"The intro tour returns on the next page the overlay injects.","hotkeyHidePins":"Hide pins key","reservedKey":"\"{k}\" is reserved by the browser or the app and never reaches the page.","supportTitle":"Star the project on GitHub","supportMessage":"If the overlay saves you time, a ⭐ on GitHub takes seconds and helps other people find it.","starAction":"Star on GitHub","supportThanks":"Thank you! Every star helps the project reach more people.","supportDismiss":"Dismiss","update.title":"Updates","update.checking":"Checking for updates…","update.current":"You have the latest version.","update.available":"Version {version} is available.","update.installing":"Installing {version}…","update.restart":"Version {version} is installed. Restart the harness to finish.","update.manual":"Version {version} is available. This copy was not installed from npm; update it from Settings → Plugins.","update.failed":"Update check failed: {error}","update.version":"Version {version}","update.check":"Check for updates","update.install":"Update now","update.notes":"Release notes","update.whatsNew":"What's new","whatsNew.title":"What's new in {version}","whatsNew.close":"Close","whatsNew.star":"Enjoying Redline? ","whatsNew.starLink":"Star it on GitHub","whatsNew.starDismiss":"Don't ask again","support.star":"⭐","support.thanks":"Thank you! Every star helps the project reach more people.","alignCenter":"Align center","alignJustify":"Align justify","alignLeft":"Align left","alignRight":"Align right","all":"All","annotationFallback":"Annotation","annotationPinLabel":"Annotation pin","applyFix":"Apply & Pin","attachSpacing":"Box spacing","auditCheckAlt":"Missing image alt","auditCheckContrast":"Low text contrast","auditCheckName":"Missing accessible name","auditCheckOverflow":"Horizontal overflow","auditCheckTargetSize":"Undersized touch target","auditClean":"No issues in this category","auditCleanHint":"All scanned elements passed this check.","auditFixOverflowSummary":"Constrain {excess} overflow ({after})","auditFixPropSummary":"Fix {prop}: {before} → {after}","auditFixTargetSummary":"Resize target {before} → ≥{after}","auditLiveFixComment":"A11y live fix ({check}): {detail}","auditMeasured":"Measured {val}","auditScanningProgress":"Scanning DOM… {p}%","auditTabAlt":"Alt","auditTabOverflow":"Overflow","auditTabTarget":"Target","auditTitle":"A11y & Overflow Audit","back":"Back","borderRadius":"Border & Radius","boxScrubHint":"{prop} — drag left/right to scrub, click to type","cancel":"Cancel","cancelRevert":"Cancel & Revert","capturedPinContextAlt":"Captured pin context","close":"Close","composerTitle":"New Redline Note","confirmPin":"Confirm & Pin","copiedCss":"CSS patch copied","copiedSelector":"Selector copied","cssChangesCount":"{n} CSS change(s)","delete":"Delete","deletedPinToast":"Deleted Pin #{n}","dictate":"Voice dictation","dimensions":"Dimensions","directText":"Text Content","dragDock":"Drag to move toolbar · Double-click to recenter","dragDockBrand":"Redline Atelier · Drag to move","dragDrawDock":"Drag to move draw bar · Double-click to recenter","drawColorAmber":"Amber","drawColorBlue":"Cobalt","drawColorGreen":"Emerald","drawColorPurple":"Violet","drawColorRed":"Vermilion","drawColorWhite":"Chalk","drawDockMoveAria":"Move drawing toolbar","drawSelect":"Select & adjust points","drawStudioAria":"Vector Drawing Studio","drawWidthBold":"Bold","drawWidthMed":"Medium","drawWidthThin":"Thin","duplicate":"Duplicate pin","duplicatedPinToast":"Duplicated as Pin #{n}","editNote":"Edit comment","elevationShadow":"Elevation Shadow","fixAndPin":"Fix & Pin","groupConfirm":"Comment on {n}","groupedElementsCount":"{n} elements grouped","groupNoteTitle":"Group Feedback","hintAdjust":"Click an element to inspect Box Model, Tokens & CSS","hintAudit":"Review contrast, alt text, tap targets & overflow","hintComment":"Click any element to drop a pin · Hold Alt to measure","hintDraw":"Sketch callouts · Hold Shift for 15° snap · Esc to exit","hintGroup":"Select multiple elements, then annotate them together","hintRuler":"Hover elements to inspect Margin, Padding & Flex Gaps","hintViewport":"Preview viewport width active","imgScaleDownscaled":"downscaled","imgScaleUpscaled":"upscaled","imgTelemetryLine":"Natural {nw}×{nh} · Rendered {rw}×{rh}{scale}","inspect":"Inspect","jump":"Jump","layoutFlow":"Layout & Flow","ledgerEmpty":"No pins in this view","ledgerEmptyHint":"Press C to annotate any element or V to record live CSS edits.","ledgerTitle":"Pin Ledger","linkMarginSides":"Link all margin sides","linkPaddingSides":"Link all padding sides","liveFixApplied":"Live fix applied ({prop}) · Pin #{n}","modeAdjust":"Style Workbench","modeAudit":"A11y Audit","modeComment":"Comment","modeDraw":"Draw Studio","modeGroup":"Group","next":"Next","noPropMatches":"No matching CSS properties","note":"Feedback Note","open":"Open","pastedReferenceAlt":"Pasted reference","pause":"Pause","pinAriaLabel":"Pin {n}: {label}","pinKindComment":"comment","pinKindGroup":"group","pinKindStyle":"style","pinNumberLabel":"Pin #{n}","pinSaved":"Pin #{n} sent to agent","pinWord":"Pin","pinsCount":"{n} pins","play":"Play","previewFix":"Preview fix","primaryToolsAria":"Primary Tools","redo":"Redo","removeImage":"Remove image","rescan":"Rescan","reset":"Reset","resolve":"Resolve","resolvedStatus":"Resolved","ruler":"Optical Ruler","save":"Save","scrubMarginHint":"Drag left/right to scrub all margin sides","scrubPaddingHint":"Drag left/right to scrub all padding sides","searchProps":"Filter properties (e.g. padding, radius, shadow)…","sendPin":"Send Pin","sendSketch":"Send Sketch","sketchSent":"Sketch sent to agent","skip":"Skip","spotlight":"Toggle Focus Spotlight","styleAdjustedComment":"Adjusted {n} style property(ies)","styleInspectionNote":"Style inspection note","styleNotePlaceholder":"Optional note for agent…","styleWorkbench":"Style Workbench","surfaceColor":"Color & Tokens","tabLayout":"Layout","tabTypeFx":"Type & FX","tabVisual":"Visual","tfScale":"Scale","themeChanged":"Theme: {name}","themeNameDark":"Obsidian Studio","themeNameHc":"High Contrast AAA","themeNameLight":"Alabaster Paper","tmplContrastLabel":"Fix contrast","tmplContrastText":"Increase text contrast to pass WCAG AA (4.5:1+).","tmplCopyLabel":"Refine copy","tmplCopyText":"Shorten and clarify this copy for quicker scannability.","tmplMobileLabel":"Mobile wrap","tmplMobileText":"Check mobile wrapping and prevent horizontal overflow.","tmplSpacingLabel":"Tighten spacing","tmplSpacingText":"Tighten padding and alignment here to match surrounding rhythm.","toggleOff":"Off","toggleOn":"On","toolAudit":"Page A11y & Overflow Audit","toolbarAria":"Redline Atelier Toolbar","toolGroup":"Multi-element group","toolLedger":"Pin Ledger","toolRuler":"Optical Box-Model Ruler","toolThemeCycle":"Theme: {theme} (click to cycle)","tourAgentHandoff":"AGENT HANDOFF","tourAppliedBadge":"Applied ✓","tourBoxModelStudio":"BOX-MODEL STUDIO","tourCssBeforeAfter":"CSS BEFORE → AFTER","tourDialogLabel":"Redline Atelier Product Tour","tourDomMeta":"DOM + 2x Screenshot","tourDragScrub":"Drag to scrub","tourKicker1":"01 / POINT & ANNOTATE","tourKicker2":"02 / BOX-MODEL STUDIO","tourKicker3":"03 / LIVE A11Y & 3-POINT VECTOR","tourKicker4":"04 / MAGNETIC ISLAND & HANDOFF","tourLiveAudit":"LIVE A11Y AUDIT","tourLiveElement":"LIVE ELEMENT","tourMagneticSnap":"MAGNETIC ISLAND SNAP","tourMockCta":"Upgrade Workspace","tourMockSub":"Unlimited browser redlines & diffs","tourSampleBilling":"Quarterly billing summary","tourSampleCanvasLabel":"Raise contrast AA+","tourSampleNote":"Raise button contrast & radius to 12px","tourSentBadge":"Sent to Agent","tourStart":"Start redlining","tourStep1Desc":"Press C to lock onto live DOM nodes, dictate or type feedback, and stream selector + 2× screenshot context straight to your coding agent.","tourStep1Title":"Point at any element, drop a numbered redline pin","tourStep2Desc":"Press V to open the Style Workbench—drag directly on Margin/Padding fields to scrub pixels in real time and emit exact before/after CSS diffs.","tourStep2Title":"Drag-to-scrub spacing & edit live CSS diffs","tourStep3Desc":"Click Fix & Pin in the Audit Drawer (A) to preview contrast fixes live on the page, or press D for 3-point curved arrows and direct canvas text.","tourStep3Title":"Apply live A11y fixes & sketch directly on canvas","tourStep4Desc":"Drag the floating dock with frosted landing previews to any screen edge, and manage every pin, fix, and vector sketch in the Pin Ledger (L).","tourStep4Title":"Snap the drafting island anywhere, ship clean JSON","tourSyncedBadge":"SYNCED","tourTab1":"01 Pin","tourTab2":"02 Style","tourTab3":"03 Audit & Draw","tourTab4":"04 Dock & Agent","tourTimeline":"Preview timeline","tourTryAudit":"Run A11y Audit (A)","tourTryLedger":"Open Pin Ledger (L)","tourTryPin":"Try Pin Mode (C)","tourTryStyle":"Try Style Workbench (V)","tourVectorText":"3-POINT VECTOR & TEXT","transformFx":"Transform FX","tweakStyle":"Tweak CSS","typography":"Typography","visualBoxModel":"Interactive Box Model","vpDesktop":"Desktop","vpLaptop":"Laptop","vpMobile":"Mobile","vpTablet":"Tablet"},"pt":{"pickHint":"Clique em qualquer elemento para fixar um prompt · Esc cancela","adjustHint":"Clique em um elemento para ajustar · Esc cancela","commentTool":"Comentar","commentTitle":"Comentar","adjustTool":"Ajustar","adjustTitle":"Ajustar","composerPlaceholder":"O que deve mudar aqui?","sendTitle":"Guardar anotação (Enter)","shotOn":"Screenshot anexada","composerClose":"Fechar e cancelar o comentário","pasteTooLarge":"Imagem grande demais (máx. 4 MB)","pasteRemove":"Remover imagem anexada","charCountHint":"Recomendado até 300 caracteres","undo":"Desfazer","pseudoElement":"Elemento","cssPastedApplied":"{n} ajustes aplicados","cssPastedIgnored":"{n} valores ignorados","eyedropper":"Escolher uma cor da página","eyedropperPickHint":"Amostre a cor na captura (aproximada) · Esc cancela","eyedropperFail":"Não foi possível capturar a página para escolher a cor","templatesLabel":"Modelos","templateAlignDesign":"Alinhar com o design","templateReduceSpacing":"Reduzir espaçamento","templateIncreaseContrast":"Aumentar o contraste","templateFixOverflow":"Corrigir overflow","templateExplainWhy":"Explicar por que isto é um problema","attachesTo":"anexa ao chat da sessão","savedHint":"Guardada. Use Enviar no card acima do composer para despachar","saveFailed":"Falha ao guardar: ","editComment":"Editar o comentário…","saveEdit":"Salvar edição","resolved":"✓ Resolvido","reopen":"Reabrir","del":"Excluir","pinStale":"Alvo não encontrado. O pin está obsoleto. Arraste o marcador para reancorar.","ambiguousSelectorWarning":"Este seletor corresponde a {n} elementos na página.","ambiguousSelectorDetail":"Seletor: {selector}","focusMode":"Foco","focusModeExit":"Sair do foco","focusModeActive":"Foco: {label}. Pressione Esc para sair.","focusModeDismiss":"Dispensar modo de foco","duplicatePin":"Duplicar","duplicateHint":"Clique em um elemento para duplicar este pin. Pressione Esc para cancelar.","duplicateDone":"Pin duplicado.","pinDimensions":"Dimensões","ancestorTrail":"Clique em um ancestral para reancorar","copyCss":"Copiar CSS","cssCopied":"CSS copiado para a área de transferência","cssCopyFailed":"Não foi possível copiar o CSS","copySelector":"Copiar seletor","selectorCopied":"Seletor copiado","tokenSuggestions":"Tokens de design","a11yTitle":"Acessibilidade","imgDetails":"Detalhes da imagem","unitToggle":"Alternar px / rem","viewportCustomHint":"200–4000 px","viewportCustomAdd":"Salvar largura própria","viewportCustomInvalid":"A largura deve ficar entre 200 e 4000 px","dictateTitle":"Ditar o comentário","dictateListening":"Ouvindo…","dictateDenied":"O acesso ao microfone foi negado","dictateError":"Falha no ditado","dictateUnsupported":"Este navegador não oferece ditado","tourSkip":"Pular","tourNext":"Próximo","tourFinish":"Concluir","tourComment":"Modo comentário: aponte para qualquer elemento e escreva o que deve mudar.","tourAdjust":"Modo ajuste: edite estilos ao vivo com desfazer e refazer.","tourDraw":"Modo desenho: rabisque sobre a página com pincel e borracha.","tourSend":"Envie o comentário e o contador de pendentes aparece aqui até o agente resolver.","imgDetailsFormat":"Formato","imgDetailsSize":"Natural → renderizado","imgDetailsUpscaled":"Servida menor que o exibido ({p}% maior)","imgDetailsDownscaled":"Servida maior que o exibido ({p}% menor)","imgDetailsAltMissing":"Sem atributo alt","a11yContrast":"Contraste do texto","a11yAccessibleName":"Nome acessível","a11yImgAlt":"Alt da imagem","a11yRole":"Papel","a11yTargetSize":"Tamanho do alvo","a11yPass":"Passa","a11yFail":"Falha","a11yWarn":"Atenção","a11yUnknown":"Desconhecido","a11yNotApplicable":"n/a","a11yFixApply":"Aplicar","a11yFixDiscard":"Descartar","a11yFixContrastProposal":"Contraste {before} → {after} (razão {ratioBefore} → {ratioAfter})","a11yFixAltProposal":"Texto alternativo: {value}","a11yFixApplied":"Correção aplicada.","a11yFixDiscarded":"Correção descartada.","pinDeleted":"Anotação excluída.","a11yNoAutoFix":"Sem correção automática para esta verificação.","a11yFixContrastUnavailable":"Este fundo não atinge uma razão de contraste de 4,5:1. Altere o fundo.","auditFixComment":"Correção de acessibilidade (contraste do texto)","auditFixCommentAlt":"Correção de acessibilidade (texto alternativo da imagem)","groupBtn":"Agrupar","groupHint":"Clique nos elementos para agrupar, depois pressione Enter","groupCreated":"Grupo criado","viewportLabel":"Largura do preview","viewportReset":"Largura total","rulerOnTitle":"Régua ligada: segure Alt para medir","rulerOffTitle":"Régua desligada","rulerAria":"Régua","rulerAnchorHint":"Segure Alt e passe o mouse para medir · C comenta · Esc limpa","rulerMeasureSuffix":"Alt para medir","rulerParent":"Pai","rulerSpacingTitle":"Não enviar o espaçamento","rulerSpacingAria":"Remover espaçamento","inspectorStates":"Estados","quality":"Qualidade da captura","qualityDesc":"Qualidade JPEG e tamanho máximo dos recortes","qualityLight":"Leve","qualityStandard":"Padrão","qualityHigh":"Alta","timeout":"Tempo limite da captura (s)","timeoutDesc":"Segundos antes de uma captura lenta tentar o recorte simplificado. 0 espera para sempre.","captureRunning":"Capturando a página…","captureSimplified":"Capturando sem imagens…","captureCancel":"Cancelar","captureTimeoutFallback":"A captura demorou; tentando sem imagens","captureTimeoutFailed":"A captura não terminou a tempo","auditCancel":"Cancelar","auditPartial":"Resultado parcial; a auditoria foi interrompida","auditLimit":"Limite de elementos auditados","auditLimitDesc":"Máximo de elementos verificados pela auditoria da página (50 a 2000)","drawDock":"Posição da barra de desenho","drawDockDesc":"Onde a barra de desenho fica ancorada","drawDockLeft":"Esquerda (vertical)","drawDockTop":"Topo (horizontal)","drawDockRight":"Direita (vertical)","drawDockBottom":"Embaixo (acima da barra principal)","toolbarDock":"Posição da barra principal","toolbarDockDesc":"Onde a barra principal fica ancorada","toolbarHide":"Ocultar a barra principal","toolbarHideDesc":"Recolher a barra em uma alça pequena","mainToolbarDock":"Posição da barra principal","mainToolbarDockDesc":"Onde a barra principal fica ancorada","mainToolbarDockBottomLeft":"Inferior esquerdo","mainToolbarDockBottomCenter":"Inferior central","mainToolbarDockBottomRight":"Inferior direito","mainToolbarDockTopLeft":"Superior esquerdo","mainToolbarDockTopCenter":"Superior central","mainToolbarDockTopRight":"Superior direito","mainToolbarHide":"Ocultar a barra principal","mainToolbarHideDesc":"Recolher a barra em uma alça pequena","inspectorFilterPlaceholder":"Filtrar propriedades","inspectorFilterNoResults":"Nenhuma propriedade corresponde ao filtro","inspectorFilterClear":"Limpar o filtro","viewPending":"Ver as anotações pendentes","sendNow":"Enviar as anotações ao agente agora","sendBtn":"Enviar","discard":"Descartar anotações","removePin":"Remover este pin","noComment":"(sem comentário)","panelClose":"Fechar (descarta o preview)","commentOptional":"Comentário (opcional quando há ajustes)","cancelBtn":"Cancelar","confirmBtn":"✓ Confirmar","resetPrefix":"Restaurar · ","dragHint":"arraste para ajustar","presets":"predefinições","linkOn":"Desvincular valores","linkOff":"Vincular valores","rawHint":"valor bruto (sintaxe CSS)","adjustSaved":"Ajustes guardados. Anexam ao seu próximo prompt.","deliveredToast":"Anotações entregues ao agente com sua mensagem","secText":"Texto","secFill":"Preenchimento","secTypography":"Tipografia","secSize":"Tamanho e layout","secSpacing":"Espaçamento","secBorder":"Borda","secConstraints":"Restrições e posição","secEffects":"Efeitos","sizeWH":"Largura × Altura","marginQ":"Margem","paddingQ":"Padding","radiusQ":"Raio da borda","styleBold":"Negrito","styleItalic":"Itálico","styleUnderline":"Sublinhado","shadowSX":"Deslocamento X","shadowSY":"Deslocamento Y","shadowBlur":"Desfoque","shadowSpread":"Espalhar","shadowColor":"Cor","shadowInset":"Interna","tfTX":"Deslocar X","tfTY":"Deslocar Y","tfSX":"Escala X","tfSY":"Escala Y","tfRot":"Rotação","alignL":"E","alignC":"C","alignR":"D","alignJ":"J","prop.color":"Cor do texto","prop.background-color":"Cor de fundo","prop.opacity":"Opacidade","prop.font-family":"Fonte","prop.font-weight":"Peso","prop.font-style":"Estilo da fonte","prop.font-size":"Tamanho da fonte","prop.line-height":"Altura da linha","prop.letter-spacing":"Entre letras","prop.text-align":"Alinhamento","prop.text-decoration":"Decoração","prop.text-transform":"Maiúsculas","prop.width":"Largura","prop.height":"Altura","prop.min-width":"Largura mín.","prop.max-width":"Largura máx.","prop.min-height":"Altura mín.","prop.max-height":"Altura máx.","prop.display":"Display","prop.position":"Posição","prop.top":"Topo","prop.right":"Direita","prop.bottom":"Baixo","prop.left":"Esquerda","prop.z-index":"Camada","prop.flex-direction":"Direção do flex","prop.flex-wrap":"Quebra do flex","prop.justify-content":"Justificar","prop.align-items":"Alinhar itens","prop.align-content":"Alinhar conteúdo","prop.gap":"Espaço","prop.row-gap":"Entre linhas","prop.column-gap":"Entre colunas","prop.overflow":"Overflow","prop.margin-top":"Margem topo","prop.margin-right":"Margem direita","prop.margin-bottom":"Margem baixo","prop.margin-left":"Margem esquerda","prop.padding-top":"Padding topo","prop.padding-right":"Padding direita","prop.padding-bottom":"Padding baixo","prop.padding-left":"Padding esquerda","prop.border-width":"Espessura da borda","prop.border-style":"Estilo da borda","prop.border-color":"Cor da borda","prop.border-radius":"Raio da borda","prop.box-shadow":"Sombra","prop.transform":"Transformação","drawTool":"Desenhar","drawTitle":"Canvas livre","drawHint":"Desenhe sobre a página. Esc sai.","drawBrush":"Pincel","drawErase":"Apagar","drawText":"Texto","drawRect":"Retângulo","drawCircle":"Elipse","drawArrow":"Seta","drawClear":"Limpar desenhos","drawExit":"Sair do canvas","drawBlack":"Preto","drawRed":"Vermelho, para correções","drawBlue":"Azul, para destaques","drawGreen":"Verde","drawShapes":"Formas","drawLine":"Linha","drawStep":"Passo","drawUndo":"Desfazer","drawRedo":"Refazer","adjustUndo":"Desfazer","adjustRedo":"Refazer","drawSend":"Adicionar ao chat","drawColor":"Cor","drawWidth":"Espessura","drawThin":"Fina","drawMedium":"Média","drawThick":"Grossa","drawSentHint":"Adicionado ao chat. Segue com a sua próxima mensagem.","drawShotFail":"Não foi possível capturar a tela","drawWhite":"Branco","eyeTitle":"Mostrar/ocultar pins","statusTitle":"Live Review ativo","toolbarMoveTitle":"Mover a barra (arraste ou clique para ancorar · duplo clique para restaurar)","toolbarMoveAria":"Mover a barra","toolbarHiddenTitle":"Mostrar a barra","toolbarHideTitle":"Ocultar a barra","toolbarDockedToast":"Barra ancorada: {position}","pendingTitle":"Anotações aguardando seu próximo prompt no chat","pendingCount":"{n} pendente(s)","restoredPins":"Redline: {n} pin(s) restaurado(s)","a11yAuditPage":"Auditoria de acessibilidade da página","a11yAuditScanned":"Analisados {scanned} elementos, {findings} problemas","a11yAuditNoIssues":"Nenhum problema de acessibilidade encontrado nos elementos analisados.","a11yAuditGroupContrast":"Contraste","a11yAuditGroupName":"Nome acessível","a11yAuditGroupAlt":"Texto alternativo da imagem","a11yAuditGroupRole":"Função","a11yAuditGroupTargetSize":"Tamanho do alvo","a11yAuditGroupOverflow":"Transbordo horizontal","a11yAuditIssuesCount":"{n} problemas","title":"Aponte para elementos da página — o agente corrige o código","lang":"Idioma","langDesc":"Idioma do overlay e do card no chat. Auto segue este aplicativo.","auto":"Automático (segue o app)","theme":"Tema","themeDesc":"Como o overlay fica na página","themeDark":"Escuro","themeLight":"Claro","themeContrast":"Alto contraste","hotkeys":"Atalhos","hotkeyComment":"Tecla do modo comentário","hotkeyAdjust":"Tecla do modo ajuste","hotkeyDraw":"Tecla do modo desenho","capture":"Clique aqui e pressione uma tecla","duplicateKey":"Esse atalho já é usado por outro modo. Escolha outro.","screenshot":"Screenshot","screenshotDesc":"Anexa um recorte da região marcada a cada pin","pad":"Margem de contexto (px)","links":"Projeto","repo":"Repositório no GitHub","issues":"Reportar um problema","saveError":"As configurações não foram salvas","notLoaded":"As configurações não puderam ser lidas do serviço, então não foram alteradas","unreachable":"Serviço do Redline inacessível","savedNote":"Salvo","panelDrag":"Arraste para mover · duplo clique para voltar ao padrão","tplTitle":"Modelos de comentário","tplDesc":"Mensagens inseridas com um clique no compositor. As alterações valem após salvar.","tplAdd":"Adicionar modelo","tplEdit":"Editar","tplRemove":"Remover","tplSave":"Salvar","tplCancel":"Cancelar","tplEmpty":"Nenhum modelo personalizado - os padrão são usados.","tplReset":"Restaurar padrão","tplPlaceholder":"Texto do modelo","tourReplay":"Ver o tour novamente","tourReplayDesc":"O tour volta na próxima página em que o overlay for injetado.","hotkeyHidePins":"Tecla de ocultar pins","reservedKey":"\"{k}\" é reservado pelo navegador ou pelo app e nunca chega à página.","supportTitle":"Dar estrela ao projeto no GitHub","supportMessage":"Se o overlay te poupa tempo, uma ⭐ no GitHub leva segundos e ajuda outras pessoas a encontrá-lo.","starAction":"Dar uma estrela","supportThanks":"Obrigado! Cada estrela ajuda o projeto a chegar em mais pessoas.","supportDismiss":"Dispensar","update.title":"Atualizações","update.checking":"Verificando atualizações…","update.current":"Você já tem a versão mais recente.","update.available":"A versão {version} está disponível.","update.installing":"Instalando {version}…","update.restart":"A versão {version} está instalada. Reinicie o harness para concluir.","update.manual":"A versão {version} está disponível. Esta cópia não foi instalada pelo npm; atualize em Settings → Plugins.","update.failed":"Falha ao verificar atualizações: {error}","update.version":"Versão {version}","update.check":"Verificar atualizações","update.install":"Atualizar agora","update.notes":"Notas da versão","update.whatsNew":"Novidades","whatsNew.title":"Novidades da versão {version}","whatsNew.close":"Fechar","whatsNew.star":"Gostando do Redline? ","whatsNew.starLink":"Deixe uma estrela no GitHub","whatsNew.starDismiss":"Não perguntar novamente","support.star":"⭐","support.thanks":"Obrigado! Cada estrela ajuda o projeto a chegar em mais pessoas.","alignCenter":"Alinhar ao centro","alignJustify":"Justificar","alignLeft":"Alinhar à esquerda","alignRight":"Alinhar à direita","all":"Todos","annotationFallback":"Anotação","annotationPinLabel":"Pin de anotação","applyFix":"Aplicar e fixar","attachSpacing":"Espaçamento da caixa","auditCheckAlt":"Texto alt ausente na imagem","auditCheckContrast":"Contraste de texto baixo","auditCheckName":"Nome acessível ausente","auditCheckOverflow":"Overflow horizontal","auditCheckTargetSize":"Alvo de toque pequeno demais","auditClean":"Nenhum problema nesta categoria","auditCleanHint":"Todos os elementos analisados passaram nesta verificação.","auditFixOverflowSummary":"Conter overflow de {excess} ({after})","auditFixPropSummary":"Corrigir {prop}: {before} → {after}","auditFixTargetSummary":"Redimensionar alvo {before} → ≥{after}","auditLiveFixComment":"Correção ao vivo de A11y ({check}): {detail}","auditMeasured":"Medido {val}","auditScanningProgress":"Analisando DOM… {p}%","auditTabAlt":"Alt","auditTabOverflow":"Overflow","auditTabTarget":"Alvo","auditTitle":"Auditoria de A11y e Overflow","back":"Voltar","borderRadius":"Borda e Raio","boxScrubHint":"{prop} — arraste para a esquerda/direita para ajustar ou clique para digitar","cancel":"Cancelar","cancelRevert":"Cancelar e reverter","capturedPinContextAlt":"Contexto capturado do pin","close":"Fechar","composerTitle":"Nova nota Redline","confirmPin":"Confirmar e fixar","copiedCss":"Patch CSS copiado","copiedSelector":"Seletor copiado","cssChangesCount":"{n} alteração(ões) de CSS","delete":"Excluir","deletedPinToast":"Pin #{n} excluído","dictate":"Ditado por voz","dimensions":"Dimensões","directText":"Conteúdo de texto","dragDock":"Arraste para mover a barra · Duplo clique para centralizar","dragDockBrand":"Redline Atelier · Arraste para mover","dragDrawDock":"Arraste para mover a barra de desenho · Duplo clique para centralizar","drawColorAmber":"Âmbar","drawColorBlue":"Cobalto","drawColorGreen":"Esmeralda","drawColorPurple":"Violeta","drawColorRed":"Vermelhão","drawColorWhite":"Giz","drawDockMoveAria":"Mover barra de desenho","drawSelect":"Selecionar e ajustar pontos","drawStudioAria":"Estúdio de desenho vetorial","drawWidthBold":"Grossa","drawWidthMed":"Média","drawWidthThin":"Fina","duplicate":"Duplicar pin","duplicatedPinToast":"Duplicado como Pin #{n}","editNote":"Editar comentário","elevationShadow":"Sombra e elevação","fixAndPin":"Corrigir e fixar","groupConfirm":"Comentar em {n}","groupedElementsCount":"{n} elementos agrupados","groupNoteTitle":"Feedback em grupo","hintAdjust":"Clique em um elemento para inspecionar Box Model, Tokens e CSS","hintAudit":"Revise contraste, texto alt, alvos de toque e overflow","hintComment":"Clique em qualquer elemento para fixar um pin · Segure Alt para medir","hintDraw":"Rabiscos vetoriais · Segure Shift para ângulo de 15° · Esc sai","hintGroup":"Selecione vários elementos e anote todos juntos","hintRuler":"Passe o mouse para inspecionar Margin, Padding e Flex Gaps","hintViewport":"Largura de preview ativa","imgScaleDownscaled":"reduzida","imgScaleUpscaled":"ampliada","imgTelemetryLine":"Natural {nw}×{nh} · Renderizada {rw}×{rh}{scale}","inspect":"Inspecionar","jump":"Ir até","layoutFlow":"Layout e fluxo","ledgerEmpty":"Nenhum pin nesta visualização","ledgerEmptyHint":"Pressione C para anotar um elemento ou V para gravar edições de CSS ao vivo.","ledgerTitle":"Registro de pins","linkMarginSides":"Vincular todos os lados da margem","linkPaddingSides":"Vincular todos os lados do padding","liveFixApplied":"Correção ao vivo aplicada ({prop}) · Pin #{n}","modeAdjust":"Bancada de estilos","modeAudit":"Auditoria A11y","modeComment":"Comentar","modeDraw":"Estúdio de desenho","modeGroup":"Agrupar","next":"Próximo","noPropMatches":"Nenhuma propriedade CSS encontrada","note":"Nota de feedback","open":"Abertos","pastedReferenceAlt":"Referência colada","pause":"Pausar","pinAriaLabel":"Pin {n}: {label}","pinKindComment":"comentário","pinKindGroup":"grupo","pinKindStyle":"estilo","pinNumberLabel":"Pin #{n}","pinSaved":"Pin #{n} enviado ao agente","pinWord":"Pin","pinsCount":"{n} pins","play":"Reproduzir","previewFix":"Pré-visualizar correção","primaryToolsAria":"Ferramentas principais","redo":"Refazer","removeImage":"Remover imagem","rescan":"Reanalisar","reset":"Restaurar","resolve":"Resolver","resolvedStatus":"Resolvido","ruler":"Régua óptica","save":"Salvar","scrubMarginHint":"Arraste para a esquerda/direita para ajustar todas as margens","scrubPaddingHint":"Arraste para a esquerda/direita para ajustar todos os paddings","searchProps":"Filtrar propriedades (ex: padding, radius, shadow)…","sendPin":"Enviar pin","sendSketch":"Enviar rascunho","sketchSent":"Rascunho enviado ao agente","skip":"Pular","spotlight":"Alternar destaque de foco","styleAdjustedComment":"{n} propriedade(s) de estilo ajustada(s)","styleInspectionNote":"Nota de inspeção de estilo","styleNotePlaceholder":"Nota opcional para o agente…","styleWorkbench":"Bancada de estilos","surfaceColor":"Cores e tokens","tabLayout":"Layout","tabTypeFx":"Tipo e FX","tabVisual":"Visual","tfScale":"Escala","themeChanged":"Tema: {name}","themeNameDark":"Obsidian Studio","themeNameHc":"Alto Contraste AAA","themeNameLight":"Alabaster Paper","tmplContrastLabel":"Corrigir contraste","tmplContrastText":"Aumentar o contraste do texto para passar em WCAG AA (4.5:1+).","tmplCopyLabel":"Refinar texto","tmplCopyText":"Encurtar e esclarecer este texto para facilitar a leitura rápida.","tmplMobileLabel":"Quebra mobile","tmplMobileText":"Verificar quebra de linha no mobile e evitar overflow horizontal.","tmplSpacingLabel":"Ajustar espaçamento","tmplSpacingText":"Ajustar o padding e o alinhamento aqui para combinar com o ritmo ao redor.","toggleOff":"Desligado","toggleOn":"Ligado","toolAudit":"Auditoria de A11y e Overflow da página","toolbarAria":"Barra de ferramentas Redline Atelier","toolGroup":"Grupo de múltiplos elementos","toolLedger":"Registro de pins","toolRuler":"Régua óptica de Box-Model","toolThemeCycle":"Tema: {theme} (clique para alternar)","tourAgentHandoff":"ENTREGA AO AGENTE","tourAppliedBadge":"Aplicado ✓","tourBoxModelStudio":"ESTÚDIO BOX-MODEL","tourCssBeforeAfter":"CSS ANTES → DEPOIS","tourDialogLabel":"Tour do produto Redline Atelier","tourDomMeta":"DOM + Screenshot 2x","tourDragScrub":"Arraste para ajustar","tourKicker1":"01 / APONTE E ANOTE","tourKicker2":"02 / ESTÚDIO BOX-MODEL","tourKicker3":"03 / A11Y AO VIVO E VETOR 3 PONTOS","tourKicker4":"04 / ILHA MAGNÉTICA E ENTREGA","tourLiveAudit":"AUDITORIA A11Y AO VIVO","tourLiveElement":"ELEMENTO AO VIVO","tourMagneticSnap":"ENCAIXE MAGNÉTICO","tourMockCta":"Atualizar plano","tourMockSub":"Redlines e diffs ilimitados no navegador","tourSampleBilling":"Resumo de faturamento trimestral","tourSampleCanvasLabel":"Elevar contraste AA+","tourSampleNote":"Aumentar contraste do botão e raio para 12px","tourSentBadge":"Enviado ao agente","tourStart":"Começar a revisar","tourStep1Desc":"Pressione C para mirar elementos reais do DOM, dite ou digite o feedback e envie seletor + captura 2× direto para seu agente de código.","tourStep1Title":"Aponte para qualquer elemento e solte um pin numerado","tourStep2Desc":"Pressione V para abrir a Bancada de Estilos — arraste diretamente sobre Margin/Padding para ajustar pixels em tempo real e gerar diffs CSS exatos.","tourStep2Title":"Arraste para ajustar espaçamentos e edite diffs CSS ao vivo","tourStep3Desc":"Clique em Corrigir e fixar na Auditoria (A) para aplicar contraste ao vivo na página, ou pressione D para setas curvas de 3 pontos e texto direto no canvas.","tourStep3Title":"Aplique correções de A11y ao vivo e desenhe no canvas","tourStep4Desc":"Arraste a barra flutuante com preview fosco para qualquer borda da tela e gerencie cada pin, correção e rascunho no Registro de Pins (L).","tourStep4Title":"Encaixe a ilha onde quiser e envie JSON limpo","tourSyncedBadge":"SINCRONIZADO","tourTab1":"01 Pin","tourTab2":"02 Estilo","tourTab3":"03 A11y e Desenho","tourTab4":"04 Barra e Agente","tourTimeline":"Linha do tempo do preview","tourTryAudit":"Abrir Auditoria A11y (A)","tourTryLedger":"Abrir Registro de Pins (L)","tourTryPin":"Testar Modo Pin (C)","tourTryStyle":"Testar Bancada de Estilos (V)","tourVectorText":"VETOR 3 PONTOS E TEXTO","transformFx":"Transformações FX","tweakStyle":"Ajustar CSS","typography":"Tipografia","visualBoxModel":"Box Model interativo","vpDesktop":"Desktop","vpLaptop":"Notebook","vpMobile":"Celular","vpTablet":"Tablet"},"es":{"pickHint":"Haz clic en cualquier elemento para adjuntar un prompt · Esc cancela","adjustHint":"Haz clic en un elemento para ajustar · Esc cancela","commentTool":"Comentar","commentTitle":"Comentar","adjustTool":"Ajustar","adjustTitle":"Ajustar","composerPlaceholder":"¿Qué debería cambiar aquí?","sendTitle":"Guardar anotación (Enter)","shotOn":"Captura adjunta","composerClose":"Cerrar y cancelar el comentario","pasteTooLarge":"Imagen demasiado grande (máx. 4 MB)","pasteRemove":"Quitar imagen adjunta","charCountHint":"Se recomiendan hasta 300 caracteres","undo":"Deshacer","pseudoElement":"Elemento","cssPastedApplied":"{n} ajustes aplicados","cssPastedIgnored":"{n} valores ignorados","eyedropper":"Elegir un color de la página","eyedropperPickHint":"Toma una muestra de color de la captura (aprox.) · Esc cancela","eyedropperFail":"No se pudo capturar la página para elegir un color","templatesLabel":"Plantillas","templateAlignDesign":"Alinear con el diseño","templateReduceSpacing":"Reducir espaciado","templateIncreaseContrast":"Aumentar contraste","templateFixOverflow":"Corregir desbordamiento","templateExplainWhy":"Explicar por qué esto es un problema","attachesTo":"se adjunta al chat de la sesión","savedHint":"Guardado. Usa Enviar en la tarjeta encima del compositor para despachar","saveFailed":"Error al guardar: ","editComment":"Editar el comentario…","saveEdit":"Guardar edición","resolved":"Resolver","reopen":"Reabrir","del":"Eliminar","pinStale":"Objetivo no encontrado. El pin está obsoleto. Arrastra el marcador para reanclarlo.","ambiguousSelectorWarning":"Este selector coincide con {n} elementos en la página.","ambiguousSelectorDetail":"Selector: {selector}","focusMode":"Enfoque","focusModeExit":"Salir del enfoque","focusModeActive":"Enfocando: {label}. Pulsa Esc para salir.","focusModeDismiss":"Cerrar modo de enfoque","duplicatePin":"Duplicar","duplicateHint":"Haz clic en un elemento para duplicar este pin. Pulsa Esc para cancelar.","duplicateDone":"Pin duplicado.","pinDimensions":"Dimensiones","ancestorTrail":"Haz clic en un ancestro para reanclar","copyCss":"Copiar CSS","cssCopied":"CSS copiado al portapapeles","cssCopyFailed":"No se pudo copiar el CSS","copySelector":"Copiar selector","selectorCopied":"Selector copiado","tokenSuggestions":"Tokens de diseño","a11yTitle":"Accesibilidad","imgDetails":"Detalles de la imagen","unitToggle":"Alternar px / rem","viewportCustomHint":"200–4000 px","viewportCustomAdd":"Guardar ancho personalizado","viewportCustomInvalid":"El ancho debe estar entre 200 y 4000 px","dictateTitle":"Dictar el comentario","dictateListening":"Escuchando…","dictateDenied":"Se denegó el acceso al micrófono","dictateError":"Error en el dictado","dictateUnsupported":"El dictado no es compatible con este navegador","tourSkip":"Omitir","tourNext":"Siguiente","tourFinish":"Finalizar","tourComment":"Modo comentario: apunta a cualquier elemento y escribe qué debe cambiar.","tourAdjust":"Modo ajuste: edita estilos en vivo con deshacer y rehacer.","tourDraw":"Modo dibujo: dibuja sobre la página con pincel y borrador.","tourSend":"Envía el comentario y el contador de pendientes aparecerá aquí hasta que el agente lo resuelva.","imgDetailsFormat":"Formato","imgDetailsSize":"Natural → renderizado","imgDetailsUpscaled":"Servida más pequeña que lo mostrado ({p}% más grande)","imgDetailsDownscaled":"Servida más grande que lo mostrado ({p}% más pequeña)","imgDetailsAltMissing":"Falta el atributo alt","a11yContrast":"Contraste de texto","a11yAccessibleName":"Nombre accesible","a11yImgAlt":"Alt de imagen","a11yRole":"Rol","a11yTargetSize":"Tamaño del objetivo","a11yPass":"Correcto","a11yFail":"Error","a11yWarn":"Aviso","a11yUnknown":"Desconocido","a11yNotApplicable":"n/d","a11yFixApply":"Aplicar","a11yFixDiscard":"Descartar","a11yFixContrastProposal":"Contraste {before} → {after} (relación {ratioBefore} → {ratioAfter})","a11yFixAltProposal":"Texto alternativo: {value}","a11yFixApplied":"Corrección aplicada.","a11yFixDiscarded":"Corrección descartada.","pinDeleted":"Anotación eliminada.","a11yNoAutoFix":"No hay corrección automática para esta comprobación.","a11yFixContrastUnavailable":"Este fondo no puede alcanzar un contraste de 4.5:1. Cambia el fondo.","auditFixComment":"Corrección de accesibilidad (contraste de texto)","auditFixCommentAlt":"Corrección de accesibilidad (texto alt de imagen)","groupBtn":"Agrupar","groupHint":"Haz clic en los elementos para agrupar y pulsa Enter","groupCreated":"Grupo creado","viewportLabel":"Ancho de vista previa","viewportReset":"Ancho completo","rulerOnTitle":"Regla activada: mantén Alt para medir","rulerOffTitle":"Regla desactivada","rulerAria":"Regla","rulerAnchorHint":"Mantén Alt y pasa el cursor para medir · C comenta · Esc limpia","rulerMeasureSuffix":"Alt para medir","rulerParent":"Padre","rulerSpacingTitle":"No enviar el espaciado","rulerSpacingAria":"Quitar espaciado","inspectorStates":"Estados","quality":"Calidad de captura","qualityDesc":"Calidad JPEG y tamaño máximo de los recortes","qualityLight":"Ligera","qualityStandard":"Estándar","qualityHigh":"Alta","timeout":"Tiempo límite de captura (s)","timeoutDesc":"Segundos antes de que una captura lenta use recorte simplificado. 0 espera sin límite.","captureRunning":"Capturando la página…","captureSimplified":"Capturando sin imágenes…","captureCancel":"Cancelar","captureTimeoutFallback":"La captura tardó demasiado; probando sin imágenes","captureTimeoutFailed":"La captura no terminó a tiempo","auditCancel":"Cancelar","auditPartial":"Resultados parciales; la auditoría fue interrumpida","auditLimit":"Límite de elementos auditados","auditLimitDesc":"Máximo de elementos comprobados por la auditoría de página (50 a 2000)","drawDock":"Posición de la barra de dibujo","drawDockDesc":"Dónde se acopla la barra de herramientas de dibujo","drawDockLeft":"Izquierda (vertical)","drawDockTop":"Arriba (horizontal)","drawDockRight":"Derecha (vertical)","drawDockBottom":"Abajo (encima de la barra principal)","toolbarDock":"Posición de la barra principal","toolbarDockDesc":"Dónde se acopla la barra de herramientas principal","toolbarHide":"Ocultar barra principal","toolbarHideDesc":"Contraer la barra en una pequeña pestaña","mainToolbarDock":"Posición de la barra principal","mainToolbarDockDesc":"Dónde se acopla la barra de herramientas principal","mainToolbarDockBottomLeft":"Inferior izquierda","mainToolbarDockBottomCenter":"Inferior centro","mainToolbarDockBottomRight":"Inferior derecha","mainToolbarDockTopLeft":"Superior izquierda","mainToolbarDockTopCenter":"Superior centro","mainToolbarDockTopRight":"Superior derecha","mainToolbarHide":"Ocultar barra principal","mainToolbarHideDesc":"Contraer la barra en una pequeña pestaña","inspectorFilterPlaceholder":"Filtrar propiedades","inspectorFilterNoResults":"Ninguna propiedad coincide con este filtro","inspectorFilterClear":"Limpiar filtro","viewPending":"Ver anotaciones pendientes","sendNow":"Enviar anotaciones al agente ahora","sendBtn":"Enviar","discard":"Descartar anotaciones","removePin":"Quitar este pin","noComment":"(sin comentario)","panelClose":"Cerrar (descarta la vista previa)","commentOptional":"Comentario (opcional cuando hay ajustes)","cancelBtn":"Cancelar","confirmBtn":"✓ Confirmar","resetPrefix":"Restaurar · ","dragHint":"arrastra para ajustar","presets":"preajustes","linkOn":"Desvincular valores","linkOff":"Vincular valores","rawHint":"valor bruto (sintaxis CSS)","adjustSaved":"Ajustes guardados. Se adjuntan a tu próximo prompt.","deliveredToast":"Anotaciones enviadas al agente con tu mensaje","secText":"Texto","secFill":"Relleno","secTypography":"Tipografía","secSize":"Tamaño y diseño","secSpacing":"Espaciado","secBorder":"Borde","secConstraints":"Restricciones y posición","secEffects":"Efectos","sizeWH":"Ancho × Alto","marginQ":"Margen","paddingQ":"Relleno interior","radiusQ":"Radio de borde","styleBold":"Negrita","styleItalic":"Cursiva","styleUnderline":"Subrayado","shadowSX":"Desplazamiento X","shadowSY":"Desplazamiento Y","shadowBlur":"Desenfoque","shadowSpread":"Expansión","shadowColor":"Color","shadowInset":"Interior","tfTX":"Mover X","tfTY":"Mover Y","tfSX":"Escala X","tfSY":"Escala Y","tfRot":"Rotar","alignL":"I","alignC":"C","alignR":"D","alignJ":"J","prop.color":"Color del texto","prop.background-color":"Fondo","prop.opacity":"Opacidad","prop.font-family":"Fuente","prop.font-weight":"Peso","prop.font-style":"Estilo de fuente","prop.font-size":"Tamaño de fuente","prop.line-height":"Altura de línea","prop.letter-spacing":"Espaciado entre letras","prop.text-align":"Alineación","prop.text-decoration":"Decoración","prop.text-transform":"Mayúsculas","prop.width":"Ancho","prop.height":"Alto","prop.min-width":"Ancho mín.","prop.max-width":"Ancho máx.","prop.min-height":"Alto mín.","prop.max-height":"Alto máx.","prop.display":"Visualización","prop.position":"Posición","prop.top":"Arriba","prop.right":"Derecha","prop.bottom":"Abajo","prop.left":"Izquierda","prop.z-index":"Capa","prop.flex-direction":"Dirección flex","prop.flex-wrap":"Ajuste flex","prop.justify-content":"Justificar contenido","prop.align-items":"Alinear elementos","prop.align-content":"Alinear contenido","prop.gap":"Separación","prop.row-gap":"Separación de filas","prop.column-gap":"Separación de columnas","prop.overflow":"Desbordamiento","prop.margin-top":"Margen superior","prop.margin-right":"Margen derecho","prop.margin-bottom":"Margen inferior","prop.margin-left":"Margen izquierdo","prop.padding-top":"Padding superior","prop.padding-right":"Padding derecho","prop.padding-bottom":"Padding inferior","prop.padding-left":"Padding izquierdo","prop.border-width":"Grosor de borde","prop.border-style":"Estilo de borde","prop.border-color":"Color de borde","prop.border-radius":"Radio de borde","prop.box-shadow":"Sombra","prop.transform":"Transformación","drawTool":"Dibujar","drawTitle":"Lienzo libre","drawHint":"Dibuja sobre la página. Esc para salir.","drawBrush":"Pincel","drawErase":"Borrar","drawText":"Texto","drawRect":"Rectángulo","drawCircle":"Elipse","drawArrow":"Flecha","drawClear":"Borrar dibujos","drawExit":"Salir del lienzo","drawBlack":"Negro","drawRed":"Rojo, para correcciones","drawBlue":"Azul, para destacar","drawGreen":"Verde","drawShapes":"Formas","drawLine":"Línea","drawStep":"Paso","drawUndo":"Deshacer","drawRedo":"Rehacer","adjustUndo":"Deshacer","adjustRedo":"Rehacer","drawSend":"Añadir al chat","drawColor":"Color","drawWidth":"Grosor","drawThin":"Fino","drawMedium":"Medio","drawThick":"Grueso","drawSentHint":"Añadido al chat. Se enviará con tu próximo mensaje.","drawShotFail":"No se pudo capturar la pantalla","drawWhite":"Blanco","eyeTitle":"Mostrar/ocultar pines","statusTitle":"Live Review activo","toolbarMoveTitle":"Mover barra (arrastra o haz clic para acoplar · doble clic para restablecer)","toolbarMoveAria":"Mover barra","toolbarHiddenTitle":"Mostrar barra","toolbarHideTitle":"Ocultar barra","toolbarDockedToast":"Barra acoplada: {position}","pendingTitle":"Anotaciones esperando tu próximo prompt en el chat","pendingCount":"{n} pendiente(s)","restoredPins":"Redline: {n} pin(es) restaurado(s)","a11yAuditPage":"Auditoría de accesibilidad de la página","a11yAuditScanned":"Analizados {scanned} elementos, {findings} hallazgos","a11yAuditNoIssues":"No se encontraron problemas de accesibilidad en los elementos analizados.","a11yAuditGroupContrast":"Contraste","a11yAuditGroupName":"Nombre accesible","a11yAuditGroupAlt":"Alt de imagen","a11yAuditGroupRole":"Rol","a11yAuditGroupTargetSize":"Tamaño del objetivo","a11yAuditGroupOverflow":"Desbordamiento horizontal","a11yAuditIssuesCount":"{n} problemas","title":"Apunta a elementos de la página — el agente corrige el código","lang":"Idioma","langDesc":"Idioma del overlay y de la tarjeta en el chat. Automático sigue a la app.","auto":"Automático (seguir la app)","theme":"Tema","themeDesc":"Apariencia del overlay en la página","themeDark":"Oscuro","themeLight":"Claro","themeContrast":"Alto contraste","hotkeys":"Atajos","hotkeyComment":"Tecla del modo comentario","hotkeyAdjust":"Tecla del modo ajuste","hotkeyDraw":"Tecla del modo dibujo","capture":"Haz clic aquí y pulsa una tecla","duplicateKey":"Ese atajo ya está usado por otro modo. Elige otro.","screenshot":"Captura de pantalla","screenshotDesc":"Adjunta una captura recortada de la región marcada con cada pin","pad":"Margen de contexto (px)","links":"Proyecto","repo":"Repositorio en GitHub","issues":"Informar de un problema","saveError":"No se guardaron los ajustes","notLoaded":"No se pudieron leer los ajustes del servicio, así que no se modificaron","unreachable":"Servicio Redline inaccesible","savedNote":"Guardado","panelDrag":"Arrastra para mover · doble clic para restablecer","tplTitle":"Plantillas de comentario","tplDesc":"Mensajes en un clic para el compositor. Los cambios se aplican al guardar.","tplAdd":"Añadir plantilla","tplEdit":"Editar","tplRemove":"Quitar","tplSave":"Guardar","tplCancel":"Cancelar","tplEmpty":"Sin plantillas personalizadas: se usan las integradas.","tplReset":"Restaurar predeterminadas","tplPlaceholder":"Texto de la plantilla","tourReplay":"Mostrar el recorrido de nuevo","tourReplayDesc":"El recorrido aparecerá en la próxima página donde se inyecte el overlay.","hotkeyHidePins":"Tecla para ocultar pines","reservedKey":"\"{k}\" está reservada por el navegador o la app y nunca llega a la página.","supportTitle":"Dar estrella al proyecto en GitHub","supportMessage":"Si el overlay te ahorra tiempo, una ⭐ en GitHub toma segundos y ayuda a otros a encontrarlo.","starAction":"Dar estrella en GitHub","supportThanks":"¡Gracias! Cada estrella ayuda a que el proyecto llegue a más personas.","supportDismiss":"Descartar","update.title":"Actualizaciones","update.checking":"Buscando actualizaciones…","update.current":"Tienes la última versión.","update.available":"La versión {version} está disponible.","update.installing":"Instalando {version}…","update.restart":"La versión {version} está instalada. Reinicia el harness para terminar.","update.manual":"La versión {version} está disponible. Esta copia no se instaló desde npm; actualízala en Ajustes → Complementos.","update.failed":"Error al buscar actualizaciones: {error}","update.version":"Versión {version}","update.check":"Buscar actualizaciones","update.install":"Actualizar ahora","update.notes":"Notas de la versión","update.whatsNew":"Novedades","whatsNew.title":"Novedades en {version}","whatsNew.close":"Cerrar","whatsNew.star":"¿Te gusta Redline? ","whatsNew.starLink":"Dale una estrella en GitHub","whatsNew.starDismiss":"No volver a preguntar","support.star":"⭐","support.thanks":"¡Gracias! Cada estrella ayuda a que el proyecto llegue a más personas.","alignCenter":"Alinear al centro","alignJustify":"Justificar","alignLeft":"Alinear a la izquierda","alignRight":"Alinear a la derecha","all":"Todos","annotationFallback":"Anotación","annotationPinLabel":"Pin de anotación","applyFix":"Aplicar y fijar","attachSpacing":"Espaciado de caja","auditCheckAlt":"Falta texto alt en la imagen","auditCheckContrast":"Contraste de texto bajo","auditCheckName":"Falta nombre accesible","auditCheckOverflow":"Desbordamiento horizontal","auditCheckTargetSize":"Objetivo táctil demasiado pequeño","auditClean":"Sin problemas en esta categoría","auditCleanHint":"Todos los elementos analizados superaron esta comprobación.","auditFixOverflowSummary":"Contener desborde de {excess} ({after})","auditFixPropSummary":"Corregir {prop}: {before} → {after}","auditFixTargetSummary":"Redimensionar objetivo {before} → ≥{after}","auditLiveFixComment":"Corrección A11y en vivo ({check}): {detail}","auditMeasured":"Medido {val}","auditScanningProgress":"Analizando DOM… {p}%","auditTabAlt":"Alt","auditTabOverflow":"Desborde","auditTabTarget":"Objetivo","auditTitle":"Auditoría A11y y desbordamiento","back":"Atrás","borderRadius":"Borde y radio","boxScrubHint":"{prop} — arrastra izquierda/derecha para ajustar, clic para escribir","cancel":"Cancelar","cancelRevert":"Cancelar y revertir","capturedPinContextAlt":"Contexto capturado del pin","close":"Cerrar","composerTitle":"Nueva nota Redline","confirmPin":"Confirmar y fijar","copiedCss":"Parche CSS copiado","copiedSelector":"Selector copiado","cssChangesCount":"{n} cambio(s) de CSS","delete":"Eliminar","deletedPinToast":"Pin #{n} eliminado","dictate":"Dictado por voz","dimensions":"Dimensiones","directText":"Contenido de texto","dragDock":"Arrastra para mover la barra · Doble clic para centrar","dragDockBrand":"Redline Atelier · Arrastra para mover","dragDrawDock":"Arrastra para mover la barra de dibujo · Doble clic para centrar","drawColorAmber":"Ámbar","drawColorBlue":"Cobalto","drawColorGreen":"Esmeralda","drawColorPurple":"Violeta","drawColorRed":"Bermellón","drawColorWhite":"Tiza","drawDockMoveAria":"Mover barra de dibujo","drawSelect":"Seleccionar y ajustar puntos","drawStudioAria":"Estudio de dibujo vectorial","drawWidthBold":"Grueso","drawWidthMed":"Medio","drawWidthThin":"Fino","duplicate":"Duplicar pin","duplicatedPinToast":"Duplicado como Pin #{n}","editNote":"Editar comentario","elevationShadow":"Sombra y elevación","fixAndPin":"Corregir y fijar","groupConfirm":"Comentar en {n}","groupedElementsCount":"{n} elementos agrupados","groupNoteTitle":"Comentarios del grupo","hintAdjust":"Haz clic en un elemento para inspeccionar Box Model, Tokens y CSS","hintAudit":"Revisa contraste, texto alt, áreas táctiles y desbordamiento","hintComment":"Haz clic en cualquier elemento para fijar un pin · Mantén Alt para medir","hintDraw":"Bocetos vectoriales · Mantén Shift para ángulos de 15° · Esc sale","hintGroup":"Selecciona varios elementos y anótalos juntos","hintRuler":"Pasa el cursor para ver Margin, Padding y Flex Gaps","hintViewport":"Ancho de vista previa activo","imgScaleDownscaled":"reducida","imgScaleUpscaled":"ampliada","imgTelemetryLine":"Natural {nw}×{nh} · Renderizada {rw}×{rh}{scale}","inspect":"Inspeccionar","jump":"Ir","layoutFlow":"Diseño y flujo","ledgerEmpty":"No hay pines en esta vista","ledgerEmptyHint":"Pulsa C para anotar cualquier elemento o V para grabar cambios CSS en vivo.","ledgerTitle":"Registro de pines","linkMarginSides":"Vincular todos los lados del margen","linkPaddingSides":"Vincular todos los lados del padding","liveFixApplied":"Corrección en vivo aplicada ({prop}) · Pin #{n}","modeAdjust":"Taller de estilos","modeAudit":"Auditoría A11y","modeComment":"Comentar","modeDraw":"Estudio de dibujo","modeGroup":"Agrupar","next":"Siguiente","noPropMatches":"No hay propiedades CSS coincidentes","note":"Nota de feedback","open":"Abiertos","pastedReferenceAlt":"Referencia pegada","pause":"Pausar","pinAriaLabel":"Pin {n}: {label}","pinKindComment":"comentario","pinKindGroup":"grupo","pinKindStyle":"estilo","pinNumberLabel":"Pin #{n}","pinSaved":"Pin #{n} enviado al agente","pinWord":"Pin","pinsCount":"{n} pines","play":"Reproducir","previewFix":"Previsualizar corrección","primaryToolsAria":"Herramientas principales","redo":"Rehacer","removeImage":"Quitar imagen","rescan":"Reanalizar","reset":"Restablecer","resolve":"Resolver","resolvedStatus":"Resuelto","ruler":"Regla óptica","save":"Guardar","scrubMarginHint":"Arrastra izquierda/derecha para ajustar todos los márgenes","scrubPaddingHint":"Arrastra izquierda/derecha para ajustar todos los paddings","searchProps":"Filtrar propiedades (ej. padding, radius, shadow)…","sendPin":"Enviar pin","sendSketch":"Enviar boceto","sketchSent":"Boceto enviado al agente","skip":"Omitir","spotlight":"Alternar foco destacado","styleAdjustedComment":"{n} propiedad(es) de estilo ajustada(s)","styleInspectionNote":"Nota de inspección de estilo","styleNotePlaceholder":"Nota opcional para el agente…","styleWorkbench":"Taller de estilos","surfaceColor":"Color y tokens","tabLayout":"Diseño","tabTypeFx":"Texto y FX","tabVisual":"Visual","tfScale":"Escala","themeChanged":"Tema: {name}","themeNameDark":"Obsidian Studio","themeNameHc":"Alto Contraste AAA","themeNameLight":"Alabaster Paper","tmplContrastLabel":"Mejorar contraste","tmplContrastText":"Aumentar el contraste del texto para cumplir WCAG AA (4.5:1+).","tmplCopyLabel":"Pulir texto","tmplCopyText":"Acortar y aclarar este texto para facilitar su lectura rápida.","tmplMobileLabel":"Ajuste móvil","tmplMobileText":"Comprobar el ajuste de línea en móvil y evitar desbordamiento horizontal.","tmplSpacingLabel":"Ajustar espaciado","tmplSpacingText":"Ajustar el padding y la alineación aquí para igualar el ritmo visual.","toggleOff":"No","toggleOn":"Sí","toolAudit":"Auditoría A11y y desbordamiento de página","toolbarAria":"Barra de herramientas Redline Atelier","toolGroup":"Grupo de varios elementos","toolLedger":"Registro de pines","toolRuler":"Regla óptica de Box-Model","toolThemeCycle":"Tema: {theme} (clic para cambiar)","tourAgentHandoff":"ENTREGA AL AGENTE","tourAppliedBadge":"Aplicado ✓","tourBoxModelStudio":"ESTUDIO BOX-MODEL","tourCssBeforeAfter":"CSS ANTES → DESPUÉS","tourDialogLabel":"Recorrido del producto Redline Atelier","tourDomMeta":"DOM + Captura 2x","tourDragScrub":"Arrastra para ajustar","tourKicker1":"01 / APUNTA Y ANOTA","tourKicker2":"02 / ESTUDIO BOX-MODEL","tourKicker3":"03 / A11Y EN VIVO Y VECTOR 3 PUNTOS","tourKicker4":"04 / ISLA MAGNÉTICA Y ENTREGA","tourLiveAudit":"AUDITORÍA A11Y EN VIVO","tourLiveElement":"ELEMENTO EN VIVO","tourMagneticSnap":"ANCLAJE MAGNÉTICO","tourMockCta":"Mejorar espacio","tourMockSub":"Redlines y diffs ilimitados en el navegador","tourSampleBilling":"Resumen de facturación trimestral","tourSampleCanvasLabel":"Subir contraste AA+","tourSampleNote":"Aumentar contraste del botón y radio a 12px","tourSentBadge":"Enviado al agente","tourStart":"Empezar a revisar","tourStep1Desc":"Pulsa C para fijar nodos DOM reales, dicta o escribe comentarios y envía el selector + captura 2× directamente a tu agente de código.","tourStep1Title":"Apunta a cualquier elemento y coloca un pin numerado","tourStep2Desc":"Pulsa V para abrir el Taller de Estilos: arrastra sobre Margin/Padding para ajustar píxeles en tiempo real y generar diffs CSS exactos.","tourStep2Title":"Arrastra para ajustar espaciado y edita diffs CSS en vivo","tourStep3Desc":"Haz clic en Corregir y fijar en la Auditoría (A) para aplicar contraste en vivo o pulsa D para flechas curvas de 3 puntos y texto en el lienzo.","tourStep3Title":"Aplica correcciones A11y en vivo y dibuja en el lienzo","tourStep4Desc":"Arrastra la barra flotante con vista previa translúcida a cualquier borde y gestiona cada pin, corrección y boceto en el Registro (L).","tourStep4Title":"Acopla la barra donde quieras y entrega JSON limpio","tourSyncedBadge":"SINCRONIZADO","tourTab1":"01 Pin","tourTab2":"02 Estilos","tourTab3":"03 A11y y Dibujo","tourTab4":"04 Barra y Agente","tourTimeline":"Línea de tiempo de vista previa","tourTryAudit":"Abrir Auditoría A11y (A)","tourTryLedger":"Abrir Registro de Pines (L)","tourTryPin":"Probar Modo Pin (C)","tourTryStyle":"Abrir Taller de Estilos (V)","tourVectorText":"VECTOR 3 PUNTOS Y TEXTO","transformFx":"Efectos de transformación","tweakStyle":"Ajustar CSS","typography":"Tipografía","visualBoxModel":"Box Model interactivo","vpDesktop":"Escritorio","vpLaptop":"Portátil","vpMobile":"Móvil","vpTablet":"Tableta"},"fr":{"pickHint":"Cliquez sur un élément pour joindre un prompt · Échap annule","adjustHint":"Cliquez sur un élément pour ajuster · Échap annule","commentTool":"Commenter","commentTitle":"Commenter","adjustTool":"Ajuster","adjustTitle":"Ajuster","composerPlaceholder":"Que faut-il changer ici ?","sendTitle":"Enregistrer l'annotation (Entrée)","shotOn":"Capture jointe","composerClose":"Fermer et annuler le commentaire","pasteTooLarge":"Image trop volumineuse (max. 4 Mo)","pasteRemove":"Supprimer l'image jointe","charCountHint":"Jusqu'à 300 caractères recommandés","undo":"Annuler","pseudoElement":"Élément","cssPastedApplied":"{n} ajustements appliqués","cssPastedIgnored":"{n} valeurs ignorées","eyedropper":"Pipette de couleur sur la page","eyedropperPickHint":"Échantillonnez une couleur sur la capture (approx.) · Échap annule","eyedropperFail":"Impossible de capturer la page pour choisir une couleur","templatesLabel":"Modèles","templateAlignDesign":"Aligner avec la maquette","templateReduceSpacing":"Réduire l'espacement","templateIncreaseContrast":"Augmenter le contraste","templateFixOverflow":"Corriger le débordement","templateExplainWhy":"Expliquer pourquoi c'est un problème","attachesTo":"s'attache au chat de la session","savedHint":"Enregistré. Utilisez Envoyer sur la carte au-dessus du champ pour expédier","saveFailed":"Échec de l'enregistrement : ","editComment":"Modifier le commentaire…","saveEdit":"Enregistrer","resolved":"Résoudre","reopen":"Rouvrir","del":"Supprimer","pinStale":"Cible introuvable. L'épingle est obsolète. Glissez le repère pour la réancrer.","ambiguousSelectorWarning":"Ce sélecteur correspond à {n} éléments sur la page.","ambiguousSelectorDetail":"Sélecteur : {selector}","focusMode":"Focus","focusModeExit":"Quitter le focus","focusModeActive":"Focus sur : {label}. Échap pour quitter.","focusModeDismiss":"Fermer le mode focus","duplicatePin":"Dupliquer","duplicateHint":"Cliquez sur un élément pour dupliquer cette épingle. Échap annule.","duplicateDone":"Épingle dupliquée.","pinDimensions":"Dimensions","ancestorTrail":"Cliquez sur un parent pour réancrer","copyCss":"Copier le CSS","cssCopied":"CSS copié dans le presse-papiers","cssCopyFailed":"Impossible de copier le CSS","copySelector":"Copier le sélecteur","selectorCopied":"Sélecteur copié","tokenSuggestions":"Tokens de design","a11yTitle":"Accessibilité","imgDetails":"Détails de l'image","unitToggle":"Basculer px / rem","viewportCustomHint":"200–4000 px","viewportCustomAdd":"Enregistrer la largeur personnalisée","viewportCustomInvalid":"La largeur doit être comprise entre 200 et 4000 px","dictateTitle":"Dicter le commentaire","dictateListening":"Écoute…","dictateDenied":"Accès au microphone refusé","dictateError":"Échec de la dictée","dictateUnsupported":"La dictée n'est pas prise en charge par ce navigateur","tourSkip":"Passer","tourNext":"Suivant","tourFinish":"Terminer","tourComment":"Mode commentaire : pointez un élément et indiquez ce qui doit changer.","tourAdjust":"Mode ajustement : éditez les styles en direct avec annuler/rétablir.","tourDraw":"Mode dessin : annotez la page au pinceau et à la gomme.","tourSend":"Envoyez le commentaire et le compteur en attente reste ici jusqu'à sa résolution.","imgDetailsFormat":"Format","imgDetailsSize":"Naturelle → affichée","imgDetailsUpscaled":"Servie plus petite qu'affichée ({p}% plus grande)","imgDetailsDownscaled":"Servie plus grande qu'affichée ({p}% plus petite)","imgDetailsAltMissing":"Attribut alt manquant","a11yContrast":"Contraste du texte","a11yAccessibleName":"Nom accessible","a11yImgAlt":"Alt de l'image","a11yRole":"Rôle","a11yTargetSize":"Taille de cible","a11yPass":"Valide","a11yFail":"Échec","a11yWarn":"Attention","a11yUnknown":"Inconnu","a11yNotApplicable":"n/a","a11yFixApply":"Appliquer","a11yFixDiscard":"Ignorer","a11yFixContrastProposal":"Contraste {before} → {after} (ratio {ratioBefore} → {ratioAfter})","a11yFixAltProposal":"Texte alternatif : {value}","a11yFixApplied":"Correction appliquée.","a11yFixDiscarded":"Correction ignorée.","pinDeleted":"Annotation supprimée.","a11yNoAutoFix":"Pas de correction automatique pour ce contrôle.","a11yFixContrastUnavailable":"Cet arrière-plan ne peut pas atteindre un ratio 4.5:1. Modifiez plutôt le fond.","auditFixComment":"Correction d'accessibilité (contraste du texte)","auditFixCommentAlt":"Correction d'accessibilité (texte alt de l'image)","groupBtn":"Grouper","groupHint":"Cliquez sur les éléments à grouper puis appuyez sur Entrée","groupCreated":"Groupe créé","viewportLabel":"Largeur d'aperçu","viewportReset":"Pleine largeur","rulerOnTitle":"Règle active : maintenez Alt pour mesurer","rulerOffTitle":"Règle désactivée","rulerAria":"Règle","rulerAnchorHint":"Maintenez Alt et survolez pour mesurer · C commente · Échap efface","rulerMeasureSuffix":"Alt pour mesurer","rulerParent":"Parent","rulerSpacingTitle":"Ne pas envoyer l'espacement","rulerSpacingAria":"Supprimer l'espacement","inspectorStates":"États","quality":"Qualité de capture","qualityDesc":"Qualité JPEG et taille maximale des recadrages","qualityLight":"Légère","qualityStandard":"Standard","qualityHigh":"Élevée","timeout":"Délai de capture (s)","timeoutDesc":"Secondes avant de basculer vers un recadrage simplifié. 0 attend indéfiniment.","captureRunning":"Capture de la page…","captureSimplified":"Capture sans images…","captureCancel":"Annuler","captureTimeoutFallback":"Capture trop longue ; nouvelle tentative sans images","captureTimeoutFailed":"La capture n'a pas abouti à temps","auditCancel":"Annuler","auditPartial":"Résultats partiels ; l'audit a été interrompu","auditLimit":"Limite d'éléments audités","auditLimitDesc":"Nombre maximal d'éléments vérifiés par l'audit (50 à 2000)","drawDock":"Position de la barre de dessin","drawDockDesc":"Emplacement d'ancrage de la barre d'outils de dessin","drawDockLeft":"Gauche (vertical)","drawDockTop":"Haut (horizontal)","drawDockRight":"Droite (vertical)","drawDockBottom":"Bas (au-dessus de la barre principale)","toolbarDock":"Position de la barre principale","toolbarDockDesc":"Emplacement d'ancrage de la barre principale","toolbarHide":"Masquer la barre principale","toolbarHideDesc":"Réduire la barre en une petite poignée","mainToolbarDock":"Position de la barre principale","mainToolbarDockDesc":"Emplacement d'ancrage de la barre principale","mainToolbarDockBottomLeft":"Bas gauche","mainToolbarDockBottomCenter":"Bas centre","mainToolbarDockBottomRight":"Bas droite","mainToolbarDockTopLeft":"Haut gauche","mainToolbarDockTopCenter":"Haut centre","mainToolbarDockTopRight":"Haut droite","mainToolbarHide":"Masquer la barre principale","mainToolbarHideDesc":"Réduire la barre en une petite poignée","inspectorFilterPlaceholder":"Filtrer les propriétés","inspectorFilterNoResults":"Aucune propriété ne correspond à ce filtre","inspectorFilterClear":"Effacer le filtre","viewPending":"Voir les annotations en attente","sendNow":"Envoyer les annotations à l'agent maintenant","sendBtn":"Envoyer","discard":"Rejeter les annotations","removePin":"Supprimer cette épingle","noComment":"(sans commentaire)","panelClose":"Fermer (annule l'aperçu)","commentOptional":"Commentaire (facultatif s'il y a des ajustements)","cancelBtn":"Annuler","confirmBtn":"✓ Confirmer","resetPrefix":"Restaurer · ","dragHint":"glisser pour ajuster","presets":"préréglages","linkOn":"Délier les valeurs","linkOff":"Lier les valeurs","rawHint":"valeur brute (syntaxe CSS)","adjustSaved":"Ajustements enregistrés. Ils accompagneront votre prochain prompt.","deliveredToast":"Annotations transmises à l'agent avec votre message","secText":"Texte","secFill":"Remplissage","secTypography":"Typographie","secSize":"Taille et disposition","secSpacing":"Espacement","secBorder":"Bordure","secConstraints":"Contraintes et position","secEffects":"Effets","sizeWH":"Largeur × Hauteur","marginQ":"Marge","paddingQ":"Marge interne","radiusQ":"Rayon de bordure","styleBold":"Gras","styleItalic":"Italique","styleUnderline":"Souligné","shadowSX":"Décalage X","shadowSY":"Décalage Y","shadowBlur":"Flou","shadowSpread":"Étendue","shadowColor":"Couleur","shadowInset":"Interne","tfTX":"Déplacer X","tfTY":"Déplacer Y","tfSX":"Échelle X","tfSY":"Échelle Y","tfRot":"Rotation","alignL":"G","alignC":"C","alignR":"D","alignJ":"J","prop.color":"Couleur du texte","prop.background-color":"Arrière-plan","prop.opacity":"Opacité","prop.font-family":"Police","prop.font-weight":"Graisse","prop.font-style":"Style de police","prop.font-size":"Taille de police","prop.line-height":"Hauteur de ligne","prop.letter-spacing":"Espacement des lettres","prop.text-align":"Alignement","prop.text-decoration":"Décoration","prop.text-transform":"Casse","prop.width":"Largeur","prop.height":"Hauteur","prop.min-width":"Largeur min.","prop.max-width":"Largeur max.","prop.min-height":"Hauteur min.","prop.max-height":"Hauteur max.","prop.display":"Affichage","prop.position":"Position","prop.top":"Haut","prop.right":"Droite","prop.bottom":"Bas","prop.left":"Gauche","prop.z-index":"Plan (z-index)","prop.flex-direction":"Direction flex","prop.flex-wrap":"Retour flex","prop.justify-content":"Justifier le contenu","prop.align-items":"Aligner les éléments","prop.align-content":"Aligner le contenu","prop.gap":"Écart","prop.row-gap":"Écart de ligne","prop.column-gap":"Écart de colonne","prop.overflow":"Débordement","prop.margin-top":"Marge haut","prop.margin-right":"Marge droite","prop.margin-bottom":"Marge bas","prop.margin-left":"Marge gauche","prop.padding-top":"Padding haut","prop.padding-right":"Padding droite","prop.padding-bottom":"Padding bas","prop.padding-left":"Padding gauche","prop.border-width":"Épaisseur bordure","prop.border-style":"Style bordure","prop.border-color":"Couleur bordure","prop.border-radius":"Rayon bordure","prop.box-shadow":"Ombre","prop.transform":"Transformation","drawTool":"Dessiner","drawTitle":"Canevas libre","drawHint":"Dessinez sur la page. Échap pour quitter.","drawBrush":"Pinceau","drawErase":"Gomme","drawText":"Texte","drawRect":"Rectangle","drawCircle":"Ellipse","drawArrow":"Flèche","drawClear":"Effacer les dessins","drawExit":"Quitter le canevas","drawBlack":"Noir","drawRed":"Rouge, pour les corrections","drawBlue":"Bleu, pour souligner","drawGreen":"Vert","drawShapes":"Formes","drawLine":"Ligne","drawStep":"Étape","drawUndo":"Annuler","drawRedo":"Rétablir","adjustUndo":"Annuler","adjustRedo":"Rétablir","drawSend":"Ajouter au chat","drawColor":"Couleur","drawWidth":"Épaisseur","drawThin":"Fin","drawMedium":"Moyen","drawThick":"Épais","drawSentHint":"Ajouté au chat. Il accompagnera votre prochain message.","drawShotFail":"Impossible de capturer l'écran","drawWhite":"Blanc","eyeTitle":"Afficher/masquer les épingles","statusTitle":"Live Review actif","toolbarMoveTitle":"Déplacer la barre (glisser ou cliquer pour ancrer · double-clic pour centrer)","toolbarMoveAria":"Déplacer la barre","toolbarHiddenTitle":"Afficher la barre","toolbarHideTitle":"Masquer la barre","toolbarDockedToast":"Barre ancrée : {position}","pendingTitle":"Annotations en attente de votre prochain prompt","pendingCount":"{n} en attente","restoredPins":"Redline : {n} épingle(s) restaurée(s)","a11yAuditPage":"Audit d'accessibilité de la page","a11yAuditScanned":"{scanned} éléments analysés, {findings} constats","a11yAuditNoIssues":"Aucun problème d'accessibilité détecté sur les éléments analysés.","a11yAuditGroupContrast":"Contraste","a11yAuditGroupName":"Nom accessible","a11yAuditGroupAlt":"Alt de l'image","a11yAuditGroupRole":"Rôle","a11yAuditGroupTargetSize":"Taille de cible","a11yAuditGroupOverflow":"Débordement horizontal","a11yAuditIssuesCount":"{n} problèmes","title":"Pointez les éléments de la page — l'agent corrige le code","lang":"Langue","langDesc":"Langue de l'overlay et de la carte chat. Auto suit l'application.","auto":"Auto (suivre l'app)","theme":"Thème","themeDesc":"Apparence de l'overlay sur la page","themeDark":"Sombre","themeLight":"Clair","themeContrast":"Contraste élevé","hotkeys":"Raccourcis","hotkeyComment":"Touche mode commentaire","hotkeyAdjust":"Touche mode ajustement","hotkeyDraw":"Touche mode dessin","capture":"Cliquez ici et appuyez sur une touche","duplicateKey":"Ce raccourci est déjà utilisé par un autre mode. Choisissez-en un autre.","screenshot":"Capture d'écran","screenshotDesc":"Joindre une capture recadrée de la zone marquée à chaque épingle","pad":"Marge de contexte (px)","links":"Projet","repo":"Dépôt GitHub","issues":"Signaler un problème","saveError":"Les paramètres n'ont pas été enregistrés","notLoaded":"Impossible de lire les paramètres depuis le service, rien n'a été modifié","unreachable":"Service Redline inaccessible","savedNote":"Enregistré","panelDrag":"Glisser pour déplacer · double-clic pour réinitialiser","tplTitle":"Modèles de commentaire","tplDesc":"Messages insérés en un clic dans le compositeur. Effectif à l'enregistrement.","tplAdd":"Ajouter un modèle","tplEdit":"Modifier","tplRemove":"Supprimer","tplSave":"Enregistrer","tplCancel":"Annuler","tplEmpty":"Aucun modèle personnalisé — les modèles intégrés sont utilisés.","tplReset":"Rétablir par défaut","tplPlaceholder":"Texte du modèle","tourReplay":"Revoir le tour guidé","tourReplayDesc":"Le tour réapparaîtra sur la prochaine page où l'overlay sera injecté.","hotkeyHidePins":"Touche pour masquer les épingles","reservedKey":"« {k} » est réservée par le navigateur ou l'application.","supportTitle":"Ajouter une étoile sur GitHub","supportMessage":"Si l'overlay vous fait gagner du temps, une ⭐ sur GitHub prend quelques secondes et aide d'autres personnes à le découvrir.","starAction":"Étoiler sur GitHub","supportThanks":"Merci ! Chaque étoile aide le projet à rayonner davantage.","supportDismiss":"Ignorer","update.title":"Mises à jour","update.checking":"Recherche de mises à jour…","update.current":"Vous disposez de la dernière version.","update.available":"La version {version} est disponible.","update.installing":"Installation de {version}…","update.restart":"Version {version} installée. Redémarrez le harness pour finaliser.","update.manual":"La version {version} est disponible. Cette copie n'a pas été installée via npm ; mettez à jour dans Paramètres → Plugins.","update.failed":"Échec de vérification des mises à jour : {error}","update.version":"Version {version}","update.check":"Vérifier les mises à jour","update.install":"Mettre à jour","update.notes":"Notes de version","update.whatsNew":"Nouveautés","whatsNew.title":"Nouveautés de la version {version}","whatsNew.close":"Fermer","whatsNew.star":"Vous aimez Redline ? ","whatsNew.starLink":"Mettez une étoile sur GitHub","whatsNew.starDismiss":"Ne plus demander","support.star":"⭐","support.thanks":"Merci ! Chaque étoile aide le projet à rayonner davantage.","alignCenter":"Aligner au centre","alignJustify":"Justifier","alignLeft":"Aligner à gauche","alignRight":"Aligner à droite","all":"Tout","annotationFallback":"Annotation","annotationPinLabel":"Épingle d'annotation","applyFix":"Appliquer et épingler","attachSpacing":"Espacement de boîte","auditCheckAlt":"Texte alt d'image manquant","auditCheckContrast":"Contraste du texte insuffisant","auditCheckName":"Nom accessible manquant","auditCheckOverflow":"Débordement horizontal","auditCheckTargetSize":"Zone tactile trop petite","auditClean":"Aucun problème dans cette catégorie","auditCleanHint":"Tous les éléments analysés ont réussi ce contrôle.","auditFixOverflowSummary":"Contenir le débordement {excess} ({after})","auditFixPropSummary":"Corriger {prop} : {before} → {after}","auditFixTargetSummary":"Redimensionner la cible {before} → ≥{after}","auditLiveFixComment":"Correction A11y en direct ({check}) : {detail}","auditMeasured":"Mesuré {val}","auditScanningProgress":"Analyse du DOM… {p}%","auditTabAlt":"Alt","auditTabOverflow":"Débord.","auditTabTarget":"Cible","auditTitle":"Audit A11y et débordement","back":"Retour","borderRadius":"Bordure et rayon","boxScrubHint":"{prop} — glisser gauche/droite pour ajuster, cliquer pour saisir","cancel":"Annuler","cancelRevert":"Annuler et rétablir","capturedPinContextAlt":"Contexte capturé de l'épingle","close":"Fermer","composerTitle":"Nouvelle note Redline","confirmPin":"Confirmer et épingler","copiedCss":"Correctif CSS copié","copiedSelector":"Sélecteur copié","cssChangesCount":"{n} modification(s) CSS","delete":"Supprimer","deletedPinToast":"Épingle #{n} supprimée","dictate":"Dictée vocale","dimensions":"Dimensions","directText":"Contenu texte","dragDock":"Glisser pour déplacer · Double-clic pour centrer","dragDockBrand":"Redline Atelier · Glisser pour déplacer","dragDrawDock":"Glisser pour déplacer la barre de dessin · Double-clic pour centrer","drawColorAmber":"Ambre","drawColorBlue":"Cobalt","drawColorGreen":"Émeraude","drawColorPurple":"Violet","drawColorRed":"Vermillon","drawColorWhite":"Craie","drawDockMoveAria":"Déplacer la barre de dessin","drawSelect":"Sélectionner et ajuster les points","drawStudioAria":"Studio de dessin vectoriel","drawWidthBold":"Épais","drawWidthMed":"Moyen","drawWidthThin":"Fin","duplicate":"Dupliquer l'épingle","duplicatedPinToast":"Dupliquée en Épingle #{n}","editNote":"Modifier le commentaire","elevationShadow":"Ombre et élévation","fixAndPin":"Corriger et épingler","groupConfirm":"Commenter ({n})","groupedElementsCount":"{n} éléments groupés","groupNoteTitle":"Retour de groupe","hintAdjust":"Cliquez sur un élément pour inspecter Box Model, Tokens et CSS","hintAudit":"Vérifiez contraste, texte alt, zones tactiles et débordement","hintComment":"Cliquez sur un élément pour poser une épingle · Maintenez Alt pour mesurer","hintDraw":"Croquis vectoriels · Maintenez Maj pour 15° · Échap pour quitter","hintGroup":"Sélectionnez plusieurs éléments pour les annoter ensemble","hintRuler":"Survolez pour inspecter Margin, Padding et Flex Gaps","hintViewport":"Largeur d'aperçu active","imgScaleDownscaled":"réduite","imgScaleUpscaled":"agrandie","imgTelemetryLine":"Naturelle {nw}×{nh} · Affichée {rw}×{rh}{scale}","inspect":"Inspecter","jump":"Atteindre","layoutFlow":"Mise en page et flux","ledgerEmpty":"Aucune épingle dans cette vue","ledgerEmptyHint":"Appuyez sur C pour annoter un élément ou V pour enregistrer des diffs CSS.","ledgerTitle":"Registre des épingles","linkMarginSides":"Lier tous les côtés de marge","linkPaddingSides":"Lier tous les côtés de padding","liveFixApplied":"Correctif en direct appliqué ({prop}) · Épingle #{n}","modeAdjust":"Atelier styles","modeAudit":"Audit A11y","modeComment":"Commenter","modeDraw":"Studio dessin","modeGroup":"Grouper","next":"Suivant","noPropMatches":"Aucune propriété CSS correspondante","note":"Note de retour","open":"Ouvertes","pastedReferenceAlt":"Référence collée","pause":"Pause","pinAriaLabel":"Épingle {n} : {label}","pinKindComment":"commentaire","pinKindGroup":"groupe","pinKindStyle":"style","pinNumberLabel":"Épingle #{n}","pinSaved":"Épingle #{n} envoyée à l'agent","pinWord":"Épingle","pinsCount":"{n} épingles","play":"Lire","previewFix":"Aperçu du correctif","primaryToolsAria":"Outils principaux","redo":"Rétablir","removeImage":"Supprimer l'image","rescan":"Réanalyser","reset":"Réinitialiser","resolve":"Résoudre","resolvedStatus":"Résolu","ruler":"Règle optique","save":"Enregistrer","scrubMarginHint":"Glisser gauche/droite pour ajuster toutes les marges","scrubPaddingHint":"Glisser gauche/droite pour ajuster tous les paddings","searchProps":"Filtrer les propriétés (ex. padding, radius, shadow)…","sendPin":"Envoyer l'épingle","sendSketch":"Envoyer le croquis","sketchSent":"Croquis envoyé à l'agent","skip":"Passer","spotlight":"Basculer le projecteur de focus","styleAdjustedComment":"{n} propriété(s) de style ajustée(s)","styleInspectionNote":"Note d'inspection de style","styleNotePlaceholder":"Note facultative pour l'agent…","styleWorkbench":"Atelier styles","surfaceColor":"Couleurs et tokens","tabLayout":"Mise en page","tabTypeFx":"Typo et FX","tabVisual":"Visuel","tfScale":"Échelle","themeChanged":"Thème : {name}","themeNameDark":"Obsidian Studio","themeNameHc":"Contraste élevé AAA","themeNameLight":"Alabaster Paper","tmplContrastLabel":"Corriger contraste","tmplContrastText":"Augmenter le contraste du texte pour valider WCAG AA (4.5:1+).","tmplCopyLabel":"Affiner le texte","tmplCopyText":"Raccourcir et clarifier ce texte pour une lecture plus rapide.","tmplMobileLabel":"Retour mobile","tmplMobileText":"Vérifier les retours à la ligne sur mobile et éviter tout débordement horizontal.","tmplSpacingLabel":"Resserrer l'espacement","tmplSpacingText":"Ajuster le padding et l'alignement ici pour harmoniser le rythme visuel.","toggleOff":"Non","toggleOn":"Oui","toolAudit":"Audit A11y et débordement de la page","toolbarAria":"Barre d'outils Redline Atelier","toolGroup":"Groupe multi-éléments","toolLedger":"Registre des épingles","toolRuler":"Règle optique Box-Model","toolThemeCycle":"Thème : {theme} (cliquer pour changer)","tourAgentHandoff":"TRANSFERT AGENT","tourAppliedBadge":"Appliqué ✓","tourBoxModelStudio":"STUDIO BOX-MODEL","tourCssBeforeAfter":"CSS AVANT → APRÈS","tourDialogLabel":"Visite guidée Redline Atelier","tourDomMeta":"DOM + Capture 2x","tourDragScrub":"Glisser pour ajuster","tourKicker1":"01 / POINTER ET ANNOTER","tourKicker2":"02 / STUDIO BOX-MODEL","tourKicker3":"03 / A11Y EN DIRECT ET VECTEUR 3 POINTS","tourKicker4":"04 / ÎLOT MAGNÉTIQUE ET TRANSFERT","tourLiveAudit":"AUDIT A11Y EN DIRECT","tourLiveElement":"ÉLÉMENT EN DIRECT","tourMagneticSnap":"ANCRAGE MAGNÉTIQUE","tourMockCta":"Passer à Pro","tourMockSub":"Annotations et diffs illimités dans le navigateur","tourSampleBilling":"Résumé de facturation trimestrielle","tourSampleCanvasLabel":"Relever le contraste AA+","tourSampleNote":"Augmenter le contraste du bouton et le rayon à 12px","tourSentBadge":"Envoyé à l'agent","tourStart":"Commencer la revue","tourStep1Desc":"Appuyez sur C pour cibler un nœud DOM réel, dictez ou saisissez votre retour et envoyez sélecteur + capture 2× directement à votre agent.","tourStep1Title":"Pointez un élément et posez une épingle numérotée","tourStep2Desc":"Appuyez sur V pour ouvrir l'Atelier Styles : glissez directement sur Margin/Padding pour régler au pixel près et générer des diffs CSS exacts.","tourStep2Title":"Glissez pour régler l'espacement et éditez le CSS en direct","tourStep3Desc":"Cliquez sur Corriger et épingler dans l'Audit (A) pour tester le contraste en direct, ou appuyez sur D pour des flèches courbes 3 points et du texte sur le canevas.","tourStep3Title":"Appliquez les correctifs A11y en direct et dessinez sur le canevas","tourStep4Desc":"Glissez l'îlot flottant avec aperçu dépoli sur n'importe quel bord et gérez chaque épingle, correctif et croquis dans le Registre (L).","tourStep4Title":"Ancrez la barre partout et livrez un JSON propre","tourSyncedBadge":"SYNCHRONISÉ","tourTab1":"01 Épingle","tourTab2":"02 Styles","tourTab3":"03 Audit et Dessin","tourTab4":"04 Barre et Agent","tourTimeline":"Frise d'aperçu","tourTryAudit":"Lancer l'Audit A11y (A)","tourTryLedger":"Ouvrir le Registre (L)","tourTryPin":"Essayer le Mode Épingle (C)","tourTryStyle":"Ouvrir l'Atelier Styles (V)","tourVectorText":"VECTEUR 3 POINTS ET TEXTE","transformFx":"Transformations FX","tweakStyle":"Ajuster le CSS","typography":"Typographie","visualBoxModel":"Box Model interactif","vpDesktop":"Bureau","vpLaptop":"Portable","vpMobile":"Mobile","vpTablet":"Tablette"},"de":{"pickHint":"Klicke auf ein Element für einen Hinweis · Esc bricht ab","adjustHint":"Klicke auf ein Element zum Anpassen · Esc bricht ab","commentTool":"Kommentar","commentTitle":"Kommentar","adjustTool":"Anpassen","adjustTitle":"Anpassen","composerPlaceholder":"Was soll sich hier ändern?","sendTitle":"Annotation speichern (Enter)","shotOn":"Screenshot angehängt","composerClose":"Schließen und Kommentar verwerfen","pasteTooLarge":"Bild zu groß (max. 4 MB)","pasteRemove":"Angehängtes Bild entfernen","charCountHint":"Empfohlen: bis zu 300 Zeichen","undo":"Rückgängig","pseudoElement":"Element","cssPastedApplied":"{n} Anpassungen angewendet","cssPastedIgnored":"{n} Werte ignoriert","eyedropper":"Farbe von der Seite aufnehmen","eyedropperPickHint":"Farbe aus der Aufnahme wählen (ca.) · Esc bricht ab","eyedropperFail":"Seite konnte für die Farbauswahl nicht aufgenommen werden","templatesLabel":"Vorlagen","templateAlignDesign":"Am Design ausrichten","templateReduceSpacing":"Abstand verringern","templateIncreaseContrast":"Kontrast erhöhen","templateFixOverflow":"Überlauf beheben","templateExplainWhy":"Erklären, warum dies ein Problem ist","attachesTo":"wird an den Sitzungs-Chat angehängt","savedHint":"Gespeichert. Nutze Senden auf der Karte über dem Eingabefeld","saveFailed":"Speichern fehlgeschlagen: ","editComment":"Kommentar bearbeiten…","saveEdit":"Änderung speichern","resolved":"Erledigen","reopen":"Wieder öffnen","del":"Löschen","pinStale":"Ziel nicht gefunden. Pin ist veraltet. Ziehe die Markierung zum Neuverankern.","ambiguousSelectorWarning":"Dieser Selektor passt auf {n} Elemente auf der Seite.","ambiguousSelectorDetail":"Selektor: {selector}","focusMode":"Fokus","focusModeExit":"Fokus beenden","focusModeActive":"Fokus: {label}. Esc zum Beenden.","focusModeDismiss":"Fokusmodus schließen","duplicatePin":"Duplizieren","duplicateHint":"Klicke auf ein Element, um diesen Pin zu duplizieren. Esc bricht ab.","duplicateDone":"Pin dupliziert.","pinDimensions":"Abmessungen","ancestorTrail":"Auf ein übergeordnetes Element klicken zum Neuverankern","copyCss":"CSS kopieren","cssCopied":"CSS in die Zwischenablage kopiert","cssCopyFailed":"CSS konnte nicht kopiert werden","copySelector":"Selektor kopieren","selectorCopied":"Selektor kopiert","tokenSuggestions":"Design-Tokens","a11yTitle":"Barrierefreiheit","imgDetails":"Bilddetails","unitToggle":"px / rem umschalten","viewportCustomHint":"200–4000 px","viewportCustomAdd":"Eigene Breite speichern","viewportCustomInvalid":"Breite muss zwischen 200 und 4000 px liegen","dictateTitle":"Kommentar diktieren","dictateListening":"Hört zu…","dictateDenied":"Mikrofonzugriff wurde verweigert","dictateError":"Diktat fehlgeschlagen","dictateUnsupported":"Diktieren wird in diesem Browser nicht unterstützt","tourSkip":"Überspringen","tourNext":"Weiter","tourFinish":"Fertig","tourComment":"Kommentarmodus: Zeige auf ein Element und schreibe, was sich ändern soll.","tourAdjust":"Anpassungsmodus: Bearbeite Stile live mit Rückgängig und Wiederholen.","tourDraw":"Zeichenmodus: Skizziere mit Pinsel und Radierer auf der Seite.","tourSend":"Sende den Kommentar – der Zähler bleibt hier, bis der Agent ihn erledigt.","imgDetailsFormat":"Format","imgDetailsSize":"Original → gerendert","imgDetailsUpscaled":"Kleiner geliefert als angezeigt ({p}% größer)","imgDetailsDownscaled":"Größer geliefert als angezeigt ({p}% kleiner)","imgDetailsAltMissing":"Alt-Attribut fehlt","a11yContrast":"Textkontrast","a11yAccessibleName":"Barrierefreier Name","a11yImgAlt":"Bild-Alt","a11yRole":"Rolle","a11yTargetSize":"Klickzielgröße","a11yPass":"OK","a11yFail":"Fehler","a11yWarn":"Hinweis","a11yUnknown":"Unbekannt","a11yNotApplicable":"k. A.","a11yFixApply":"Anwenden","a11yFixDiscard":"Verwerfen","a11yFixContrastProposal":"Kontrast {before} → {after} (Verhältnis {ratioBefore} → {ratioAfter})","a11yFixAltProposal":"Alt-Text: {value}","a11yFixApplied":"Korrektur angewendet.","a11yFixDiscarded":"Korrektur verworfen.","pinDeleted":"Annotation gelöscht.","a11yNoAutoFix":"Keine automatische Korrektur für diese Prüfung.","a11yFixContrastUnavailable":"Dieser Hintergrund erreicht kein Kontrastverhältnis von 4,5:1. Ändere stattdessen den Hintergrund.","auditFixComment":"Barrierefreiheits-Korrektur (Textkontrast)","auditFixCommentAlt":"Barrierefreiheits-Korrektur (Bild-Alt-Text)","groupBtn":"Gruppieren","groupHint":"Elemente zum Gruppieren anklicken, dann Enter drücken","groupCreated":"Gruppe erstellt","viewportLabel":"Vorschaubreite","viewportReset":"Volle Breite","rulerOnTitle":"Lineal aktiv: Alt halten zum Messen","rulerOffTitle":"Lineal aus","rulerAria":"Lineal","rulerAnchorHint":"Alt halten & schweben zum Messen · C kommentiert · Esc löscht","rulerMeasureSuffix":"Alt zum Messen","rulerParent":"Elternelement","rulerSpacingTitle":"Abstand nicht senden","rulerSpacingAria":"Abstand entfernen","inspectorStates":"Zustände","quality":"Aufnahmequalität","qualityDesc":"JPEG-Qualität und maximale Größe der Ausschnitte","qualityLight":"Leicht","qualityStandard":"Standard","qualityHigh":"Hoch","timeout":"Aufnahme-Timeout (s)","timeoutDesc":"Sekunden, bevor eine langsame Aufnahme vereinfacht wird. 0 wartet unbegrenzt.","captureRunning":"Seite wird aufgenommen…","captureSimplified":"Aufnahme ohne Bilder…","captureCancel":"Abbrechen","captureTimeoutFallback":"Aufnahme dauerte zu lange; versuche ohne Bilder","captureTimeoutFailed":"Aufnahme wurde nicht rechtzeitig abgeschlossen","auditCancel":"Abbrechen","auditPartial":"Teilergebnisse; Audit wurde unterbrochen","auditLimit":"Elementlimit für Audit","auditLimitDesc":"Maximale Elementzahl für das Seitenaudit (50 bis 2000)","drawDock":"Position der Zeichenleiste","drawDockDesc":"Wo die Zeichenwerkzeugleiste andockt","drawDockLeft":"Links (vertikal)","drawDockTop":"Oben (horizontal)","drawDockRight":"Rechts (vertikal)","drawDockBottom":"Unten (über der Hauptleiste)","toolbarDock":"Position der Hauptleiste","toolbarDockDesc":"Wo die Hauptwerkzeugleiste andockt","toolbarHide":"Hauptleiste ausblenden","toolbarHideDesc":"Leiste auf einen kleinen Griff reduzieren","mainToolbarDock":"Position der Hauptleiste","mainToolbarDockDesc":"Wo die Hauptwerkzeugleiste andockt","mainToolbarDockBottomLeft":"Unten links","mainToolbarDockBottomCenter":"Unten Mitte","mainToolbarDockBottomRight":"Unten rechts","mainToolbarDockTopLeft":"Oben links","mainToolbarDockTopCenter":"Oben Mitte","mainToolbarDockTopRight":"Oben rechts","mainToolbarHide":"Hauptleiste ausblenden","mainToolbarHideDesc":"Leiste auf einen kleinen Griff reduzieren","inspectorFilterPlaceholder":"Eigenschaften filtern","inspectorFilterNoResults":"Keine passenden Eigenschaften gefunden","inspectorFilterClear":"Filter löschen","viewPending":"Offene Annotationen anzeigen","sendNow":"Annotationen jetzt an den Agenten senden","sendBtn":"Senden","discard":"Annotationen verwerfen","removePin":"Diesen Pin entfernen","noComment":"(kein Kommentar)","panelClose":"Schließen (verwirft Vorschau)","commentOptional":"Kommentar (optional bei Stilanpassungen)","cancelBtn":"Abbrechen","confirmBtn":"✓ Bestätigen","resetPrefix":"Zurücksetzen · ","dragHint":"ziehen zum Anpassen","presets":"Vorlagen","linkOn":"Werte entkoppeln","linkOff":"Werte koppeln","rawHint":"Rohwert (CSS-Syntax)","adjustSaved":"Anpassungen gespeichert. Sie werden an deinen nächsten Prompt angehängt.","deliveredToast":"Annotationen mit deiner Nachricht an den Agenten gesendet","secText":"Text","secFill":"Füllung","secTypography":"Typografie","secSize":"Größe & Layout","secSpacing":"Abstand","secBorder":"Rahmen","secConstraints":"Grenzen & Position","secEffects":"Effekte","sizeWH":"Breite × Höhe","marginQ":"Außenabstand","paddingQ":"Innenabstand","radiusQ":"Eckenradius","styleBold":"Fett","styleItalic":"Kursiv","styleUnderline":"Unterstrichen","shadowSX":"Versatz X","shadowSY":"Versatz Y","shadowBlur":"Weichzeichnung","shadowSpread":"Ausbreitung","shadowColor":"Farbe","shadowInset":"Innen","tfTX":"Verschieben X","tfTY":"Verschieben Y","tfSX":"Skalieren X","tfSY":"Skalieren Y","tfRot":"Drehen","alignL":"L","alignC":"M","alignR":"R","alignJ":"B","prop.color":"Textfarbe","prop.background-color":"Hintergrund","prop.opacity":"Deckkraft","prop.font-family":"Schriftart","prop.font-weight":"Schriftstärke","prop.font-style":"Schriftstil","prop.font-size":"Schriftgröße","prop.line-height":"Zeilenhöhe","prop.letter-spacing":"Zeichenabstand","prop.text-align":"Ausrichtung","prop.text-decoration":"Dekoration","prop.text-transform":"Groß-/Kleinschreibung","prop.width":"Breite","prop.height":"Höhe","prop.min-width":"Min. Breite","prop.max-width":"Max. Breite","prop.min-height":"Min. Höhe","prop.max-height":"Max. Höhe","prop.display":"Anzeige","prop.position":"Position","prop.top":"Oben","prop.right":"Rechts","prop.bottom":"Unten","prop.left":"Links","prop.z-index":"Ebene","prop.flex-direction":"Flex-Richtung","prop.flex-wrap":"Flex-Umbruch","prop.justify-content":"Hauptachse","prop.align-items":"Querachse","prop.align-content":"Inhaltsausrichtung","prop.gap":"Lücke","prop.row-gap":"Zeilenabstand","prop.column-gap":"Spaltenabstand","prop.overflow":"Überlauf","prop.margin-top":"Außenabstand oben","prop.margin-right":"Außenabstand rechts","prop.margin-bottom":"Außenabstand unten","prop.margin-left":"Außenabstand links","prop.padding-top":"Innenabstand oben","prop.padding-right":"Innenabstand rechts","prop.padding-bottom":"Innenabstand unten","prop.padding-left":"Innenabstand links","prop.border-width":"Rahmenbreite","prop.border-style":"Rahmenstil","prop.border-color":"Rahmenfarbe","prop.border-radius":"Eckenradius","prop.box-shadow":"Schatten","prop.transform":"Transformation","drawTool":"Zeichnen","drawTitle":"Freie Zeichenfläche","drawHint":"Über die Seite zeichnen. Esc beendet.","drawBrush":"Pinsel","drawErase":"Radierer","drawText":"Text","drawRect":"Rechteck","drawCircle":"Ellipse","drawArrow":"Pfeil","drawClear":"Zeichnungen löschen","drawExit":"Zeichenfläche verlassen","drawBlack":"Schwarz","drawRed":"Rot, für Korrekturen","drawBlue":"Blau, für Hervorhebungen","drawGreen":"Grün","drawShapes":"Formen","drawLine":"Linie","drawStep":"Schritt","drawUndo":"Rückgängig","drawRedo":"Wiederholen","adjustUndo":"Rückgängig","adjustRedo":"Wiederholen","drawSend":"Zum Chat hinzufügen","drawColor":"Farbe","drawWidth":"Stärke","drawThin":"Dünn","drawMedium":"Mittel","drawThick":"Stark","drawSentHint":"Zum Chat hinzugefügt. Wird mit deiner nächsten Nachricht gesendet.","drawShotFail":"Bildschirm konnte nicht aufgenommen werden","drawWhite":"Weiß","eyeTitle":"Pins ein-/ausblenden","statusTitle":"Live Review aktiv","toolbarMoveTitle":"Leiste bewegen (ziehen oder klicken zum Andocken · Doppelklick zum Zurücksetzen)","toolbarMoveAria":"Leiste bewegen","toolbarHiddenTitle":"Leiste einblenden","toolbarHideTitle":"Leiste ausblenden","toolbarDockedToast":"Leiste angedockt: {position}","pendingTitle":"Annotationen warten auf deinen nächsten Prompt im Chat","pendingCount":"{n} offen","restoredPins":"Redline: {n} Pin(s) wiederhergestellt","a11yAuditPage":"Barrierefreiheits-Audit der Seite","a11yAuditScanned":"{scanned} Elemente geprüft, {findings} Funde","a11yAuditNoIssues":"Keine Barrierefreiheitsprobleme in den geprüften Elementen gefunden.","a11yAuditGroupContrast":"Kontrast","a11yAuditGroupName":"Barrierefreier Name","a11yAuditGroupAlt":"Bild-Alt","a11yAuditGroupRole":"Rolle","a11yAuditGroupTargetSize":"Zielgröße","a11yAuditGroupOverflow":"Horizontaler Überlauf","a11yAuditIssuesCount":"{n} Probleme","title":"Zeige auf Seitenelemente — der Agent korrigiert den Code","lang":"Sprache","langDesc":"Sprache für Overlay und Chat-Karte. Auto folgt der App.","auto":"Auto (App-Sprache)","theme":"Design","themeDesc":"Aussehen des Overlays auf der Seite","themeDark":"Dunkel","themeLight":"Hell","themeContrast":"Hoher Kontrast","hotkeys":"Tastenkürzel","hotkeyComment":"Taste für Kommentarmodus","hotkeyAdjust":"Taste für Anpassungsmodus","hotkeyDraw":"Taste für Zeichenmodus","capture":"Hier klicken und Taste drücken","duplicateKey":"Dieses Kürzel wird bereits von einem anderen Modus verwendet.","screenshot":"Screenshot","screenshotDesc":"Jedem Pin einen zugeschnittenen Screenshot des Bereichs anhängen","pad":"Kontextabstand (px)","links":"Projekt","repo":"GitHub-Repository","issues":"Problem melden","saveError":"Einstellungen wurden nicht gespeichert","notLoaded":"Einstellungen konnten nicht gelesen werden und blieben unverändert","unreachable":"Redline-Dienst nicht erreichbar","savedNote":"Gespeichert","panelDrag":"Ziehen zum Verschieben · Doppelklick zum Zurücksetzen","tplTitle":"Kommentarvorlagen","tplDesc":"Ein-Klick-Texte für den Kommentar-Editor. Änderungen gelten nach dem Speichern.","tplAdd":"Vorlage hinzufügen","tplEdit":"Bearbeiten","tplRemove":"Entfernen","tplSave":"Speichern","tplCancel":"Abbrechen","tplEmpty":"Keine eigenen Vorlagen – Standardvorlagen werden genutzt.","tplReset":"Standard wiederherstellen","tplPlaceholder":"Vorlagentext","tourReplay":"Tour erneut anzeigen","tourReplayDesc":"Die Einführungstour erscheint auf der nächsten Seite mit Overlay.","hotkeyHidePins":"Taste zum Ausblenden von Pins","reservedKey":"„{k}“ ist vom Browser oder der App reserviert.","supportTitle":"Projekt auf GitHub mit Stern markieren","supportMessage":"Wenn dir das Overlay Zeit spart, dauert ein ⭐ auf GitHub nur Sekunden und hilft anderen.","starAction":"Stern auf GitHub","supportThanks":"Danke! Jeder Stern hilft dem Projekt, mehr Menschen zu erreichen.","supportDismiss":"Schließen","update.title":"Updates","update.checking":"Suche nach Updates…","update.current":"Du nutzt die neueste Version.","update.available":"Version {version} ist verfügbar.","update.installing":"Installiere {version}…","update.restart":"Version {version} installiert. Starte den Harness neu.","update.manual":"Version {version} verfügbar. Nicht via npm installiert; aktualisiere unter Einstellungen → Plugins.","update.failed":"Update-Prüfung fehlgeschlagen: {error}","update.version":"Version {version}","update.check":"Nach Updates suchen","update.install":"Jetzt aktualisieren","update.notes":"Versionshinweise","update.whatsNew":"Neuigkeiten","whatsNew.title":"Neu in {version}","whatsNew.close":"Schließen","whatsNew.star":"Gefällt dir Redline? ","whatsNew.starLink":"Gib einen Stern auf GitHub","whatsNew.starDismiss":"Nicht mehr fragen","support.star":"⭐","support.thanks":"Danke! Jeder Stern hilft dem Projekt, mehr Menschen zu erreichen.","alignCenter":"Zentriert","alignJustify":"Blocksatz","alignLeft":"Linksbündig","alignRight":"Rechtsbündig","all":"Alle","annotationFallback":"Annotation","annotationPinLabel":"Annotations-Pin","applyFix":"Anwenden & Pinnen","attachSpacing":"Box-Abstände","auditCheckAlt":"Fehlender Bild-Alt-Text","auditCheckContrast":"Geringer Textkontrast","auditCheckName":"Fehlender barrierefreier Name","auditCheckOverflow":"Horizontaler Überlauf","auditCheckTargetSize":"Klickziel zu klein","auditClean":"Keine Probleme in dieser Kategorie","auditCleanHint":"Alle geprüften Elemente haben diesen Test bestanden.","auditFixOverflowSummary":"Überlauf {excess} begrenzen ({after})","auditFixPropSummary":"Behebe {prop}: {before} → {after}","auditFixTargetSummary":"Klickziel anpassen {before} → ≥{after}","auditLiveFixComment":"Live-A11y-Fix ({check}): {detail}","auditMeasured":"Gemessen {val}","auditScanningProgress":"DOM wird geprüft… {p}%","auditTabAlt":"Alt","auditTabOverflow":"Überlauf","auditTabTarget":"Ziel","auditTitle":"A11y- & Überlauf-Audit","back":"Zurück","borderRadius":"Rahmen & Radius","boxScrubHint":"{prop} — links/rechts ziehen zum Anpassen, klicken zum Tippen","cancel":"Abbrechen","cancelRevert":"Abbrechen & Zurücksetzen","capturedPinContextAlt":"Aufgenommener Pin-Kontext","close":"Schließen","composerTitle":"Neue Redline-Notiz","confirmPin":"Bestätigen & Pinnen","copiedCss":"CSS-Patch kopiert","copiedSelector":"Selektor kopiert","cssChangesCount":"{n} CSS-Änderung(en)","delete":"Löschen","deletedPinToast":"Pin #{n} gelöscht","dictate":"Sprachdiktat","dimensions":"Abmessungen","directText":"Textinhalt","dragDock":"Ziehen zum Verschieben · Doppelklick zentriert","dragDockBrand":"Redline Atelier · Ziehen zum Verschieben","dragDrawDock":"Ziehen zum Verschieben der Zeichenleiste · Doppelklick zentriert","drawColorAmber":"Bernstein","drawColorBlue":"Kobalt","drawColorGreen":"Smaragd","drawColorPurple":"Violett","drawColorRed":"Zinnober","drawColorWhite":"Kreide","drawDockMoveAria":"Zeichenleiste verschieben","drawSelect":"Punkte auswählen & anpassen","drawStudioAria":"Vektor-Zeichenstudio","drawWidthBold":"Stark","drawWidthMed":"Mittel","drawWidthThin":"Dünn","duplicate":"Pin duplizieren","duplicatedPinToast":"Dupliziert als Pin #{n}","editNote":"Kommentar bearbeiten","elevationShadow":"Schatten & Höhe","fixAndPin":"Beheben & Pinnen","groupConfirm":"{n} kommentieren","groupedElementsCount":"{n} Elemente gruppiert","groupNoteTitle":"Gruppen-Feedback","hintAdjust":"Element anklicken für Box-Model, Tokens & CSS","hintAudit":"Kontrast, Alt-Text, Klickziele & Überlauf prüfen","hintComment":"Beliebiges Element anklicken · Alt halten zum Messen","hintDraw":"Vektor-Skizzen · Shift für 15°-Raster · Esc beendet","hintGroup":"Mehrere Elemente auswählen und gemeinsam annotieren","hintRuler":"Über Elemente fahren für Margin, Padding & Flex-Gaps","hintViewport":"Vorschau-Viewport aktiv","imgScaleDownscaled":"verkleinert","imgScaleUpscaled":"vergrößert","imgTelemetryLine":"Original {nw}×{nh} · Gerendert {rw}×{rh}{scale}","inspect":"Inspizieren","jump":"Springen","layoutFlow":"Layout & Fluss","ledgerEmpty":"Keine Pins in dieser Ansicht","ledgerEmptyHint":"Drücke C zum Annotieren oder V für Live-CSS-Bearbeitungen.","ledgerTitle":"Pin-Übersicht","linkMarginSides":"Alle Außenabstände koppeln","linkPaddingSides":"Alle Innenabstände koppeln","liveFixApplied":"Live-Fix angewendet ({prop}) · Pin #{n}","modeAdjust":"Style-Werkbank","modeAudit":"A11y-Audit","modeComment":"Kommentar","modeDraw":"Zeichenstudio","modeGroup":"Gruppe","next":"Weiter","noPropMatches":"Keine passenden CSS-Eigenschaften","note":"Feedback-Notiz","open":"Offen","pastedReferenceAlt":"Eingefügte Referenz","pause":"Pause","pinAriaLabel":"Pin {n}: {label}","pinKindComment":"Kommentar","pinKindGroup":"Gruppe","pinKindStyle":"Stil","pinNumberLabel":"Pin #{n}","pinSaved":"Pin #{n} an Agent gesendet","pinWord":"Pin","pinsCount":"{n} Pins","play":"Abspielen","previewFix":"Vorschau","primaryToolsAria":"Hauptwerkzeuge","redo":"Wiederholen","removeImage":"Bild entfernen","rescan":"Neu prüfen","reset":"Zurücksetzen","resolve":"Erledigen","resolvedStatus":"Erledigt","ruler":"Optisches Lineal","save":"Speichern","scrubMarginHint":"Links/rechts ziehen für alle Außenabstände","scrubPaddingHint":"Links/rechts ziehen für alle Innenabstände","searchProps":"Eigenschaften filtern (z. B. padding, radius, shadow)…","sendPin":"Pin senden","sendSketch":"Skizze senden","sketchSent":"Skizze an Agent gesendet","skip":"Überspringen","spotlight":"Fokus-Spotlight umschalten","styleAdjustedComment":"{n} Stileigenschaft(en) angepasst","styleInspectionNote":"Stil-Inspektionsnotiz","styleNotePlaceholder":"Optionale Notiz für den Agenten…","styleWorkbench":"Style-Werkbank","surfaceColor":"Farben & Tokens","tabLayout":"Layout","tabTypeFx":"Typo & FX","tabVisual":"Visuell","tfScale":"Skalierung","themeChanged":"Design: {name}","themeNameDark":"Obsidian Studio","themeNameHc":"Hoher Kontrast AAA","themeNameLight":"Alabaster Paper","tmplContrastLabel":"Kontrast beheben","tmplContrastText":"Textkontrast für WCAG AA (4,5:1+) erhöhen.","tmplCopyLabel":"Text schärfen","tmplCopyText":"Text kürzen und klarer formulieren für schnelleres Erfassen.","tmplMobileLabel":"Mobil-Umbruch","tmplMobileText":"Zeilenumbruch mobil prüfen und horizontalen Überlauf verhindern.","tmplSpacingLabel":"Abstand straffen","tmplSpacingText":"Innenabstand und Ausrichtung an den umliegenden Rhythmus anpassen.","toggleOff":"Aus","toggleOn":"An","toolAudit":"A11y- & Überlauf-Audit der Seite","toolbarAria":"Redline Atelier Werkzeugleiste","toolGroup":"Mehrfach-Auswahl gruppieren","toolLedger":"Pin-Übersicht","toolRuler":"Optisches Box-Model-Lineal","toolThemeCycle":"Design: {theme} (klicken zum Wechseln)","tourAgentHandoff":"AGENT-ÜBERGABE","tourAppliedBadge":"Angewendet ✓","tourBoxModelStudio":"BOX-MODEL-STUDIO","tourCssBeforeAfter":"CSS VORHER → NACHHER","tourDialogLabel":"Redline Atelier Produkttour","tourDomMeta":"DOM + 2x Screenshot","tourDragScrub":"Ziehen zum Anpassen","tourKicker1":"01 / ZEIGEN & ANNOTIEREN","tourKicker2":"02 / BOX-MODEL-STUDIO","tourKicker3":"03 / LIVE-A11Y & 3-PUNKT-VEKTOR","tourKicker4":"04 / MAGNET-INSEL & ÜBERGABE","tourLiveAudit":"LIVE-A11Y-AUDIT","tourLiveElement":"LIVE-ELEMENT","tourMagneticSnap":"MAGNETISCHES ANDOCKEN","tourMockCta":"Workspace upgraden","tourMockSub":"Unbegrenzte Browser-Redlines & Diffs","tourSampleBilling":"Quartalsabrechnung Übersicht","tourSampleCanvasLabel":"Kontrast auf AA+ erhöhen","tourSampleNote":"Button-Kontrast erhöhen & Radius auf 12px","tourSentBadge":"An Agent gesendet","tourStart":"Redlining starten","tourStep1Desc":"Drücke C für echte DOM-Knoten, diktiere oder schreibe Feedback und sende Selektor + 2× Screenshot direkt an deinen Coding-Agenten.","tourStep1Title":"Auf jedes Element zeigen & nummerierten Pin setzen","tourStep2Desc":"Drücke V für die Style-Werkbank – ziehe direkt auf Margin/Padding-Feldern für Live-Pixel und exakte Vorher/Nachher-CSS-Diffs.","tourStep2Title":"Abstände per Ziehen anpassen & Live-CSS-Diffs bearbeiten","tourStep3Desc":"Klicke im Audit (A) auf Beheben & Pinnen für Live-Kontrastfixes oder drücke D für 3-Punkt-Kurvenpfeile und Direkttext auf der Zeichenfläche.","tourStep3Title":"A11y-Fixes live anwenden & direkt auf der Fläche skizzieren","tourStep4Desc":"Ziehe die schwebende Leiste mit milchglasartiger Vorschau an jeden Rand und verwalte alle Pins, Fixes und Skizzen in der Übersicht (L).","tourStep4Title":"Leiste überall magnetisch andocken & sauberes JSON liefern","tourSyncedBadge":"SYNCHRON","tourTab1":"01 Pin","tourTab2":"02 Stil","tourTab3":"03 Audit & Zeichnen","tourTab4":"04 Dock & Agent","tourTimeline":"Vorschau-Zeitleiste","tourTryAudit":"A11y-Audit öffnen (A)","tourTryLedger":"Pin-Übersicht öffnen (L)","tourTryPin":"Pin-Modus testen (C)","tourTryStyle":"Style-Werkbank öffnen (V)","tourVectorText":"3-PUNKT-VEKTOR & TEXT","transformFx":"Transform-FX","tweakStyle":"CSS anpassen","typography":"Typografie","visualBoxModel":"Interaktives Box-Model","vpDesktop":"Desktop","vpLaptop":"Laptop","vpMobile":"Mobil","vpTablet":"Tablet"},"ja":{"pickHint":"任意の要素をクリックしてプロンプトを追加 · Esc でキャンセル","adjustHint":"調整したい要素をクリック · Esc でキャンセル","commentTool":"コメント","commentTitle":"コメント","adjustTool":"調整","adjustTitle":"調整","composerPlaceholder":"ここをどう変更しますか？","sendTitle":"アノテーションを保存 (Enter)","shotOn":"スクリーンショット添付済み","composerClose":"閉じてコメントをキャンセル","pasteTooLarge":"画像が大きすぎます（最大 4 MB）","pasteRemove":"添付画像を削除","charCountHint":"300文字以内を推奨","undo":"元に戻す","pseudoElement":"要素","cssPastedApplied":"{n} 件の調整を適用しました","cssPastedIgnored":"{n} 個の値を無視しました","eyedropper":"ページから色を抽出","eyedropperPickHint":"キャプチャから色をサンプル（近似） · Esc でキャンセル","eyedropperFail":"色抽出用のページキャプチャに失敗しました","templatesLabel":"テンプレート","templateAlignDesign":"デザインに揃える","templateReduceSpacing":"余白を詰める","templateIncreaseContrast":"コントラストを上げる","templateFixOverflow":"オーバーフローを修正","templateExplainWhy":"問題である理由を説明","attachesTo":"セッションチャットに添付されます","savedHint":"保存しました。入力欄上のカードの「送信」で送れます","saveFailed":"保存に失敗しました: ","editComment":"コメントを編集…","saveEdit":"編集を保存","resolved":"解決済みにする","reopen":"再開","del":"削除","pinStale":"対象要素が見つかりません。ピンが古くなっています。マーカーをドラッグして再固定してください。","ambiguousSelectorWarning":"このセレクタはページ上の {n} 個の要素に一致します。","ambiguousSelectorDetail":"セレクタ: {selector}","focusMode":"フォーカス","focusModeExit":"フォーカス終了","focusModeActive":"フォーカス中: {label}。Esc で終了。","focusModeDismiss":"フォーカスモードを閉じる","duplicatePin":"複製","duplicateHint":"このピンを複製する要素をクリック。Esc でキャンセル。","duplicateDone":"ピンを複製しました。","pinDimensions":"サイズ","ancestorTrail":"親要素をクリックして再固定","copyCss":"CSS をコピー","cssCopied":"CSS をクリップボードにコピーしました","cssCopyFailed":"CSS をコピーできませんでした","copySelector":"セレクタをコピー","selectorCopied":"セレクタをコピーしました","tokenSuggestions":"デザイントークン","a11yTitle":"アクセシビリティ","imgDetails":"画像の詳細","unitToggle":"px / rem を切り替え","viewportCustomHint":"200–4000 px","viewportCustomAdd":"カスタム幅を保存","viewportCustomInvalid":"幅は 200〜4000 px の範囲で指定してください","dictateTitle":"音声でコメントを入力","dictateListening":"聞き取り中…","dictateDenied":"マイクへのアクセスが拒否されました","dictateError":"音声入力に失敗しました","dictateUnsupported":"このブラウザは音声入力に対応していません","tourSkip":"スキップ","tourNext":"次へ","tourFinish":"完了","tourComment":"コメントモード：要素を指して変更内容を書き込めます。","tourAdjust":"調整モード：元に戻す・やり直し付きでスタイルをライブ編集できます。","tourDraw":"描画モード：ブラシや消しゴムでページ上に直接スケッチできます。","tourSend":"コメントを送ると、エージェントが解決するまでここに保留件数が表示されます。","imgDetailsFormat":"形式","imgDetailsSize":"オリジナル → 表示サイズ","imgDetailsUpscaled":"表示より小さい解像度で配信（{p}% 拡大）","imgDetailsDownscaled":"表示より大きい解像度で配信（{p}% 縮小）","imgDetailsAltMissing":"alt 属性がありません","a11yContrast":"テキストコントラスト","a11yAccessibleName":"アクセシブル名","a11yImgAlt":"画像の alt","a11yRole":"ロール","a11yTargetSize":"ターゲットサイズ","a11yPass":"合格","a11yFail":"不合格","a11yWarn":"警告","a11yUnknown":"不明","a11yNotApplicable":"対象外","a11yFixApply":"適用","a11yFixDiscard":"破棄","a11yFixContrastProposal":"コントラスト {before} → {after}（比率 {ratioBefore} → {ratioAfter}）","a11yFixAltProposal":"代替テキスト: {value}","a11yFixApplied":"修正を適用しました。","a11yFixDiscarded":"修正を破棄しました。","pinDeleted":"アノテーションを削除しました。","a11yNoAutoFix":"このチェックには自動修正がありません。","a11yFixContrastUnavailable":"この背景色では 4.5:1 のコントラスト比を達成できません。背景を変更してください。","auditFixComment":"アクセシビリティ修正（テキストコントラスト）","auditFixCommentAlt":"アクセシビリティ修正（画像の代替テキスト）","groupBtn":"グループ","groupHint":"要素をクリックして選択し、Enter で確定","groupCreated":"グループを作成しました","viewportLabel":"プレビュー幅","viewportReset":"全幅","rulerOnTitle":"ルーラーON：Alt キーを押しながら計測","rulerOffTitle":"ルーラーOFF","rulerAria":"ルーラー","rulerAnchorHint":"Alt を押しながらホバーで計測 · C でコメント · Esc でクリア","rulerMeasureSuffix":"Alt で計測","rulerParent":"親要素","rulerSpacingTitle":"余白情報を送信しない","rulerSpacingAria":"余白情報を削除","inspectorStates":"状態","quality":"キャプチャ品質","qualityDesc":"JPEG 品質と切り抜き画像の最大サイズ","qualityLight":"軽量","qualityStandard":"標準","qualityHigh":"高画質","timeout":"キャプチャタイムアウト (秒)","timeoutDesc":"処理が遅い場合に簡易切り抜きへ切り替えるまでの秒数。0 は無制限。","captureRunning":"ページをキャプチャ中…","captureSimplified":"画像なしでキャプチャ中…","captureCancel":"キャンセル","captureTimeoutFallback":"キャプチャがタイムアウトしました。画像なしで再試行中","captureTimeoutFailed":"キャプチャが時間内に完了しませんでした","auditCancel":"キャンセル","auditPartial":"一部結果のみ：監査が中断されました","auditLimit":"監査要素の上限","auditLimitDesc":"ページ監査でチェックする最大要素数（50〜2000）","drawDock":"描画バーの位置","drawDockDesc":"描画ツールバーをドッキングする場所","drawDockLeft":"左（縦）","drawDockTop":"上（横）","drawDockRight":"右（縦）","drawDockBottom":"下（メインバーの上）","toolbarDock":"ツールバーの位置","toolbarDockDesc":"メインツールバーをドッキングする場所","toolbarHide":"メインツールバーを隠す","toolbarHideDesc":"ツールバーを小さなハンドルに折りたたむ","mainToolbarDock":"ツールバーの位置","mainToolbarDockDesc":"メインツールバーをドッキングする場所","mainToolbarDockBottomLeft":"左下","mainToolbarDockBottomCenter":"下中央","mainToolbarDockBottomRight":"右下","mainToolbarDockTopLeft":"左上","mainToolbarDockTopCenter":"上中央","mainToolbarDockTopRight":"右上","mainToolbarHide":"メインツールバーを隠す","mainToolbarHideDesc":"ツールバーを小さなハンドルに折りたたむ","inspectorFilterPlaceholder":"プロパティを絞り込み","inspectorFilterNoResults":"一致するプロパティがありません","inspectorFilterClear":"フィルターをクリア","viewPending":"保留中のアノテーションを表示","sendNow":"今すぐエージェントにアノテーションを送信","sendBtn":"送信","discard":"アノテーションを破棄","removePin":"このピンを削除","noComment":"（コメントなし）","panelClose":"閉じる（プレビューを破棄）","commentOptional":"コメント（スタイル調整がある場合は任意）","cancelBtn":"キャンセル","confirmBtn":"✓ 確定","resetPrefix":"元に戻す · ","dragHint":"ドラッグで調整","presets":"プリセット","linkOn":"リンク解除","linkOff":"値をリンク","rawHint":"生の値（CSS 構文）","adjustSaved":"調整を保存しました。次のプロンプトに添付されます。","deliveredToast":"メッセージとともにアノテーションを送信しました","secText":"テキスト","secFill":"塗りつぶし","secTypography":"タイポグラフィ","secSize":"サイズとレイアウト","secSpacing":"余白","secBorder":"枠線","secConstraints":"制約と配置","secEffects":"エフェクト","sizeWH":"幅 × 高さ","marginQ":"マージン","paddingQ":"パディング","radiusQ":"角丸","styleBold":"太字","styleItalic":"斜体","styleUnderline":"下線","shadowSX":"オフセット X","shadowSY":"オフセット Y","shadowBlur":"ぼかし","shadowSpread":"広がり","shadowColor":"色","shadowInset":"内側","tfTX":"移動 X","tfTY":"移動 Y","tfSX":"拡大 X","tfSY":"拡大 Y","tfRot":"回転","alignL":"左","alignC":"中","alignR":"右","alignJ":"両","prop.color":"文字色","prop.background-color":"背景色","prop.opacity":"不透明度","prop.font-family":"フォント","prop.font-weight":"太さ","prop.font-style":"フォントスタイル","prop.font-size":"文字サイズ","prop.line-height":"行間","prop.letter-spacing":"文字間隔","prop.text-align":"揃え","prop.text-decoration":"装飾","prop.text-transform":"大文字/小文字","prop.width":"幅","prop.height":"高さ","prop.min-width":"最小幅","prop.max-width":"最大幅","prop.min-height":"最小高さ","prop.max-height":"最大高さ","prop.display":"表示形式","prop.position":"配置","prop.top":"上","prop.right":"右","prop.bottom":"下","prop.left":"左","prop.z-index":"重なり順","prop.flex-direction":"Flex 方向","prop.flex-wrap":"Flex 折り返し","prop.justify-content":"主軸揃え","prop.align-items":"交差軸揃え","prop.align-content":"複数行揃え","prop.gap":"間隔","prop.row-gap":"行間隔","prop.column-gap":"列間隔","prop.overflow":"オーバーフロー","prop.margin-top":"上マージン","prop.margin-right":"右マージン","prop.margin-bottom":"下マージン","prop.margin-left":"左マージン","prop.padding-top":"上パディング","prop.padding-right":"右パディング","prop.padding-bottom":"下パディング","prop.padding-left":"左パディング","prop.border-width":"枠線の太さ","prop.border-style":"枠線の種類","prop.border-color":"枠線の色","prop.border-radius":"角丸","prop.box-shadow":"影","prop.transform":"変形","drawTool":"描画","drawTitle":"自由キャンバス","drawHint":"ページ上に描画します。Esc で終了。","drawBrush":"ブラシ","drawErase":"消しゴム","drawText":"テキスト","drawRect":"長方形","drawCircle":"楕円","drawArrow":"矢印","drawClear":"描画をクリア","drawExit":"キャンバスを終了","drawBlack":"黒","drawRed":"赤（修正用）","drawBlue":"青（強調用）","drawGreen":"緑","drawShapes":"図形","drawLine":"直線","drawStep":"ステップ","drawUndo":"元に戻す","drawRedo":"やり直し","adjustUndo":"元に戻す","adjustRedo":"やり直し","drawSend":"チャットに追加","drawColor":"色","drawWidth":"太さ","drawThin":"細い","drawMedium":"標準","drawThick":"太い","drawSentHint":"チャットに追加しました。次のメッセージと一緒に送信されます。","drawShotFail":"画面をキャプチャできませんでした","drawWhite":"白","eyeTitle":"ピンの表示/非表示","statusTitle":"Live Review 稼働中","toolbarMoveTitle":"ツールバーを移動（ドラッグまたはクリックで固定 · ダブルクリックでリセット）","toolbarMoveAria":"ツールバーを移動","toolbarHiddenTitle":"ツールバーを表示","toolbarHideTitle":"ツールバーを隠す","toolbarDockedToast":"ツールバーを固定しました：{position}","pendingTitle":"次のチャットプロンプトを待機中のアノテーション","pendingCount":"{n} 件保留","restoredPins":"Redline: {n} 件のピンを復元しました","a11yAuditPage":"ページのアクセシビリティ監査","a11yAuditScanned":"{scanned} 要素を検査、{findings} 件検出","a11yAuditNoIssues":"検査した要素にアクセシビリティの問題は見つかりませんでした。","a11yAuditGroupContrast":"コントラスト","a11yAuditGroupName":"アクセシブル名","a11yAuditGroupAlt":"画像の alt","a11yAuditGroupRole":"ロール","a11yAuditGroupTargetSize":"ターゲットサイズ","a11yAuditGroupOverflow":"水平オーバーフロー","a11yAuditIssuesCount":"{n} 件の問題","title":"ページ上の要素を指すだけで、エージェントがコードを修正","lang":"言語","langDesc":"オーバーレイとチャットカードの言語。自動はアプリ設定に従います。","auto":"自動（アプリに従う）","theme":"テーマ","themeDesc":"ページ上でのオーバーレイの見た目","themeDark":"ダーク","themeLight":"ライト","themeContrast":"ハイコントラスト","hotkeys":"ショートカット","hotkeyComment":"コメントモードキー","hotkeyAdjust":"調整モードキー","hotkeyDraw":"描画モードキー","capture":"ここをクリックしてキーを押してください","duplicateKey":"このショートカットは他のモードで使用中です。","screenshot":"スクリーンショット","screenshotDesc":"各ピンにマーク領域の切り抜きスクリーンショットを添付","pad":"コンテキスト余白 (px)","links":"プロジェクト","repo":"GitHub リポジトリ","issues":"不具合を報告","saveError":"設定を保存できませんでした","notLoaded":"サービスから設定を読み込めなかったため変更されませんでした","unreachable":"Redline サービスに接続できません","savedNote":"保存済み","panelDrag":"ドラッグで移動 · ダブルクリックでリセット","tplTitle":"コメントテンプレート","tplDesc":"コメント欄へワンクリック挿入する定型文。保存後に反映されます。","tplAdd":"テンプレートを追加","tplEdit":"編集","tplRemove":"削除","tplSave":"保存","tplCancel":"キャンセル","tplEmpty":"カスタムテンプレートはありません（組み込みを使用）。","tplReset":"デフォルトに戻す","tplPlaceholder":"テンプレート文","tourReplay":"ツアーを再表示","tourReplayDesc":"次にオーバーレイが読み込まれたページでツアーが表示されます。","hotkeyHidePins":"ピン非表示キー","reservedKey":"「{k}」はブラウザまたはアプリで予約されているため使用できません。","supportTitle":"GitHub でスターを付ける","supportMessage":"Redline が作業の短縮に役立ったら、GitHub で ⭐ を付けて応援してもらえると励みになります。","starAction":"GitHub でスター","supportThanks":"ありがとうございます！スターがプロジェクトを広める力になります。","supportDismiss":"閉じる","update.title":"アップデート","update.checking":"更新を確認中…","update.current":"最新バージョンです。","update.available":"バージョン {version} が利用可能です。","update.installing":"{version} をインストール中…","update.restart":"バージョン {version} をインストールしました。ハーネスを再起動してください。","update.manual":"バージョン {version} が利用可能です。npm 経由ではないため、設定 → プラグインから更新してください。","update.failed":"更新確認に失敗しました: {error}","update.version":"バージョン {version}","update.check":"更新を確認","update.install":"今すぐ更新","update.notes":"リリースノート","update.whatsNew":"新機能","whatsNew.title":"{version} の新機能","whatsNew.close":"閉じる","whatsNew.star":"Redline を気に入りましたか？ ","whatsNew.starLink":"GitHub でスターを付ける","whatsNew.starDismiss":"今後表示しない","support.star":"⭐","support.thanks":"ありがとうございます！スターがプロジェクトを広める力になります。","alignCenter":"中央揃え","alignJustify":"両端揃え","alignLeft":"左揃え","alignRight":"右揃え","all":"すべて","annotationFallback":"アノテーション","annotationPinLabel":"アノテーションピン","applyFix":"適用してピン留め","attachSpacing":"ボックス余白","auditCheckAlt":"画像の alt テキスト不足","auditCheckContrast":"テキストのコントラスト不足","auditCheckName":"アクセシブル名がありません","auditCheckOverflow":"水平オーバーフロー","auditCheckTargetSize":"タップ領域が小さすぎます","auditClean":"このカテゴリに問題はありません","auditCleanHint":"検査したすべての要素がこのチェックに合格しました。","auditFixOverflowSummary":"{excess} のオーバーフローを制限（{after}）","auditFixPropSummary":"{prop} を修正：{before} → {after}","auditFixTargetSummary":"ターゲットをリサイズ {before} → ≥{after}","auditLiveFixComment":"A11y ライブ修正 ({check}): {detail}","auditMeasured":"実測 {val}","auditScanningProgress":"DOM を検査中… {p}%","auditTabAlt":"Alt","auditTabOverflow":"オーバーフロー","auditTabTarget":"ターゲット","auditTitle":"A11y・オーバーフロー監査","back":"戻る","borderRadius":"枠線と角丸","boxScrubHint":"{prop} — 左右ドラッグで調整、クリックで入力","cancel":"キャンセル","cancelRevert":"キャンセルして戻す","capturedPinContextAlt":"キャプチャされたピンコンテキスト","close":"閉じる","composerTitle":"新しい Redline メモ","confirmPin":"確定してピン留め","copiedCss":"CSS パッチをコピーしました","copiedSelector":"セレクタをコピーしました","cssChangesCount":"{n} 件の CSS 変更","delete":"削除","deletedPinToast":"ピン #{n} を削除しました","dictate":"音声入力","dimensions":"サイズ","directText":"テキスト内容","dragDock":"ドラッグで移動 · ダブルクリックで中央に戻す","dragDockBrand":"Redline Atelier · ドラッグで移動","dragDrawDock":"ドラッグで描画バーを移動 · ダブルクリックで中央に戻す","drawColorAmber":"アンバー","drawColorBlue":"コバルト","drawColorGreen":"エメラルド","drawColorPurple":"バイオレット","drawColorRed":"バーミリオン","drawColorWhite":"チョーク","drawDockMoveAria":"描画バーを移動","drawSelect":"ポイントを選択・調整","drawStudioAria":"ベクター描画スタジオ","drawWidthBold":"太い","drawWidthMed":"標準","drawWidthThin":"細い","duplicate":"ピンを複製","duplicatedPinToast":"ピン #{n} として複製しました","editNote":"コメントを編集","elevationShadow":"影とエレベーション","fixAndPin":"修正してピン留め","groupConfirm":"{n} 件にコメント","groupedElementsCount":"{n} 要素をグループ化","groupNoteTitle":"グループフィードバック","hintAdjust":"要素をクリックして Box Model・トークン・CSS を確認","hintAudit":"コントラスト・alt・タップ領域・オーバーフローを検査","hintComment":"要素をクリックしてピン配置 · Alt 押下で距離を計測","hintDraw":"ベクター描画 · Shift 押下で15°スナップ · Esc で終了","hintGroup":"複数の要素を選んでまとめてアノテーション","hintRuler":"ホバーして Margin・Padding・Flex Gap を確認","hintViewport":"プレビュー幅が有効です","imgScaleDownscaled":"縮小表示","imgScaleUpscaled":"拡大表示","imgTelemetryLine":"オリジナル {nw}×{nh} · 表示 {rw}×{rh}{scale}","inspect":"検査","jump":"移動","layoutFlow":"レイアウトとフロー","ledgerEmpty":"このビューにピンはありません","ledgerEmptyHint":"C で要素にコメント、V でライブ CSS 編集を記録できます。","ledgerTitle":"ピン一覧","linkMarginSides":"すべてのマージン辺をリンク","linkPaddingSides":"すべてのパディング辺をリンク","liveFixApplied":"ライブ修正を適用 ({prop}) · ピン #{n}","modeAdjust":"スタイルワークベンチ","modeAudit":"A11y 監査","modeComment":"コメント","modeDraw":"描画スタジオ","modeGroup":"グループ","next":"次へ","noPropMatches":"一致する CSS プロパティがありません","note":"フィードバックメモ","open":"未解決","pastedReferenceAlt":"貼り付けた参照画像","pause":"一時停止","pinAriaLabel":"ピン {n}: {label}","pinKindComment":"コメント","pinKindGroup":"グループ","pinKindStyle":"スタイル","pinNumberLabel":"ピン #{n}","pinSaved":"ピン #{n} をエージェントへ送信しました","pinWord":"ピン","pinsCount":"{n} 件のピン","play":"再生","previewFix":"修正をプレビュー","primaryToolsAria":"メインツール","redo":"やり直し","removeImage":"画像を削除","rescan":"再スキャン","reset":"リセット","resolve":"解決","resolvedStatus":"解決済み","ruler":"光学ルーラー","save":"保存","scrubMarginHint":"左右ドラッグですべてのマージンを一括調整","scrubPaddingHint":"左右ドラッグですべてのパディングを一括調整","searchProps":"プロパティを検索（例: padding, radius, shadow）…","sendPin":"ピンを送信","sendSketch":"スケッチを送信","sketchSent":"スケッチをエージェントへ送信しました","skip":"スキップ","spotlight":"フォーカススポットライト切替","styleAdjustedComment":"{n} 件のスタイルプロパティを調整","styleInspectionNote":"スタイル検査メモ","styleNotePlaceholder":"エージェントへの補足メモ（任意）…","styleWorkbench":"スタイルワークベンチ","surfaceColor":"カラーとトークン","tabLayout":"レイアウト","tabTypeFx":"文字と FX","tabVisual":"ビジュアル","tfScale":"スケール","themeChanged":"テーマ: {name}","themeNameDark":"オブシディアン・スタジオ","themeNameHc":"ハイコントラスト AAA","themeNameLight":"アラバスター・ペーパー","tmplContrastLabel":"コントラスト修正","tmplContrastText":"WCAG AA（4.5:1 以上）を満たすよう文字コントラストを高めてください。","tmplCopyLabel":"文言を洗練","tmplCopyText":"素早く読み取れるよう、この文言を簡潔で分かりやすく整えてください。","tmplMobileLabel":"モバイル折り返し","tmplMobileText":"モバイル幅での折り返しを確認し、水平オーバーフローを防いでください。","tmplSpacingLabel":"余白を調整","tmplSpacingText":"周囲のリズムに合うよう、パディングと配置を整えてください。","toggleOff":"オフ","toggleOn":"オン","toolAudit":"ページの A11y・オーバーフロー監査","toolbarAria":"Redline Atelier ツールバー","toolGroup":"複数要素グループ","toolLedger":"ピン一覧","toolRuler":"光学 Box-Model ルーラー","toolThemeCycle":"テーマ: {theme}（クリックで切替）","tourAgentHandoff":"エージェント連携","tourAppliedBadge":"適用済み ✓","tourBoxModelStudio":"BOX-MODEL スタジオ","tourCssBeforeAfter":"CSS 変更前後","tourDialogLabel":"Redline Atelier プロダクトツアー","tourDomMeta":"DOM + 2x スクリーンショット","tourDragScrub":"ドラッグで調整","tourKicker1":"01 / 指してアノテーション","tourKicker2":"02 / BOX-MODEL スタジオ","tourKicker3":"03 / ライブ A11Y と 3点ベクター","tourKicker4":"04 / マグネットドックと連携","tourLiveAudit":"ライブ A11Y 監査","tourLiveElement":"ライブ要素","tourMagneticSnap":"マグネット吸着","tourMockCta":"ワークスペースをアップグレード","tourMockSub":"無制限のブラウザ修正指示と CSS 差分","tourSampleBilling":"四半期ごとの請求サマリー","tourSampleCanvasLabel":"コントラストを AA+ へ","tourSampleNote":"ボタンのコントラストを上げ角丸を 12px に","tourSentBadge":"エージェントへ送信済み","tourStart":"レビューを始める","tourStep1Desc":"C キーで実際の DOM ノードを指定し、音声またはテキストで入力すると、セレクタと 2× スクリーンショットがそのままエージェントへ届きます。","tourStep1Title":"任意の要素を指して番号付きピンを配置","tourStep2Desc":"V キーでスタイルワークベンチを開き、Margin/Padding 上を直接ドラッグしてリアルタイムに調整。正確な変更前後 CSS 差分を出力します。","tourStep2Title":"ドラッグで余白を調整しライブ CSS 差分を生成","tourStep3Desc":"監査ドロワー (A) の「修正してピン留め」でページ上にコントラスト修正を即時適用。D キーで 3 点曲線矢印やキャンバス直接テキスト描画もできます。","tourStep3Title":"A11y 修正をライブ適用しキャンバスへ直接描画","tourStep4Desc":"すりガラスの着地プレビュー付きでドックを画面の好きな位置へ吸着でき、すべてのピン・修正・スケッチをピン一覧 (L) で管理できます。","tourStep4Title":"好きな位置へマグネット固定しクリーンな JSON を出力","tourSyncedBadge":"同期済み","tourTab1":"01 ピン","tourTab2":"02 スタイル","tourTab3":"03 監査と描画","tourTab4":"04 ドックと連携","tourTimeline":"プレビュータイムライン","tourTryAudit":"A11y 監査を実行 (A)","tourTryLedger":"ピン一覧を開く (L)","tourTryPin":"ピンモードを試す (C)","tourTryStyle":"スタイルワークベンチを試す (V)","tourVectorText":"3点ベクターとテキスト","transformFx":"変形 FX","tweakStyle":"CSS を調整","typography":"タイポグラフィ","visualBoxModel":"インタラクティブ Box Model","vpDesktop":"デスクトップ","vpLaptop":"ノート PC","vpMobile":"モバイル","vpTablet":"タブレット"},"zh":{"pickHint":"点击页面元素以附加提示 · Esc 取消","adjustHint":"点击要调整的元素 · Esc 取消","commentTool":"评论","commentTitle":"评论","adjustTool":"调整","adjustTitle":"调整","composerPlaceholder":"这里要改什么？","sendTitle":"保存标注 (Enter)","shotOn":"已附加截图","composerClose":"关闭并取消评论","pasteTooLarge":"图片过大（上限 4 MB）","pasteRemove":"移除附加图片","charCountHint":"建议不超过 300 个字符","undo":"撤销","pseudoElement":"元素","cssPastedApplied":"已应用 {n} 项调整","cssPastedIgnored":"忽略 {n} 个值","eyedropper":"从页面取色","eyedropperPickHint":"在截图上取样颜色（近似值） · Esc 取消","eyedropperFail":"无法截取页面来取色","templatesLabel":"模板","templateAlignDesign":"与设计对齐","templateReduceSpacing":"减少间距","templateIncreaseContrast":"提高对比度","templateFixOverflow":"修复溢出","templateExplainWhy":"说明为什么这是个问题","attachesTo":"附加到会话聊天","savedHint":"已保存。使用 composer 上方卡片的发送按钮派发","saveFailed":"保存失败：","editComment":"编辑评论…","saveEdit":"保存编辑","resolved":"标记已解决","reopen":"重新打开","del":"删除","pinStale":"未找到目标。图钉已失效。拖动标记以重新锚定。","ambiguousSelectorWarning":"此选择器匹配页面上的 {n} 个元素。","ambiguousSelectorDetail":"选择器：{selector}","focusMode":"聚焦","focusModeExit":"退出聚焦","focusModeActive":"聚焦中：{label}。按 Esc 退出。","focusModeDismiss":"关闭聚焦模式","duplicatePin":"复制","duplicateHint":"点击某个元素以复制此 pin。按 Esc 取消。","duplicateDone":"Pin 已复制。","pinDimensions":"尺寸","ancestorTrail":"点击祖先元素重新锚定","copyCss":"复制 CSS","cssCopied":"CSS 已复制到剪贴板","cssCopyFailed":"无法复制 CSS","copySelector":"复制选择器","selectorCopied":"选择器已复制","tokenSuggestions":"设计令牌","a11yTitle":"无障碍","imgDetails":"图片详情","unitToggle":"切换 px / rem","viewportCustomHint":"200–4000 px","viewportCustomAdd":"保存自定义宽度","viewportCustomInvalid":"宽度必须在 200 到 4000 px 之间","dictateTitle":"口述评论","dictateListening":"正在聆听…","dictateDenied":"麦克风访问被拒绝","dictateError":"口述失败","dictateUnsupported":"此浏览器不支持口述","tourSkip":"跳过","tourNext":"下一步","tourFinish":"完成","tourComment":"评论模式：指向任意元素并写下要修改的内容。","tourAdjust":"调整模式：实时编辑样式，支持撤销与重做。","tourDraw":"绘制模式：用画笔和橡皮在页面上涂画。","tourSend":"发送评论后，待处理计数会显示在这里，直到智能体处理完成。","imgDetailsFormat":"格式","imgDetailsSize":"原始 → 渲染","imgDetailsUpscaled":"原图小于显示尺寸（放大 {p}%）","imgDetailsDownscaled":"原图大于显示尺寸（缩小 {p}%）","imgDetailsAltMissing":"缺少 alt 属性","a11yContrast":"文字对比度","a11yAccessibleName":"可访问名称","a11yImgAlt":"图片 alt","a11yRole":"角色","a11yTargetSize":"目标尺寸","a11yPass":"通过","a11yFail":"未通过","a11yWarn":"警告","a11yUnknown":"未知","a11yNotApplicable":"不适用","a11yFixApply":"应用","a11yFixDiscard":"放弃","a11yFixContrastProposal":"对比度 {before} → {after}（比值 {ratioBefore} → {ratioAfter}）","a11yFixAltProposal":"替代文本：{value}","a11yFixApplied":"修复已应用。","a11yFixDiscarded":"修复已放弃。","pinDeleted":"批注已删除。","a11yNoAutoFix":"此检查没有自动修复。","a11yFixContrastUnavailable":"此背景无法达到 4.5:1 对比度。请改为调整背景。","auditFixComment":"无障碍修复（文本对比度）","auditFixCommentAlt":"无障碍修复（图片替代文本）","groupBtn":"成组","groupHint":"点击要成组的元素，然后按 Enter","groupCreated":"组已创建","viewportLabel":"预览宽度","viewportReset":"全宽","rulerOnTitle":"标尺已开启：按住 Alt 测量","rulerOffTitle":"标尺已关闭","rulerAria":"标尺","rulerAnchorHint":"按住 Alt 并悬停以测量 · C 评论 · Esc 清除","rulerMeasureSuffix":"按 Alt 测量","rulerParent":"父元素","rulerSpacingTitle":"不发送间距","rulerSpacingAria":"移除间距","inspectorStates":"状态","quality":"截图质量","qualityDesc":"JPEG 质量与裁剪的最大尺寸","qualityLight":"轻量","qualityStandard":"标准","qualityHigh":"高","timeout":"截图超时（秒）","timeoutDesc":"慢截图回退到简化裁剪前的等待秒数。0 表示一直等待。","captureRunning":"正在截取页面…","captureSimplified":"正在截取（不含图片）…","captureCancel":"取消","captureTimeoutFallback":"截图超时，正在尝试不含图片","captureTimeoutFailed":"截图未按时完成","auditCancel":"取消","auditPartial":"部分结果；审计已中断","auditLimit":"审计元素上限","auditLimitDesc":"页面审计检查的最大元素数（50 到 2000）","drawDock":"绘图工具栏位置","drawDockDesc":"绘图工具栏停靠的位置","drawDockLeft":"左侧（垂直）","drawDockTop":"顶部（水平）","drawDockRight":"右侧（垂直）","drawDockBottom":"底部（主栏上方）","toolbarDock":"主工具栏位置","toolbarDockDesc":"主工具栏停靠的位置","toolbarHide":"隐藏主工具栏","toolbarHideDesc":"将工具栏收起为一个小手柄","mainToolbarDock":"主工具栏位置","mainToolbarDockDesc":"主工具栏停靠的位置","mainToolbarDockBottomLeft":"左下","mainToolbarDockBottomCenter":"下中","mainToolbarDockBottomRight":"右下","mainToolbarDockTopLeft":"左上","mainToolbarDockTopCenter":"上中","mainToolbarDockTopRight":"右上","mainToolbarHide":"隐藏主工具栏","mainToolbarHideDesc":"将工具栏收起为一个小手柄","inspectorFilterPlaceholder":"筛选属性","inspectorFilterNoResults":"没有匹配的属性","inspectorFilterClear":"清除筛选","viewPending":"查看待发送标注","sendNow":"立即把标注发送给智能体","sendBtn":"发送","discard":"丢弃标注","removePin":"移除此标注","noComment":"（无评论）","panelClose":"关闭（放弃预览）","commentOptional":"评论（有调整时可选）","cancelBtn":"取消","confirmBtn":"✓ 确认","resetPrefix":"恢复 · ","dragHint":"拖动调整","presets":"预设","linkOn":"取消关联","linkOff":"关联数值","rawHint":"原始值（CSS 语法）","adjustSaved":"调整已保存。将附加到你的下一个提示。","deliveredToast":"标注已随消息发送给智能体","secText":"文本","secFill":"填充","secTypography":"排版","secSize":"尺寸与布局","secSpacing":"间距","secBorder":"边框","secConstraints":"约束与定位","secEffects":"效果","sizeWH":"宽 × 高","marginQ":"外边距","paddingQ":"内边距","radiusQ":"圆角","styleBold":"粗体","styleItalic":"斜体","styleUnderline":"下划线","shadowSX":"水平偏移","shadowSY":"垂直偏移","shadowBlur":"模糊","shadowSpread":"扩展","shadowColor":"颜色","shadowInset":"内阴影","tfTX":"水平位移","tfTY":"垂直位移","tfSX":"水平缩放","tfSY":"垂直缩放","tfRot":"旋转","alignL":"左","alignC":"中","alignR":"右","alignJ":"两端","prop.color":"文字颜色","prop.background-color":"背景色","prop.opacity":"不透明度","prop.font-family":"字体","prop.font-weight":"字重","prop.font-style":"字形","prop.font-size":"字号","prop.line-height":"行高","prop.letter-spacing":"字间距","prop.text-align":"对齐","prop.text-decoration":"文本装饰","prop.text-transform":"大小写转换","prop.width":"宽度","prop.height":"高度","prop.min-width":"最小宽度","prop.max-width":"最大宽度","prop.min-height":"最小高度","prop.max-height":"最大高度","prop.display":"显示","prop.position":"定位","prop.top":"上","prop.right":"右","prop.bottom":"下","prop.left":"左","prop.z-index":"层级","prop.flex-direction":"Flex 方向","prop.flex-wrap":"Flex 换行","prop.justify-content":"主轴对齐","prop.align-items":"交叉轴对齐","prop.align-content":"内容对齐","prop.gap":"间距","prop.row-gap":"行间距","prop.column-gap":"列间距","prop.overflow":"溢出","prop.margin-top":"上外边距","prop.margin-right":"右外边距","prop.margin-bottom":"下外边距","prop.margin-left":"左外边距","prop.padding-top":"上内边距","prop.padding-right":"右内边距","prop.padding-bottom":"下内边距","prop.padding-left":"左内边距","prop.border-width":"边框宽度","prop.border-style":"边框样式","prop.border-color":"边框颜色","prop.border-radius":"圆角","prop.box-shadow":"阴影","prop.transform":"变换","drawTool":"绘制","drawTitle":"自由画布","drawHint":"在页面上绘制。Esc 退出。","drawBrush":"画笔","drawErase":"擦除","drawText":"文本","drawRect":"矩形","drawCircle":"椭圆","drawArrow":"箭头","drawClear":"清空绘图","drawExit":"退出画布","drawBlack":"黑色","drawRed":"红色，修改","drawBlue":"蓝色，强调","drawGreen":"绿色","drawShapes":"形状","drawLine":"直线","drawStep":"步骤","drawUndo":"撤销","drawRedo":"重做","adjustUndo":"撤销","adjustRedo":"重做","drawSend":"添加到聊天","drawColor":"颜色","drawWidth":"粗细","drawThin":"细","drawMedium":"中","drawThick":"粗","drawSentHint":"已添加到聊天。将随你的下一条消息发送。","drawShotFail":"无法截取屏幕","drawWhite":"白色","eyeTitle":"显示/隐藏图钉","statusTitle":"Live Review 运行中","toolbarMoveTitle":"移动工具栏（拖动或点击停靠 · 双击重置）","toolbarMoveAria":"移动工具栏","toolbarHiddenTitle":"显示工具栏","toolbarHideTitle":"隐藏工具栏","toolbarDockedToast":"工具栏已停靠：{position}","pendingTitle":"标注将随你的下一条消息发送","pendingCount":"{n} 条待发送","restoredPins":"Redline: 已恢复 {n} 个图钉","a11yAuditPage":"页面无障碍审计","a11yAuditScanned":"已扫描 {scanned} 个元素，{findings} 个问题","a11yAuditNoIssues":"在已扫描的元素中未发现无障碍问题。","a11yAuditGroupContrast":"对比度","a11yAuditGroupName":"可访问名称","a11yAuditGroupAlt":"图片替代文本","a11yAuditGroupRole":"角色","a11yAuditGroupTargetSize":"目标尺寸","a11yAuditGroupOverflow":"水平溢出","a11yAuditIssuesCount":"{n} 个问题","title":"指向页面元素 — 智能体直接改代码","lang":"语言","langDesc":"浮层与聊天卡片语言。自动跟随本应用。","auto":"自动（跟随应用）","theme":"主题","themeDesc":"浮层在页面上的外观","themeDark":"深色","themeLight":"浅色","themeContrast":"高对比度","hotkeys":"快捷键","hotkeyComment":"评论模式键","hotkeyAdjust":"调整模式键","hotkeyDraw":"绘制模式键","capture":"点击后按下按键","duplicateKey":"该快捷键已被其他模式使用。请选择另一个。","screenshot":"截图","screenshotDesc":"为每个标注附加标记区域的裁剪截图","pad":"上下文边距（px）","links":"项目","repo":"GitHub 仓库","issues":"报告问题","saveError":"设置未保存","notLoaded":"无法从服务读取设置，因此未作更改","unreachable":"Redline 服务不可达","savedNote":"已保存","panelDrag":"拖动移动 · 双击恢复默认位置","tplTitle":"评论模板","tplDesc":"一键插入评论输入框的消息。保存后生效。","tplAdd":"添加模板","tplEdit":"编辑","tplRemove":"删除","tplSave":"保存","tplCancel":"取消","tplEmpty":"暂无自定义模板 - 使用内置模板。","tplReset":"恢复默认","tplPlaceholder":"模板文本","tourReplay":"再次显示引导","tourReplayDesc":"引导会在下一个注入浮层的页面重新出现。","hotkeyHidePins":"隐藏标注键","reservedKey":"“{k}”被浏览器或应用保留，无法到达页面。","supportTitle":"在 GitHub 上为项目加星","supportMessage":"如果这个浮层帮你省了时间，去 GitHub 点个 ⭐ 只需几秒，还能帮更多人发现它。","starAction":"GitHub 加星","supportThanks":"感谢支持！每一颗 Star 都能让项目帮到更多人。","supportDismiss":"关闭","update.title":"更新","update.checking":"正在检查更新…","update.current":"您已是最新版本。","update.available":"有新版本 {version} 可用。","update.installing":"正在安装 {version}…","update.restart":"{version} 已安装。重启 harness 以完成更新。","update.manual":"有新版本 {version} 可用。此副本并非通过 npm 安装；请在设置 → 插件中更新。","update.failed":"检查更新失败：{error}","update.version":"版本 {version}","update.check":"检查更新","update.install":"立即更新","update.notes":"版本说明","update.whatsNew":"新功能","whatsNew.title":"{version} 的新功能","whatsNew.close":"关闭","whatsNew.star":"喜欢 Redline 吗？ ","whatsNew.starLink":"去 GitHub 点个 Star","whatsNew.starDismiss":"不再询问","support.star":"⭐","support.thanks":"感谢支持！每一颗 Star 都能让项目帮到更多人。","alignCenter":"居中对齐","alignJustify":"两端对齐","alignLeft":"左对齐","alignRight":"右对齐","all":"全部","annotationFallback":"批注","annotationPinLabel":"批注图钉","applyFix":"应用并固定","attachSpacing":"盒模型间距","auditCheckAlt":"缺少图片替代文本","auditCheckContrast":"文本对比度不足","auditCheckName":"缺少可访问名称","auditCheckOverflow":"水平溢出","auditCheckTargetSize":"点击目标尺寸过小","auditClean":"此分类无问题","auditCleanHint":"所有已扫描元素均通过此项检查。","auditFixOverflowSummary":"限制 {excess} 溢出（{after}）","auditFixPropSummary":"修复 {prop}：{before} → {after}","auditFixTargetSummary":"调整目标尺寸 {before} → ≥{after}","auditLiveFixComment":"无障碍实时修复（{check}）：{detail}","auditMeasured":"实测 {val}","auditScanningProgress":"正在扫描 DOM… {p}%","auditTabAlt":"替代文本","auditTabOverflow":"溢出","auditTabTarget":"目标尺寸","auditTitle":"无障碍与溢出审计","back":"上一步","borderRadius":"边框与圆角","boxScrubHint":"{prop} — 左右拖动微调，点击输入数值","cancel":"取消","cancelRevert":"取消并还原","capturedPinContextAlt":"已捕获的图钉上下文","close":"关闭","composerTitle":"新建 Redline 批注","confirmPin":"确认并固定","copiedCss":"已复制 CSS 补丁","copiedSelector":"已复制选择器","cssChangesCount":"{n} 项 CSS 修改","delete":"删除","deletedPinToast":"已删除图钉 #{n}","dictate":"语音口述","dimensions":"尺寸","directText":"文本内容","dragDock":"拖动移动工具栏 · 双击居中重置","dragDockBrand":"Redline Atelier · 拖动移动","dragDrawDock":"拖动移动绘图栏 · 双击居中重置","drawColorAmber":"琥珀黄","drawColorBlue":"钴蓝","drawColorGreen":"翠绿","drawColorPurple":"紫罗兰","drawColorRed":"朱红","drawColorWhite":"粉笔白","drawDockMoveAria":"移动绘图工具栏","drawSelect":"选择并调整控制点","drawStudioAria":"矢量绘图工作室","drawWidthBold":"粗","drawWidthMed":"中","drawWidthThin":"细","duplicate":"复制图钉","duplicatedPinToast":"已复制为图钉 #{n}","editNote":"编辑评论","elevationShadow":"阴影与层级","fixAndPin":"修复并固定","groupConfirm":"批量批注 {n} 项","groupedElementsCount":"已成组 {n} 个元素","groupNoteTitle":"成组反馈","hintAdjust":"点击元素以检查盒模型、设计令牌和 CSS","hintAudit":"检查对比度、图片 Alt、触控目标与水平溢出","hintComment":"点击任意元素放置图钉 · 按住 Alt 测量间距","hintDraw":"矢量批注绘图 · 按住 Shift 以 15° 对齐 · Esc 退出","hintGroup":"选择多个元素并统一添加批注","hintRuler":"悬停元素查看外边距、内边距与 Flex 间距","hintViewport":"预览视口宽度已激活","imgScaleDownscaled":"缩小显示","imgScaleUpscaled":"放大显示","imgTelemetryLine":"原始 {nw}×{nh} · 渲染 {rw}×{rh}{scale}","inspect":"检查","jump":"定位","layoutFlow":"布局与流式排版","ledgerEmpty":"当前视图暂无图钉","ledgerEmptyHint":"按 C 批注任意元素，或按 V 记录实时 CSS 修改。","ledgerTitle":"图钉清单","linkMarginSides":"关联所有外边距方向","linkPaddingSides":"关联所有内边距方向","liveFixApplied":"已应用实时修复（{prop}）· 图钉 #{n}","modeAdjust":"样式工作台","modeAudit":"无障碍审计","modeComment":"评论","modeDraw":"绘图工作室","modeGroup":"成组","next":"下一步","noPropMatches":"没有匹配的 CSS 属性","note":"反馈说明","open":"未解决","pastedReferenceAlt":"粘贴的参考图","pause":"暂停","pinAriaLabel":"图钉 {n}：{label}","pinKindComment":"评论","pinKindGroup":"成组","pinKindStyle":"样式","pinNumberLabel":"图钉 #{n}","pinSaved":"图钉 #{n} 已发送给智能体","pinWord":"图钉","pinsCount":"{n} 个图钉","play":"播放","previewFix":"预览修复","primaryToolsAria":"主要工具","redo":"重做","removeImage":"移除图片","rescan":"重新扫描","reset":"重置","resolve":"标记已解决","resolvedStatus":"已解决","ruler":"光学标尺","save":"保存","scrubMarginHint":"左右拖动同时调整所有外边距","scrubPaddingHint":"左右拖动同时调整所有内边距","searchProps":"筛选属性（例如 padding、radius、shadow）…","sendPin":"发送图钉","sendSketch":"发送草图","sketchSent":"草图已发送给智能体","skip":"跳过","spotlight":"切换聚焦聚光灯","styleAdjustedComment":"已调整 {n} 项样式属性","styleInspectionNote":"样式检查备注","styleNotePlaceholder":"给智能体的可选说明…","styleWorkbench":"样式工作台","surfaceColor":"颜色与令牌","tabLayout":"布局","tabTypeFx":"排版与特效","tabVisual":"外观","tfScale":"缩放","themeChanged":"主题：{name}","themeNameDark":"曜石暗黑","themeNameHc":"高对比度 AAA","themeNameLight":"雪花纸白","tmplContrastLabel":"修复对比度","tmplContrastText":"提高文本对比度以达到 WCAG AA 标准（4.5:1 以上）。","tmplCopyLabel":"精简文案","tmplCopyText":"精简并优化此处文案，使其更易于快速浏览。","tmplMobileLabel":"移动端换行","tmplMobileText":"检查移动端换行布局，避免出现水平溢出。","tmplSpacingLabel":"收紧间距","tmplSpacingText":"收紧此处的内边距和对齐方式，使其与周围视觉节奏保持一致。","toggleOff":"关","toggleOn":"开","toolAudit":"页面无障碍与溢出审计","toolbarAria":"Redline Atelier 工具栏","toolGroup":"多元素成组批注","toolLedger":"图钉清单","toolRuler":"光学盒模型标尺","toolThemeCycle":"主题：{theme}（点击切换）","tourAgentHandoff":"智能体交付","tourAppliedBadge":"已应用 ✓","tourBoxModelStudio":"盒模型工作室","tourCssBeforeAfter":"CSS 修改前后对比","tourDialogLabel":"Redline Atelier 产品导览","tourDomMeta":"DOM + 2x 截图","tourDragScrub":"拖动微调","tourKicker1":"01 / 指向与批注","tourKicker2":"02 / 盒模型工作室","tourKicker3":"03 / 实时无障碍与三点矢量","tourKicker4":"04 / 磁吸浮岛与交付","tourLiveAudit":"实时无障碍审计","tourLiveElement":"实时页面元素","tourMagneticSnap":"磁吸边缘停靠","tourMockCta":"升级工作区","tourMockSub":"无限浏览器红线批注与样式差异","tourSampleBilling":"季度账单摘要","tourSampleCanvasLabel":"提升对比度至 AA+","tourSampleNote":"提高按钮对比度并将圆角改为 12px","tourSentBadge":"已发给智能体","tourStart":"开始批注","tourStep1Desc":"按 C 锁定真实 DOM 节点，语音或输入反馈意见，将选择器与 2× 高清截图上下文直接发送给编程智能体。","tourStep1Title":"指向任意元素，放置编号红线图钉","tourStep2Desc":"按 V 打开样式工作台——直接在 Margin/Padding 数值上拖动实时微调像素，并输出精确的修改前后 CSS 差异。","tourStep2Title":"拖动微调间距并实时编辑 CSS 差异","tourStep3Desc":"在审计抽屉（A）中点击“修复并固定”即可在页面实时预览对比度修复，或按 D 绘制三点曲线箭头与画布直输文本。","tourStep3Title":"实时应用无障碍修复并在画布直接批注","tourStep4Desc":"借助磨砂落点预览将浮岛拖动至屏幕任意边缘，并在图钉清单（L）中统一管理每个图钉、修复和矢量草图。","tourStep4Title":"随处磁吸停靠，输出结构化 JSON","tourSyncedBadge":"已同步","tourTab1":"01 图钉","tourTab2":"02 样式","tourTab3":"03 审计与绘图","tourTab4":"04 停靠与交付","tourTimeline":"预览时间轴","tourTryAudit":"运行无障碍审计 (A)","tourTryLedger":"打开图钉清单 (L)","tourTryPin":"体验图钉模式 (C)","tourTryStyle":"体验样式工作台 (V)","tourVectorText":"三点矢量与文本","transformFx":"变换特效","tweakStyle":"微调 CSS","typography":"排版","visualBoxModel":"交互式盒模型","vpDesktop":"桌面端","vpLaptop":"笔记本","vpMobile":"手机端","vpTablet":"平板"},"ru":{"pickHint":"Кликните по элементу, чтобы привязать замечание · Esc: отмена","adjustHint":"Кликните по элементу, чтобы поправить стиль · Esc: отмена","commentTool":"Комментарий","commentTitle":"Комментарий","adjustTool":"Стили","adjustTitle":"Правка стилей","composerPlaceholder":"Что здесь поменять?","sendTitle":"Сохранить аннотацию (Enter)","shotOn":"Скриншот приложен","composerClose":"Закрыть и отменить комментарий","pasteTooLarge":"Изображение слишком большое (макс. 4 МБ)","pasteRemove":"Убрать приложенное изображение","charCountHint":"Рекомендуется до 300 символов","undo":"Отменить","pseudoElement":"Элемент","cssPastedApplied":"Применено настроек: {n}","cssPastedIgnored":"Пропущено значений: {n}","eyedropper":"Взять цвет со страницы","eyedropperPickHint":"Возьмите цвет со снимка (приблизительно) · Esc отмена","eyedropperFail":"Не удалось снять страницу для выбора цвета","templatesLabel":"Шаблоны","templateAlignDesign":"Выровнять по дизайну","templateReduceSpacing":"Уменьшить отступы","templateIncreaseContrast":"Повысить контраст","templateFixOverflow":"Починить переполнение","templateExplainWhy":"Объясни, почему это проблема","attachesTo":"прикрепляется к чату сессии","savedHint":"Сохранено. Нажмите «Отправить» на карточке над полем ввода","saveFailed":"Не удалось сохранить: ","editComment":"Изменить комментарий…","saveEdit":"Сохранить правку","resolved":"Закрыть","reopen":"Вернуть","del":"Удалить","pinStale":"Элемент не найден. Метка устарела. Перетащите маркер, чтобы закрепить её заново.","ambiguousSelectorWarning":"Этот селектор находит на странице элементов: {n}.","ambiguousSelectorDetail":"Селектор: {selector}","focusMode":"Фокус","focusModeExit":"Выйти из фокуса","focusModeActive":"В фокусе: {label}. Esc: выход.","focusModeDismiss":"Скрыть режим фокуса","duplicatePin":"Дублировать","duplicateHint":"Кликните по элементу, чтобы продублировать метку. Esc: отмена.","duplicateDone":"Метка продублирована.","pinDimensions":"Размеры","ancestorTrail":"Кликните по предку, чтобы закрепить заново","copyCss":"Копировать CSS","cssCopied":"CSS скопирован","cssCopyFailed":"Не удалось скопировать CSS","copySelector":"Копировать селектор","selectorCopied":"Селектор скопирован","tokenSuggestions":"Токены дизайна","a11yTitle":"Доступность","imgDetails":"Данные изображения","unitToggle":"Переключить px / rem","viewportCustomHint":"200–4000 px","viewportCustomAdd":"Сохранить свою ширину","viewportCustomInvalid":"Ширина должна быть от 200 до 4000 px","dictateTitle":"Надиктовать комментарий","dictateListening":"Слушаю…","dictateDenied":"Доступ к микрофону запрещён","dictateError":"Не удалось распознать речь","dictateUnsupported":"Диктовка не поддерживается этим браузером","tourSkip":"Пропустить","tourNext":"Далее","tourFinish":"Готово","tourComment":"Режим комментария: укажите элемент и напишите, что поменять.","tourAdjust":"Режим стилей: правьте стили вживую, с отменой и повтором.","tourDraw":"Режим рисования: рисуйте по странице кистью и ластиком.","tourSend":"Отправьте комментарий, и счётчик очереди появится здесь, пока агент его не закроет.","imgDetailsFormat":"Формат","imgDetailsSize":"Исходный → отрисованный","imgDetailsUpscaled":"Файл меньше отображаемого (на экране на {p}% больше)","imgDetailsDownscaled":"Файл больше отображаемого (на экране на {p}% меньше)","imgDetailsAltMissing":"Нет атрибута alt","a11yContrast":"Контраст текста","a11yAccessibleName":"Доступное имя","a11yImgAlt":"Alt изображения","a11yRole":"Роль","a11yTargetSize":"Размер цели","a11yPass":"ОК","a11yFail":"Провал","a11yWarn":"Внимание","a11yUnknown":"Неизвестно","a11yNotApplicable":"н/д","a11yFixApply":"Применить","a11yFixDiscard":"Отклонить","a11yFixContrastProposal":"Контраст {before} → {after} (отношение {ratioBefore} → {ratioAfter})","a11yFixAltProposal":"Alt-текст: {value}","a11yFixApplied":"Исправление применено.","a11yFixDiscarded":"Исправление отклонено.","pinDeleted":"Аннотация удалена.","a11yNoAutoFix":"Автоматического исправления для этой проверки нет.","a11yFixContrastUnavailable":"С этим фоном контраст 4.5:1 не набрать. Меняйте фон.","auditFixComment":"Исправление доступности (контраст текста)","auditFixCommentAlt":"Исправление доступности (alt-текст изображения)","groupBtn":"Группа","groupHint":"Кликайте по элементам, потом нажмите Enter","groupCreated":"Группа создана","viewportLabel":"Ширина превью","viewportReset":"Во всю ширину","rulerOnTitle":"Линейка включена: удерживайте Alt для измерения","rulerOffTitle":"Линейка выключена","rulerAria":"Линейка","rulerAnchorHint":"Удерживайте Alt и наводите курсор для измерения · C комментирует · Esc очищает","rulerMeasureSuffix":"Alt для измерения","rulerParent":"Родитель","rulerSpacingTitle":"Не отправлять расстояния","rulerSpacingAria":"Убрать расстояния","inspectorStates":"Состояния","quality":"Качество захвата","qualityDesc":"Качество JPEG и максимальный размер фрагментов","qualityLight":"Лёгкое","qualityStandard":"Обычное","qualityHigh":"Высокое","timeout":"Таймаут захвата (с)","timeoutDesc":"Сколько ждать медленную съёмку перед упрощённым фрагментом. При 0 ожидание не ограничено.","captureRunning":"Снимаю страницу…","captureSimplified":"Снимаю без изображений…","captureCancel":"Отмена","captureTimeoutFallback":"Съёмка заняла слишком много времени; пробую без изображений","captureTimeoutFailed":"Съёмка не успела завершиться","auditCancel":"Отмена","auditPartial":"Частичные результаты: аудит прерван","auditLimit":"Лимит элементов аудита","auditLimitDesc":"Сколько элементов проверяет аудит страницы (50–2000)","drawDock":"Позиция панели рисования","drawDockDesc":"Где закреплены инструменты рисования","drawDockLeft":"Слева (вертикально)","drawDockTop":"Сверху (горизонтально)","drawDockRight":"Справа (вертикально)","drawDockBottom":"Снизу (над основной панелью)","toolbarDock":"Позиция основной панели","toolbarDockDesc":"Где закреплена основная панель","toolbarHide":"Скрыть основную панель","toolbarHideDesc":"Свернуть панель в небольшую ручку","mainToolbarDock":"Позиция основной панели","mainToolbarDockDesc":"Где закреплена основная панель","mainToolbarDockBottomLeft":"Снизу слева","mainToolbarDockBottomCenter":"Снизу по центру","mainToolbarDockBottomRight":"Снизу справа","mainToolbarDockTopLeft":"Сверху слева","mainToolbarDockTopCenter":"Сверху по центру","mainToolbarDockTopRight":"Сверху справа","mainToolbarHide":"Скрыть основную панель","mainToolbarHideDesc":"Свернуть панель в небольшую ручку","inspectorFilterPlaceholder":"Фильтр свойств","inspectorFilterNoResults":"Ничего не подходит под фильтр","inspectorFilterClear":"Сбросить фильтр","viewPending":"Посмотреть ожидающие аннотации","sendNow":"Отправить аннотации агенту сейчас","sendBtn":"Отправить","discard":"Отбросить аннотации","removePin":"Убрать эту метку","noComment":"(без комментария)","panelClose":"Закрыть (превью будет отброшено)","commentOptional":"Комментарий (не обязателен, если есть правки)","cancelBtn":"Отмена","confirmBtn":"✓ Подтвердить","resetPrefix":"Сбросить · ","dragHint":"тяните, чтобы настроить","presets":"пресеты","linkOn":"Разъединить значения","linkOff":"Связать значения","rawHint":"сырое значение (синтаксис CSS)","adjustSaved":"Правки сохранены. Прикрепятся к следующему сообщению.","deliveredToast":"Аннотации отправлены агенту вместе с сообщением","secText":"Текст","secFill":"Фон и заливка","secTypography":"Типографика","secSize":"Размер и раскладка","secSpacing":"Отступы","secBorder":"Рамка","secConstraints":"Габариты и позиция","secEffects":"Эффекты","sizeWH":"Ширина × Высота","marginQ":"Внешний отступ","paddingQ":"Внутренний отступ","radiusQ":"Радиус рамки","styleBold":"Жирный","styleItalic":"Курсив","styleUnderline":"Подчёркнутый","shadowSX":"Смещение X","shadowSY":"Смещение Y","shadowBlur":"Размытие","shadowSpread":"Растяжение","shadowColor":"Цвет","shadowInset":"Внутренняя","tfTX":"Сдвиг X","tfTY":"Сдвиг Y","tfSX":"Масштаб X","tfSY":"Масштаб Y","tfRot":"Поворот","alignL":"L","alignC":"C","alignR":"R","alignJ":"J","prop.color":"Цвет текста","prop.background-color":"Фон","prop.opacity":"Прозрачность","prop.font-family":"Шрифт","prop.font-weight":"Насыщенность","prop.font-style":"Стиль шрифта","prop.font-size":"Размер шрифта","prop.line-height":"Межстрочный интервал","prop.letter-spacing":"Трекинг","prop.text-align":"Выравнивание","prop.text-decoration":"Оформление","prop.text-transform":"Регистр","prop.width":"Ширина","prop.height":"Высота","prop.min-width":"Мин. ширина","prop.max-width":"Макс. ширина","prop.min-height":"Мин. высота","prop.max-height":"Макс. высота","prop.display":"Отображение","prop.position":"Позиционирование","prop.top":"Сверху","prop.right":"Справа","prop.bottom":"Снизу","prop.left":"Слева","prop.z-index":"Слой","prop.flex-direction":"Направление flex","prop.flex-wrap":"Перенос flex","prop.justify-content":"По главной оси","prop.align-items":"По поперечной оси","prop.align-content":"Распределение строк","prop.gap":"Промежуток","prop.row-gap":"Промежуток по строкам","prop.column-gap":"Промежуток по колонкам","prop.overflow":"Переполнение","prop.margin-top":"Отступ сверху","prop.margin-right":"Отступ справа","prop.margin-bottom":"Отступ снизу","prop.margin-left":"Отступ слева","prop.padding-top":"Внутр. отступ сверху","prop.padding-right":"Внутр. отступ справа","prop.padding-bottom":"Внутр. отступ снизу","prop.padding-left":"Внутр. отступ слева","prop.border-width":"Толщина рамки","prop.border-style":"Стиль рамки","prop.border-color":"Цвет рамки","prop.border-radius":"Радиус рамки","prop.box-shadow":"Тень","prop.transform":"Трансформация","drawTool":"Рисовать","drawTitle":"Свободный холст","drawHint":"Рисуйте по странице. Esc: выход.","drawBrush":"Кисть","drawErase":"Ластик","drawText":"Текст","drawRect":"Прямоугольник","drawCircle":"Эллипс","drawArrow":"Стрелка","drawClear":"Очистить рисунки","drawExit":"Выйти из холста","drawBlack":"Чёрный","drawRed":"Красный (для правок)","drawBlue":"Синий (для акцентов)","drawGreen":"Зелёный","drawShapes":"Фигуры","drawLine":"Линия","drawStep":"Шаг","drawUndo":"Отменить","drawRedo":"Повторить","adjustUndo":"Отменить","adjustRedo":"Повторить","drawSend":"Добавить в чат","drawColor":"Цвет","drawWidth":"Толщина","drawThin":"Тонкая","drawMedium":"Средняя","drawThick":"Толстая","drawSentHint":"Добавлено в чат. Уйдёт вместе со следующим сообщением.","drawShotFail":"Не удалось снять экран","drawWhite":"Белый","eyeTitle":"Показать/скрыть метки","statusTitle":"Live Review активен","toolbarMoveTitle":"Переместить панель (перетащите или щёлкните, чтобы пристыковать · двойной клик: сброс)","toolbarMoveAria":"Переместить панель","toolbarHiddenTitle":"Показать панель","toolbarHideTitle":"Скрыть панель","toolbarDockedToast":"Панель пристыкована: {position}","pendingTitle":"Аннотации ждут следующего сообщения в чате","pendingCount":"{n} в очереди","restoredPins":"Redline: восстановлено меток: {n}","a11yAuditPage":"Аудит доступности страницы","a11yAuditScanned":"Проверено элементов: {scanned}, находок: {findings}","a11yAuditNoIssues":"В проверенных элементах проблем доступности не найдено.","a11yAuditGroupContrast":"Контраст","a11yAuditGroupName":"Доступное имя","a11yAuditGroupAlt":"Alt изображения","a11yAuditGroupRole":"Роль","a11yAuditGroupTargetSize":"Размер цели","a11yAuditGroupOverflow":"Горизонтальное переполнение","a11yAuditIssuesCount":"Находок: {n}","title":"Указывайте на элементы страницы — агент правит код","lang":"Язык","langDesc":"Язык оверлея и карточки в чате. «Авто» следует за приложением.","auto":"Авто (как в приложении)","theme":"Тема","themeDesc":"Как оверлей выглядит на странице","themeDark":"Тёмная","themeLight":"Светлая","themeContrast":"Высокий контраст","hotkeys":"Горячие клавиши","hotkeyComment":"Клавиша режима комментария","hotkeyAdjust":"Клавиша режима стилей","hotkeyDraw":"Клавиша режима рисования","capture":"Кликните здесь и нажмите клавишу","duplicateKey":"Эта комбинация уже занята другим режимом. Выберите другую.","screenshot":"Скриншот","screenshotDesc":"Прикладывать обрезанный скриншот размеченной области к каждой метке","pad":"Отступ контекста (px)","links":"Проект","repo":"Репозиторий на GitHub","issues":"Сообщить о проблеме","saveError":"Настройки не сохранены","notLoaded":"Не удалось прочитать настройки из сервиса, поэтому ничего не изменено","unreachable":"Сервис Redline недоступен","savedNote":"Сохранено","panelDrag":"Тяните, чтобы сдвинуть · двойной клик: сброс","tplTitle":"Шаблоны комментариев","tplDesc":"Готовые фразы для поля комментария. Изменения применяются при сохранении.","tplAdd":"Добавить шаблон","tplEdit":"Изменить","tplRemove":"Удалить","tplSave":"Сохранить","tplCancel":"Отмена","tplEmpty":"Своих шаблонов нет, поэтому используются встроенные.","tplReset":"Вернуть стандартные","tplPlaceholder":"Текст шаблона","tourReplay":"Показать тур заново","tourReplayDesc":"Тур вернётся на следующей странице, куда внедрится оверлей.","hotkeyHidePins":"Клавиша скрытия меток","reservedKey":"Клавишу «{k}» перехватывает браузер или приложение, и до страницы она не доходит.","supportTitle":"Поставьте звезду проекту на GitHub","supportMessage":"Если оверлей экономит вам время, ⭐ на GitHub займёт секунды и поможет другим найти проект.","starAction":"Поставить звезду","supportThanks":"Спасибо! Каждая звезда помогает проекту.","supportDismiss":"Скрыть","update.title":"Обновления","update.checking":"Проверяю обновления…","update.current":"У вас последняя версия.","update.available":"Доступна версия {version}.","update.installing":"Ставлю {version}…","update.restart":"Версия {version} установлена. Перезапустите harness.","update.manual":"Доступна версия {version}. Эта копия установлена не из npm; обновите её через «Settings → Plugins».","update.failed":"Проверка обновлений не удалась: {error}","update.version":"Версия {version}","update.check":"Проверить обновления","update.install":"Обновить","update.notes":"Заметки о релизе","update.whatsNew":"Что нового","whatsNew.title":"Что нового в {version}","whatsNew.close":"Закрыть","whatsNew.star":"Нравится Redline? ","whatsNew.starLink":"Поставить звезду на GitHub","whatsNew.starDismiss":"Больше не спрашивать","support.star":"⭐","support.thanks":"Спасибо! Каждая звезда помогает проекту.","alignCenter":"По центру","alignJustify":"По ширине","alignLeft":"По левому краю","alignRight":"По правому краю","all":"Все","annotationFallback":"Аннотация","annotationPinLabel":"Метка аннотации","applyFix":"Применить и закрепить","attachSpacing":"Отступы блока","auditCheckAlt":"Отсутствует alt у изображения","auditCheckContrast":"Низкий контраст текста","auditCheckName":"Отсутствует доступное имя","auditCheckOverflow":"Горизонтальное переполнение","auditCheckTargetSize":"Слишком маленькая область нажатия","auditClean":"В этой категории проблем нет","auditCleanHint":"Все проверенные элементы прошли эту проверку.","auditFixOverflowSummary":"Ограничить переполнение {excess} ({after})","auditFixPropSummary":"Исправить {prop}: {before} → {after}","auditFixTargetSummary":"Увеличить цель {before} → ≥{after}","auditLiveFixComment":"Живое исправление A11y ({check}): {detail}","auditMeasured":"Измерено {val}","auditScanningProgress":"Сканирование DOM… {p}%","auditTabAlt":"Alt","auditTabOverflow":"Переполнение","auditTabTarget":"Цели","auditTitle":"Аудит A11y и переполнения","back":"Назад","borderRadius":"Рамка и скругление","boxScrubHint":"{prop} — тяните влево/вправо или нажмите для ввода","cancel":"Отмена","cancelRevert":"Отменить и вернуть","capturedPinContextAlt":"Снимок контекста метки","close":"Закрыть","composerTitle":"Новая заметка Redline","confirmPin":"Подтвердить и закрепить","copiedCss":"CSS-патч скопирован","copiedSelector":"Селектор скопирован","cssChangesCount":"Правок CSS: {n}","delete":"Удалить","deletedPinToast":"Метка #{n} удалена","dictate":"Голосовая диктовка","dimensions":"Размеры","directText":"Текст элемента","dragDock":"Перетащите панель · Двойной клик: по центру","dragDockBrand":"Redline Atelier · Перетащите для перемещения","dragDrawDock":"Перетащите панель рисования · Двойной клик: по центру","drawColorAmber":"Янтарный","drawColorBlue":"Кобальт","drawColorGreen":"Изумрудный","drawColorPurple":"Фиолетовый","drawColorRed":"Киноварь","drawColorWhite":"Мел","drawDockMoveAria":"Переместить панель рисования","drawSelect":"Выбор и настройка точек","drawStudioAria":"Студия векторного рисования","drawWidthBold":"Толстая","drawWidthMed":"Средняя","drawWidthThin":"Тонкая","duplicate":"Дублировать метку","duplicatedPinToast":"Продублировано как метка #{n}","editNote":"Изменить комментарий","elevationShadow":"Тень и высота","fixAndPin":"Исправить и закрепить","groupConfirm":"Комментарий к {n}","groupedElementsCount":"Сгруппировано элементов: {n}","groupNoteTitle":"Групповой отзыв","hintAdjust":"Кликните элемент для инспекции Box Model, токенов и CSS","hintAudit":"Проверьте контраст, alt-текст, размер целей и переполнение","hintComment":"Кликните любой элемент для метки · Alt для замера","hintDraw":"Векторные заметки · Shift для шага 15° · Esc: выход","hintGroup":"Выберите несколько элементов и прокомментируйте вместе","hintRuler":"Наведите на элементы, чтобы увидеть Margin, Padding и Gap","hintViewport":"Активна ширина превью","imgScaleDownscaled":"уменьшено","imgScaleUpscaled":"увеличено","imgTelemetryLine":"Исходный {nw}×{nh} · Отрисован {rw}×{rh}{scale}","inspect":"Инспектировать","jump":"Перейти","layoutFlow":"Раскладка и поток","ledgerEmpty":"В этом представлении нет меток","ledgerEmptyHint":"Нажмите C для комментария к элементу или V для живой правки CSS.","ledgerTitle":"Журнал меток","linkMarginSides":"Связать все стороны внешнего отступа","linkPaddingSides":"Связать все стороны внутреннего отступа","liveFixApplied":"Живое исправление применено ({prop}) · Метка #{n}","modeAdjust":"Мастерская стилей","modeAudit":"Аудит A11y","modeComment":"Комментарий","modeDraw":"Студия рисования","modeGroup":"Группа","next":"Далее","noPropMatches":"Подходящих CSS-свойств нет","note":"Заметка","open":"Открытые","pastedReferenceAlt":"Вставленный референс","pause":"Пауза","pinAriaLabel":"Метка {n}: {label}","pinKindComment":"комментарий","pinKindGroup":"группа","pinKindStyle":"стиль","pinNumberLabel":"Метка #{n}","pinSaved":"Метка #{n} отправлена агенту","pinWord":"Метка","pinsCount":"Меток: {n}","play":"Воспроизвести","previewFix":"Предпросмотр правки","primaryToolsAria":"Основные инструменты","redo":"Повторить","removeImage":"Удалить изображение","rescan":"Пересканировать","reset":"Сбросить","resolve":"Закрыть","resolvedStatus":"Решено","ruler":"Оптическая линейка","save":"Сохранить","scrubMarginHint":"Тяните влево/вправо, чтобы изменить все внешние отступы","scrubPaddingHint":"Тяните влево/вправо, чтобы изменить все внутренние отступы","searchProps":"Фильтр свойств (padding, radius, shadow)…","sendPin":"Отправить метку","sendSketch":"Отправить эскиз","sketchSent":"Эскиз отправлен агенту","skip":"Пропустить","spotlight":"Переключить фокус-подсветку","styleAdjustedComment":"Изменено свойств стиля: {n}","styleInspectionNote":"Заметка по стилю","styleNotePlaceholder":"Необязательная заметка для агента…","styleWorkbench":"Мастерская стилей","surfaceColor":"Цвета и токены","tabLayout":"Макет","tabTypeFx":"Текст и FX","tabVisual":"Вид","tfScale":"Масштаб","themeChanged":"Тема: {name}","themeNameDark":"Обсидиан Студия","themeNameHc":"Высокий контраст AAA","themeNameLight":"Алебастр","tmplContrastLabel":"Поправить контраст","tmplContrastText":"Повысить контраст текста до стандарта WCAG AA (4.5:1+).","tmplCopyLabel":"Улучшить текст","tmplCopyText":"Сократить и прояснить текст для более быстрого чтения.","tmplMobileLabel":"Мобильный перенос","tmplMobileText":"Проверить перенос на мобильных экранах и убрать горизонтальное переполнение.","tmplSpacingLabel":"Выровнять отступы","tmplSpacingText":"Подтянуть отступы и выравнивание в соответствии с окружающим ритмом.","toggleOff":"Выкл","toggleOn":"Вкл","toolAudit":"Аудит A11y и переполнения страницы","toolbarAria":"Панель Redline Atelier","toolGroup":"Группа элементов","toolLedger":"Журнал меток","toolRuler":"Оптическая линейка Box-Model","toolThemeCycle":"Тема: {theme} (кликните для смены)","tourAgentHandoff":"ПЕРЕДАЧА АГЕНТУ","tourAppliedBadge":"Применено ✓","tourBoxModelStudio":"СТУДИЯ BOX-MODEL","tourCssBeforeAfter":"CSS ДО → ПОСЛЕ","tourDialogLabel":"Обзор продукта Redline Atelier","tourDomMeta":"DOM + 2x скриншот","tourDragScrub":"Тяните для правки","tourKicker1":"01 / УКАЖИТЕ И ПРОКОММЕНТИРУЙТЕ","tourKicker2":"02 / СТУДИЯ BOX-MODEL","tourKicker3":"03 / ЖИВОЙ A11Y И 3-ТОЧЕЧНЫЙ ВЕКТОР","tourKicker4":"04 / МАГНИТНАЯ ПАНЕЛЬ И JSON","tourLiveAudit":"ЖИВОЙ A11Y-АУДИТ","tourLiveElement":"ЖИВОЙ ЭЛЕМЕНТ","tourMagneticSnap":"МАГНИТНАЯ ПРИВЯЗКА","tourMockCta":"Улучшить тариф","tourMockSub":"Безлимитные ревью и CSS-диффы в браузере","tourSampleBilling":"Квартальная сводка счетов","tourSampleCanvasLabel":"Поднять контраст AA+","tourSampleNote":"Увеличить контраст кнопки и скругление до 12px","tourSentBadge":"Отправлено агенту","tourStart":"Начать ревью","tourStep1Desc":"Нажмите C, чтобы выбрать узел DOM, продиктовать или ввести правку и передать селектор со скриншотом 2× напрямую агенту.","tourStep1Title":"Укажите на элемент и поставьте нумерованную метку","tourStep2Desc":"Нажмите V для мастерской стилей — тяните значения Margin/Padding мышью в реальном времени и формируйте точные CSS-диффы.","tourStep2Title":"Тяните отступы и редактируйте CSS-диффы вживую","tourStep3Desc":"Нажмите «Исправить и закрепить» в аудите (A) для мгновенной правки контраста на странице или D для 3-точечных стрелок и текста на холсте.","tourStep3Title":"Применяйте A11y-правки вживую и рисуйте на холсте","tourStep4Desc":"Перетащите плавающую панель с предпросмотром стыковки к любому краю и управляйте метками, правками и эскизами в Журнале (L).","tourStep4Title":"Пристыкуйте панель в любом месте и передайте чистый JSON","tourSyncedBadge":"СИНХРОНИЗИРОВАНО","tourTab1":"01 Метка","tourTab2":"02 Стили","tourTab3":"03 Аудит и Холст","tourTab4":"04 Панель и Агент","tourTimeline":"Шкала предпросмотра","tourTryAudit":"Открыть аудит A11y (A)","tourTryLedger":"Открыть журнал меток (L)","tourTryPin":"Попробовать метки (C)","tourTryStyle":"Открыть мастерскую стилей (V)","tourVectorText":"3-ТОЧЕЧНЫЙ ВЕКТОР И ТЕКСТ","transformFx":"Эффекты трансформации","tweakStyle":"Править CSS","typography":"Типографика","visualBoxModel":"Интерактивный Box Model","vpDesktop":"Десктоп","vpLaptop":"Ноутбук","vpMobile":"Смартфон","vpTablet":"Планшет"}};
  const entry = __req("index.js");
  entry.bootRedlineOverlay({ cssText: REDLINE_CSS, locales: UI_LOCALES });
})();
