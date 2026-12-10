import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMagneticDockController } from "./magnetic-dock.js";

const css = readFileSync(new URL("../styles/redline.css", import.meta.url), "utf8");

class FakeClassList {
  constructor(element) {
    this.element = element;
  }

  add(...names) {
    const classes = new Set(this.element.className.split(/\s+/).filter(Boolean));
    for (const name of names) classes.add(name);
    this.element.className = [...classes].join(" ");
  }

  remove(...names) {
    const classes = new Set(this.element.className.split(/\s+/).filter(Boolean));
    for (const name of names) classes.delete(name);
    this.element.className = [...classes].join(" ");
  }

  toggle(name, force) {
    const has = this.contains(name);
    const shouldAdd = force === undefined ? !has : Boolean(force);
    if (shouldAdd) this.add(name);
    else this.remove(name);
    return shouldAdd;
  }

  contains(name) {
    return this.element.className.split(/\s+/).includes(name);
  }
}

class FakeStyle {
  constructor(element, metrics, clock) {
    this.element = element;
    this.metrics = metrics;
    this.clock = clock;
    this.values = new Map();
  }

  get width() { return this.values.get("width") || ""; }
  set width(value) {
    this.values.set("width", String(value));
    if (this.element.classList.contains("rl-dock-ghost")) this.metrics.ghostWidthWrites += 1;
  }

  get height() { return this.values.get("height") || ""; }
  set height(value) {
    this.values.set("height", String(value));
    if (this.element.classList.contains("rl-dock-ghost")) this.metrics.ghostHeightWrites += 1;
  }

  get transform() { return this.values.get("transform") || ""; }
  set transform(value) {
    const text = String(value);
    this.values.set("transform", text);
    if (this.element.classList.contains("rl-dock-ghost")) this.metrics.ghostTransformWrites += 1;
    if (this.element.classList.contains("rl-dock-inner")) {
      this.metrics.barCommits.push({ ts: this.clock.now, value: text });
    }
  }

  get opacity() { return this.values.get("opacity") || ""; }
  set opacity(value) { this.values.set("opacity", String(value)); }
  get transition() { return this.values.get("transition") || ""; }
  set transition(value) { this.values.set("transition", String(value)); }
  get cursor() { return this.values.get("cursor") || ""; }
  set cursor(value) { this.values.set("cursor", String(value)); }
  get userSelect() { return this.values.get("userSelect") || ""; }
  set userSelect(value) { this.values.set("userSelect", String(value)); }

  setProperty(name, value) {
    this.values.set(name, String(value));
    if (this.element.classList.contains("rl-dock-ghost") && name === "--rl-magnet") {
      this.metrics.ghostMagnetWrites += 1;
    }
  }
}

class FakeElement {
  constructor(tagName, metrics, clock, isSvg = false) {
    this.tagName = tagName.toUpperCase();
    this.metrics = metrics;
    this.clock = clock;
    this.isSvg = isSvg;
    this.children = [];
    this.parentElement = null;
    this.rect = { left: 0, top: 0, width: 0, height: 0 };
    this.dataset = {};
    this.attributes = new Map();
    this.listeners = new Map();
    this._className = "";
    this._textContent = "";
    this.classList = new FakeClassList(this);
    this.style = new FakeStyle(this, metrics, clock);
  }

  get className() { return this._className; }
  set className(value) { this._className = String(value); }
  get textContent() { return this._textContent; }
  set textContent(value) {
    this._textContent = String(value);
    if (this.classList.contains("rl-dock-ghost-label")) this.metrics.ghostLabelTextWrites += 1;
  }
  get firstChild() { return this.children[0] || null; }
  get offsetWidth() {
    if (this.classList.contains("rl-dock-ghost")) this.metrics.ghostOffsetWidthReads += 1;
    return this.rect.width;
  }
  get offsetHeight() {
    if (this.classList.contains("rl-dock-ghost")) this.metrics.ghostOffsetHeightReads += 1;
    return this.rect.height;
  }

  appendChild(child) {
    child.parentElement = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const index = this.children.indexOf(child);
    if (index >= 0) this.children.splice(index, 1);
    child.parentElement = null;
    return child;
  }

  remove() {
    if (this.parentElement) this.parentElement.removeChild(this);
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === "class") this.className = String(value);
    if (this.isSvg && ["x1", "y1", "x2", "y2", "cx", "cy"].includes(name)) {
      this.metrics.svgGeometryAttrWrites += 1;
    }
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) || new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type, event) {
    for (const listener of this.listeners.get(type) || []) listener(event);
  }

  getBoundingClientRect() {
    return this.rect || { left: 0, top: 0, width: 0, height: 0 };
  }

  closest() { return null; }
}

function makeHarness({ reducedMotion = false } = {}) {
  const metrics = {
    ghostLabelTextWrites: 0,
    ghostWidthWrites: 0,
    ghostHeightWrites: 0,
    ghostMagnetWrites: 0,
    ghostTransformWrites: 0,
    ghostOffsetWidthReads: 0,
    ghostOffsetHeightReads: 0,
    svgGeometryAttrWrites: 0,
    barCommits: [],
    moveTimes: [],
  };
  const clock = { now: 0 };
  const timers = new Map();
  let nextTimerId = 1;
  const fakeSetTimeout = (callback, delay) => {
    const id = nextTimerId;
    nextTimerId += 1;
    timers.set(id, { callback, delay });
    return id;
  };
  const fakeClearTimeout = (id) => timers.delete(id);
  const rafQueue = new Map();
  let nextRafId = 1;
  const raf = {
    requestAnimationFrame(callback) {
      const id = nextRafId;
      nextRafId += 1;
      rafQueue.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) { rafQueue.delete(id); },
    step(ts) {
      const first = rafQueue.entries().next();
      if (first.done) return false;
      const [id, callback] = first.value;
      rafQueue.delete(id);
      clock.now = ts;
      callback(ts);
      return true;
    },
    get pending() { return rafQueue.size; },
  };
  const windowListeners = new Map();
  const fakeWindow = {
    innerWidth: 1440,
    innerHeight: 900,
    matchMedia: (query) => ({ matches: reducedMotion && query === "(prefers-reduced-motion: reduce)" }),
    addEventListener(type, listener) {
      const listeners = windowListeners.get(type) || new Set();
      listeners.add(listener);
      windowListeners.set(type, listeners);
    },
    removeEventListener(type, listener) { windowListeners.get(type)?.delete(listener); },
    dispatch(type, event) {
      for (const listener of windowListeners.get(type) || []) listener(event);
    },
  };
  const fakeDocument = {
    body: new FakeElement("body", metrics, clock),
    createElement(tagName) { return new FakeElement(tagName, metrics, clock); },
    createElementNS(_namespace, tagName) { return new FakeElement(tagName, metrics, clock, true); },
    createTextNode(text) {
      const node = new FakeElement("#text", metrics, clock);
      node.textContent = text;
      return node;
    },
  };
  const globals = ["window", "document", "requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "clearTimeout"].map((key) => ({
    key,
    hadValue: Object.prototype.hasOwnProperty.call(globalThis, key),
    value: globalThis[key],
  }));
  globalThis.window = fakeWindow;
  globalThis.document = fakeDocument;
  globalThis.requestAnimationFrame = raf.requestAnimationFrame;
  globalThis.cancelAnimationFrame = raf.cancelAnimationFrame;
  globalThis.setTimeout = fakeSetTimeout;
  globalThis.clearTimeout = fakeClearTimeout;

  const root = new FakeElement("div", metrics, clock);
  const wrap = new FakeElement("div", metrics, clock);
  wrap.className = "rl-dock-wrap";
  const inner = new FakeElement("div", metrics, clock);
  inner.className = "rl-dock-inner";
  const barEl = new FakeElement("div", metrics, clock);
  barEl.rect = { left: 440, top: 826, width: 560, height: 48 };
  root.appendChild(wrap);
  wrap.appendChild(inner);
  let dock = "bottom-center";
  const controller = createMagneticDockController(root, {
    wrap,
    inner,
    barEl,
    getDock: () => dock,
    setDock: (nextDock) => { dock = nextDock; },
    t: (_key, fallback) => fallback,
  });

  function resetMetrics() {
    metrics.ghostLabelTextWrites = 0;
    metrics.ghostWidthWrites = 0;
    metrics.ghostHeightWrites = 0;
    metrics.ghostMagnetWrites = 0;
    metrics.ghostTransformWrites = 0;
    metrics.ghostOffsetWidthReads = 0;
    metrics.ghostOffsetHeightReads = 0;
    metrics.svgGeometryAttrWrites = 0;
    metrics.barCommits = [];
    metrics.moveTimes = [];
  }

  function pointer(type, clientX, clientY) {
    if (type === "pointermove") metrics.moveTimes.push(clock.now);
    fakeWindow.dispatch(type, {
      button: 0,
      clientX,
      clientY,
      target: barEl,
      preventDefault() {},
      stopPropagation() {},
    });
  }

  return {
    metrics,
    clock,
    raf,
    root,
    wrap,
    inner,
    barEl,
    controller,
    pointer,
    escape() {
      fakeWindow.dispatch("keydown", { key: "Escape", preventDefault() {}, stopPropagation() {} });
    },
    runTimeouts() {
      const callbacks = [...timers.values()].map(({ callback }) => callback);
      timers.clear();
      for (const callback of callbacks) callback();
    },
    resetMetrics,
    dispose() {
      controller.destroy();
      for (const { key, hadValue, value } of globals) {
        if (hadValue) globalThis[key] = value;
        else Reflect.deleteProperty(globalThis, key);
      }
    },
  };
}

function findByClass(root, className) {
  const pending = [root];
  while (pending.length > 0) {
    const node = pending.pop();
    if (node.classList.contains(className)) return node;
    pending.push(...node.children);
  }
  return null;
}

function cssDeclaration(selector, source = css) {
  return [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((match) =>
      match[1].replace(/\/\*[\s\S]*?\*\//g, "").split(",").some((item) => item.trim() === selector)
    )
    .map((match) => match[2])
    .join("\n");
}

function startDrag(harness) {
  harness.clock.now = 0;
  harness.controller.startDrag(
    { button: 0, clientX: 720, clientY: 850, target: null },
    { immediate: true }
  );
  harness.clock.now = 1000 / 300;
  harness.pointer("pointermove", 800, 850);
}

function runCadence(displayHz, inputHz = 300) {
  const harness = makeHarness();
  try {
    startDrag(harness);
    const durationMs = 3000;
    const inputInterval = 1000 / inputHz;
    const frameInterval = 1000 / displayHz;
    let nextInput = inputInterval;
    for (let frameTs = frameInterval; frameTs <= durationMs + 0.001; frameTs += frameInterval) {
      while (nextInput <= frameTs + 0.001) {
        harness.clock.now = nextInput;
        const x = 720 + 160 * Math.sin((2 * Math.PI * nextInput) / 500);
        harness.pointer("pointermove", Math.round(x), 850);
        nextInput += inputInterval;
      }
      harness.raf.step(frameTs);
    }

    const commits = harness.metrics.barCommits.filter(({ value }) => value.includes("rotate("));
    const uniqueCommits = [...new Map(commits.map((commit) => [commit.ts.toFixed(3), commit])).values()];
    const intervals = uniqueCommits.slice(1).map((commit, index) => commit.ts - uniqueCommits[index].ts);
    const latencies = harness.metrics.moveTimes
      .map((moveTs) => uniqueCommits.find((commit) => commit.ts >= moveTs - 0.001))
      .filter(Boolean)
      .map((commit, index) => commit.ts - harness.metrics.moveTimes[index]);
    const tilts = uniqueCommits.map(({ value }) => Number(/rotate\(([-\d.]+)deg\)/.exec(value)?.[1] || 0));
    const maxAbsTilt = Math.max(...tilts.map(Math.abs));
    const commitsPerSecond = uniqueCommits.filter(({ ts }) => ts > 0 && ts <= durationMs).length / (durationMs / 1000);

    harness.clock.now = durationMs;
    harness.pointer("pointerup", 720, 850);
    const tether = findByClass(harness.root, "rl-dock-tether") || findByClass(harness.root, "rl-dock-tether-line");
    const result = {
      commitsPerSecond,
      maxIntervalMs: Math.max(...intervals),
      gapsOver100ms: intervals.filter((interval) => interval > 100).length,
      maxInputLatencyMs: Math.max(...latencies),
      maxAbsTilt,
      pendingRafs: harness.raf.pending,
      tetherOpacity: tether?.style.opacity,
    };
    return result;
  } finally {
    harness.dispose();
  }
}

test("magnetic dock: steady drag avoids repeated ghost and SVG writes", () => {
  const harness = makeHarness();
  try {
    harness.resetMetrics();
    startDrag(harness);
    const frameInterval = 1000 / 300;
    for (let frameTs = frameInterval; frameTs <= 3000; frameTs += frameInterval) {
      harness.clock.now = frameTs;
      const x = 800 + 40 * Math.sin((2 * Math.PI * frameTs) / 500);
      harness.pointer("pointermove", Math.round(x), 850);
      harness.raf.step(frameTs);
    }
    harness.clock.now = 3000;
    harness.pointer("pointerup", 800, 850);

    assert.ok(harness.metrics.ghostLabelTextWrites <= 1, `text writes: ${harness.metrics.ghostLabelTextWrites}`);
    assert.ok(harness.metrics.ghostWidthWrites <= 1, `width writes: ${harness.metrics.ghostWidthWrites}`);
    assert.ok(harness.metrics.ghostHeightWrites <= 1, `height writes: ${harness.metrics.ghostHeightWrites}`);
    assert.ok(harness.metrics.ghostMagnetWrites <= 1, `magnet writes: ${harness.metrics.ghostMagnetWrites}`);
    assert.equal(harness.metrics.svgGeometryAttrWrites, 0);
  } finally {
    harness.dispose();
  }
});

test("magnetic dock: slot change updates ghost without forced reflow", () => {
  const harness = makeHarness();
  try {
    startDrag(harness);
    harness.raf.step(1000 / 60);
    harness.resetMetrics();
    harness.clock.now = 20;
    harness.pointer("pointermove", 180, 50);
    harness.clock.now = 2 * (1000 / 60);
    harness.raf.step(2 * (1000 / 60));

    const ghost = findByClass(harness.root, "rl-dock-ghost");
    const label = findByClass(harness.root, "rl-dock-ghost-label");
    assert.equal(findByClass(harness.root, "rl-dropzones").classList.contains("is-dragging"), true);
    assert.equal(label.textContent, "Top left");
    assert.equal(ghost.style.transform, "translate3d(16px, 16px, 0)");
    assert.equal(harness.metrics.ghostOffsetWidthReads, 0);
  } finally {
    harness.dispose();
  }
});

test("magnetic dock: clears input shield and pending frames on teardown", () => {
  const harness = makeHarness();
  try {
    startDrag(harness);
    assert.equal(findByClass(harness.root, "rl-dropzones").classList.contains("is-dragging"), true);
    harness.pointer("pointerup", 800, 850);
    assert.equal(findByClass(harness.root, "rl-dropzones").classList.contains("is-dragging"), false);
    assert.equal(harness.raf.pending, 0);
  } finally {
    harness.dispose();
  }
});

test("magnetic dock: commits at least 55fps on a 144Hz display", () => {
  const at144Hz = runCadence(144);
  const at144Hz60Input = runCadence(144, 60);
  for (const result of [at144Hz, at144Hz60Input]) {
    assert.ok(result.commitsPerSecond >= 55, `commit rate: ${result.commitsPerSecond}`);
    assert.ok(result.maxIntervalMs <= 25, `max interval: ${result.maxIntervalMs}`);
    assert.equal(result.gapsOver100ms, 0);
  }
});

test("magnetic dock: keeps 60Hz commits and tilt at 60Hz and 300Hz", () => {
  const at60Hz = runCadence(60);
  const at300Hz = runCadence(300);

  for (const result of [at60Hz, at300Hz]) {
    assert.ok(result.commitsPerSecond >= 55 && result.commitsPerSecond <= 77, `commit rate: ${result.commitsPerSecond}`);
    assert.ok(result.maxIntervalMs <= 20, `max interval: ${result.maxIntervalMs}`);
    assert.equal(result.gapsOver100ms, 0);
    assert.ok(result.maxInputLatencyMs <= 20, `input latency: ${result.maxInputLatencyMs}`);
    assert.equal(result.pendingRafs, 0);
    assert.equal(result.tetherOpacity, "0");
  }
  assert.ok(Math.abs(at60Hz.maxAbsTilt - at300Hz.maxAbsTilt) < 0.25, `${at60Hz.maxAbsTilt} vs ${at300Hz.maxAbsTilt}`);
});

test("magnetic dock: settle transitionend cannot cancel a newer drag", () => {
  const harness = makeHarness();
  try {
    startDrag(harness);
    harness.pointer("pointerup", 800, 850);
    assert.match(harness.inner.style.transform, /translate3d\(0, 0, 0\) scale\(1\)/);

    startDrag(harness);
    harness.clock.now = 1000 / 60;
    harness.raf.step(1000 / 60);
    const dragTransform = harness.inner.style.transform;
    assert.equal(harness.wrap.classList.contains("is-dragging-dock"), true);

    harness.inner.dispatch("transitionend", {
      target: harness.inner,
      propertyName: "transform",
      elapsedTime: 0.3,
    });

    assert.equal(harness.inner.style.transform, dragTransform);
    assert.equal(harness.wrap.classList.contains("is-dragging-dock"), true);
    assert.equal(harness.barEl.classList.contains("is-landed"), false);
  } finally {
    harness.dispose();
  }
});

test("magnetic dock: canceling a drag clears its settling lifecycle", () => {
  for (const cancelDrag of [
    (harness) => harness.escape(),
    (harness) => harness.pointer("pointercancel", 800, 850),
  ]) {
    const harness = makeHarness();
    try {
      startDrag(harness);
      cancelDrag(harness);
      assert.equal(harness.controller.isDragging(), false);
      assert.equal(harness.wrap.classList.contains("is-dragging-dock"), false);
      assert.match(harness.inner.style.transition, /^transform \d+ms cubic-bezier\(/);

      harness.inner.dispatch("transitionend", {
        target: harness.inner,
        propertyName: "transform",
        elapsedTime: 0.3,
      });
      assert.equal(harness.inner.style.transition, "");
      assert.equal(harness.inner.style.transform, "");
      assert.equal(harness.wrap.classList.contains("is-settling-dock"), false);
    } finally {
      harness.dispose();
    }
  }
});

test("magnetic dock: destroy removes active settle transition listeners", () => {
  const harness = makeHarness();
  startDrag(harness);
  harness.pointer("pointerup", 800, 850);
  const settleTransform = harness.inner.style.transform;

  harness.controller.destroy();
  harness.inner.dispatch("transitionend", {
    target: harness.inner,
    propertyName: "transform",
    elapsedTime: 0.3,
  });

  assert.equal(harness.inner.style.transform, settleTransform);
  assert.equal(harness.inner.listeners.get("transitionend").size, 0);
  harness.dispose();
});

test("magnetic dock: destroy removes active drag and settle listeners", () => {
  const harness = makeHarness();
  startDrag(harness);
  harness.raf.step(1000 / 60);
  harness.controller.destroy();
  const destroyedTransform = harness.inner.style.transform;
  harness.pointer("pointermove", 900, 850);

  harness.inner.dispatch("transitionend", {
    target: harness.inner,
    propertyName: "transform",
    elapsedTime: 0.3,
  });

  assert.equal(harness.controller.isDragging(), false);
  assert.equal(harness.inner.style.transform, destroyedTransform);
  assert.equal(harness.inner.listeners.get("transitionend")?.size || 0, 0);
  harness.dispose();
});

test("magnetic dock CSS: drag feedback matches tested H6 without changing resting styles", () => {
  const dock = cssDeclaration(".rl-dock-wrap.is-dragging-dock .rl-dock");
  const draw = cssDeclaration(".rl-draw-wrap.is-dragging-dock .rl-draw-bar");
  const ghost = cssDeclaration(".rl-dropzones.is-dragging .rl-dock-ghost");

  for (const declaration of [dock, draw]) {
    assert.match(declaration, /backdrop-filter:\s*none/);
    assert.match(declaration, /-webkit-backdrop-filter:\s*none/);
    assert.match(declaration, /background:\s*var\(--rl-bg-solid\)/);
    assert.match(declaration, /box-shadow:\s*0 8px 20px rgba\(0,\s*0,\s*0,\s*0\.18\)/);
    assert.match(declaration, /transition:\s*none/);
    assert.doesNotMatch(declaration, /!important/);
  }
  assert.match(ghost, /backdrop-filter:\s*none/);
  assert.match(ghost, /-webkit-backdrop-filter:\s*none/);
  assert.match(ghost, /box-shadow:\s*0 8px 20px rgba\(0,\s*0,\s*0,\s*0\.18\)/);
  assert.match(ghost, /transition:\s*transform 240ms cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/);
  assert.doesNotMatch(ghost, /background:/);

  for (const selector of [".rl-dock", ".rl-draw-bar"]) {
    const resting = cssDeclaration(selector);
    assert.match(resting, /backdrop-filter:\s*blur\(22px\)/);
    assert.match(resting, /background:\s*var\(--rl-bg\)/);
    assert.match(resting, /transition:\s*box-shadow 200ms/);
    assert.doesNotMatch(resting, /background:\s*var\(--rl-bg-solid\)/);
  }
});

test("magnetic dock CSS: bar transform interpolation is limited to no-preference drag", () => {
  const match = /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{([\s\S]*?)\n\}/.exec(css);
  assert.ok(match, "no-preference media rule exists");
  const media = match[1];
  for (const selector of [
    "#rl-root .rl-dock-wrap.is-dragging-dock .rl-dock-inner",
    "#rl-root .rl-draw-wrap.is-dragging-dock .rl-draw-inner",
  ]) {
    assert.ok(media.includes(selector));
  }
  assert.match(cssDeclaration("#rl-root .rl-dock-wrap.is-dragging-dock .rl-dock-inner", media), /transition:\s*transform 12ms linear/);
  assert.match(cssDeclaration("#rl-root .rl-draw-wrap.is-dragging-dock .rl-draw-inner", media), /transition:\s*transform 12ms linear/);
  assert.doesNotMatch(css.replace(match[0], ""), /\.rl-(?:dock|draw)-wrap\.is-dragging-dock \.rl-(?:dock|draw)-inner\s*\{[^}]*transition:\s*transform 12ms linear/s);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test("magnetic dock: CSS transform interpolation remains active only during normal drag", () => {
  const harness = makeHarness();
  try {
    startDrag(harness);
    assert.equal(harness.wrap.classList.contains("is-dragging-dock"), true);
    assert.equal(harness.inner.style.transition, "");

    harness.pointer("pointerup", 800, 850);
    assert.equal(harness.wrap.classList.contains("is-dragging-dock"), false);
    assert.match(harness.inner.style.transition, /^transform \d+ms cubic-bezier\(/);
    harness.inner.dispatch("transitionend", {
      target: harness.inner,
      propertyName: "transform",
      elapsedTime: 0.3,
    });
    assert.equal(harness.inner.style.transition, "");
    assert.equal(harness.inner.style.transform, "");
  } finally {
    harness.dispose();
  }
});

test("magnetic dock: normal settle completes after its fallback duration", () => {
  const harness = makeHarness();
  try {
    startDrag(harness);
    harness.pointer("pointerup", 800, 850);
    assert.match(harness.inner.style.transition, /^transform \d+ms cubic-bezier\(/);
    assert.equal(harness.wrap.classList.contains("is-settling-dock"), true);

    harness.runTimeouts();

    assert.equal(harness.inner.style.transition, "");
    assert.equal(harness.inner.style.transform, "");
    assert.equal(harness.wrap.classList.contains("is-settling-dock"), false);
  } finally {
    harness.dispose();
  }
});

test("magnetic dock: reduced motion keeps drag and settle interpolation disabled", () => {
  const harness = makeHarness({ reducedMotion: true });
  try {
    startDrag(harness);
    assert.equal(harness.wrap.classList.contains("is-dragging-dock"), true);
    assert.equal(harness.inner.style.transition, "none");

    harness.pointer("pointerup", 800, 850);
    assert.equal(harness.wrap.classList.contains("is-dragging-dock"), false);
    assert.equal(harness.inner.style.transition, "none");
  } finally {
    harness.dispose();
  }
});

test("magnetic dock CSS: drag tether and ghost use compositor-safe properties", () => {
  const declaration = (selector) => {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const rule = rules.find((match) =>
      match[1].replace(/\/\*[\s\S]*?\*\//g, "").split(",").some((item) => item.trim() === selector)
    );
    return rule?.[2] || "";
  };
  const ghost = declaration(".rl-dock-ghost");
  const line = declaration(".rl-dock-tether-line");
  const dot = declaration(".rl-dock-tether-dot");

  assert.doesNotMatch(ghost, /transition:[^;]*(box-shadow|border-color)/s);
  assert.match(declaration(".rl-dropzones.is-dragging .rl-drop-scrim"), /pointer-events:\s*auto/);
  assert.match(declaration(".rl-dropzones.is-dragging .rl-drop-scrim"), /touch-action:\s*none/);
  assert.match(declaration(".rl-dock-wrap.is-dragging-dock .rl-dock"), /pointer-events:\s*none/);
  assert.match(declaration(".rl-draw-wrap.is-dragging-dock .rl-draw-bar"), /pointer-events:\s*none/);
  assert.match(line, /will-change:\s*transform,\s*opacity/);
  assert.match(dot, /will-change:\s*transform,\s*opacity/);
  assert.doesNotMatch(line, /transition:/);
  assert.doesNotMatch(dot, /transition:/);
});

test("magnetic dock CSS: dropzone layer stays stable through docking swaps", () => {
  const declaration = (selector) => {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const rule = rules.find((match) =>
      match[1].replace(/\/\*[\s\S]*?\*\//g, "").split(",").some((item) => item.trim() === selector)
    );
    return rule?.[2] || "";
  };
  const baseZone = declaration(".rl-dropzone");
  const dragZone = declaration(".rl-dropzones.is-dragging .rl-dropzone");

  assert.match(baseZone, /transition:\s*opacity 200ms/);
  assert.match(dragZone, /transition:\s*none/);
  assert.match(dragZone, /will-change:\s*opacity/);
  assert.match(dragZone, /opacity:\s*0\.85/);
});
