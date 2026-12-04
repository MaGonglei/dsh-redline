import { el, clear, svgIcon, makeDraggable, copyText } from "./dom-builder.js";
import { locate, ancestorTrail, quickLabel } from "../core/dom.js";
import { placePopover, roundPx } from "../core/geometry.js";
import { buildCssPatch } from "../core/css-engine.js";
import { auditElement, imageFormatHint, imageScaleNote } from "../core/color-a11y.js";

export function createPinInspector(root, { store, t, actions }) {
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
