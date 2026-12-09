// SPDX-License-Identifier: MIT
// Frame-capped rAF scheduler: one commit per interval, a guaranteed trailing frame, and zero rAF while idle.

export function createFrameScheduler(fn, fps = 60, deps = {}) {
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
