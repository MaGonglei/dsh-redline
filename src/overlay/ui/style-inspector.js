import { el, clear, svgIcon, makeDraggable, installScrub, installInputScrub } from "./dom-builder.js";
import { quickLabel, cssPath } from "../core/dom.js";
import { placePopover, roundPx } from "../core/geometry.js";
import { parseColor, hexOf } from "../core/color-a11y.js";
import {
  FONT_OPTIONS,
  FORCE_STATE_CLASSES,
  parseNumeric,
  formatNumeric,
  rootFontSizePx,
  pxToRem,
  remToPx,
  cssPasteEntries,
  parseSimpleShadow,
  serializeSimpleShadow,
  parseSimpleTransform,
  serializeSimpleTransform,
  collectCustomProps,
  createLivePatch,
  buildForceRules,
  createHistoryStack,
} from "../core/css-engine.js";

export function createStyleInspector(root, { t, onConfirm, onCancel, onToast }) {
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
