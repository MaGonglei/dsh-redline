import { el, clear, svgIcon } from "./dom-builder.js";
import { isOverlayNode, quickLabel, cssPath } from "../core/dom.js";
import { auditElement, groupAuditFindings } from "../core/color-a11y.js";
import { createFrameScheduler } from "../core/raf.js";

const CHECK_TITLE_KEYS = {
  contrast: ["auditCheckContrast", "Low text contrast"],
  alt: ["auditCheckAlt", "Missing image alt"],
  name: ["auditCheckName", "Missing accessible name"],
  targetSize: ["auditCheckTargetSize", "Undersized touch target"],
  overflow: ["auditCheckOverflow", "Horizontal overflow"],
};

export function createAuditDrawer(root, { store, t, actions }) {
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
