import { el, clear, svgIcon } from "./dom-builder.js";
import { locate } from "../core/dom.js";

export function createPinLedger(root, { store, t, actions }) {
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
