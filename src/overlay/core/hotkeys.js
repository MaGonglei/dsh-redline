// SPDX-License-Identifier: MIT
// Canonical keyboard shortcut parser, matcher, keycap formatter, and editable-target shield.

const MODIFIER_ORDER = ["ctrl", "alt", "shift", "meta"];
const MODIFIER_LABELS = { ctrl: "Ctrl", alt: "Alt", shift: "Shift", meta: "Meta" };
const KEY_RE = /^[a-z0-9]$/i;
const MAX_SPEC_LEN = 32;

export function parseHotkey(spec) {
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

export function normalizeEventKey(event, hasModifiers) {
  const produced = String(event?.key ?? "").toLowerCase();
  if (!hasModifiers && /^[a-z0-9]$/.test(produced)) return produced;
  const code = String(event?.code ?? "");
  const letter = /^Key([A-Za-z])$/.exec(code);
  if (letter) return letter[1].toLowerCase();
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (digit) return digit[1];
  return produced;
}

export function hotkeyMatches(event, hotkeySpec) {
  const parsed = typeof hotkeySpec === "string" ? parseHotkey(hotkeySpec) : hotkeySpec;
  if (!parsed) return false;
  if (Boolean(event?.ctrlKey) !== parsed.modifiers.includes("ctrl")) return false;
  if (Boolean(event?.altKey) !== parsed.modifiers.includes("alt")) return false;
  if (Boolean(event?.shiftKey) !== parsed.modifiers.includes("shift")) return false;
  if (Boolean(event?.metaKey) !== parsed.modifiers.includes("meta")) return false;
  return normalizeEventKey(event, parsed.modifiers.length > 0) === parsed.key;
}

export function formatHotkey(hotkeySpec, fallback = "") {
  const parsed = typeof hotkeySpec === "string" ? parseHotkey(hotkeySpec) : hotkeySpec;
  if (!parsed) return String(fallback).toUpperCase();
  const mods = parsed.modifiers.map((m) => MODIFIER_LABELS[m] ?? m);
  return [...mods, parsed.key.toUpperCase()].join("+");
}

export function isEditableEventTarget(event) {
  const path = typeof event?.composedPath === "function" ? event.composedPath() : [event?.target];
  for (const node of path) {
    if (!node || typeof node !== "object") continue;
    const tag = typeof node.tagName === "string" ? node.tagName.toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (node.isContentEditable === true) return true;
  }
  return false;
}
