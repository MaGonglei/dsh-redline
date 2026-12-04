// SPDX-License-Identifier: MIT
// Semantic DOM selector synthesis, ancestor trail, component detection, and Shadow DOM boundary helpers.

export const OVERLAY_HOST_ID = "dsh-redline-host";

const UTILITY_CLASS_RE = /^(?:css-[a-z0-9]+|sc-[a-zA-Z0-9]+|jsx-\d+|_[a-zA-Z0-9]{5,}|[a-z]{1,2}-[0-9a-z[\]/]+)$/;
const HASH_ID_RE = /^(?:[0-9a-f]{8,}|:r[0-9a-z]+:|react-.*-\d+|radix-.*|headlessui-.*)$/i;

export function escapeIdent(value) {
  const str = String(value ?? "");
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(str);
  }
  return str.replace(/([^\w-])/g, "\\$1");
}

export function isOverlayNode(node) {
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

export function countSelectorMatches(selector, root = typeof document !== "undefined" ? document : null) {
  if (!selector || !root || typeof root.querySelectorAll !== "function") return 0;
  try {
    return root.querySelectorAll(selector).length;
  } catch {
    return 0;
  }
}

export function locate(selector, root = typeof document !== "undefined" ? document : null) {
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

export function cssPath(el, root = typeof document !== "undefined" ? document : null) {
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

export function quickLabel(el) {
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

export function ancestorTrail(el, maxDepth = 10) {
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

export function detectComponentName(el) {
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

export function detectPseudos(el, getStyle = typeof getComputedStyle === "function" ? getComputedStyle : null) {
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

export function elementTextSnippet(el, maxLen = 140) {
  if (!el) return "";
  const raw = String(el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  return raw.length > maxLen ? `${raw.slice(0, maxLen - 1)}…` : raw;
}

export function elementRole(el) {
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

export function captureViewport(win = typeof window !== "undefined" ? window : null) {
  if (!win) return { width: 0, height: 0, scrollX: 0, scrollY: 0, dpr: 1 };
  return {
    width: Math.round(win.innerWidth || 0),
    height: Math.round(win.innerHeight || 0),
    scrollX: Math.round(win.scrollX || 0),
    scrollY: Math.round(win.scrollY || 0),
    dpr: Number((win.devicePixelRatio || 1).toFixed(2)),
  };
}
