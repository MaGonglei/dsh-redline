// SPDX-License-Identifier: MIT
// Deterministic Remotion/Hyperframes-compatible motion & timeline engine for Redline Atelier tours and promo reels.

export const HYPERFRAMES_FPS = 30;

export function clampVal(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export const EASING = {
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

export function hfInterpolate(frame, inputRange, outputRange, options = {}) {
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

export function hfSpring({ frame, fps = HYPERFRAMES_FPS, delay = 0, config = {} }) {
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

export const PROMO_SCENES = [
  { id: "hero", label: "01 Intro", from: 0, duration: 110 },
  { id: "pin", label: "02 Pin & Context", from: 110, duration: 155 },
  { id: "style", label: "03 Style Workbench", from: 265, duration: 160 },
  { id: "audit-draw", label: "04 A11y & Draw", from: 425, duration: 160 },
  { id: "handoff", label: "05 Dock & Handoff", from: 585, duration: 135 },
];

export const PROMO_DURATION_FRAMES = PROMO_SCENES.reduce((acc, s) => Math.max(acc, s.from + s.duration), 0);

export const TOUR_CHAPTERS = [
  { id: "pin", index: 0, key: "C", mode: "comment", duration: 150 },
  { id: "style", index: 1, key: "V", mode: "adjust", duration: 150 },
  { id: "audit-draw", index: 2, key: "A", mode: "audit", duration: 165 },
  { id: "handoff", index: 3, key: "L", mode: "ledger", duration: 145 },
];

export function resolveScene(frame, scenes = PROMO_SCENES) {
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

export function formatTimecode(frame, fps = HYPERFRAMES_FPS) {
  const safeFps = Math.max(1, Number(fps) || HYPERFRAMES_FPS);
  const secs = Math.max(0, (Number(frame) || 0) / safeFps);
  const mins = Math.floor(secs / 60);
  const rem = secs - mins * 60;
  return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
}
