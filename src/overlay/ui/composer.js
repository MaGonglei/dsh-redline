import { el, clear, svgIcon, makeDraggable } from "./dom-builder.js";
import { quickLabel, cssPath, detectComponentName, detectPseudos } from "../core/dom.js";
import { placePopover, boxModelOf, roundPx } from "../core/geometry.js";
import { decodePastedImage } from "../core/capture.js";
import { dictateLocale } from "../core/i18n.js";

const MAX_CHARS = 300;

const QUICK_TEMPLATE_DEFS = [
  { id: "spacing", labelKey: "tmplSpacingLabel", fallbackLabel: "Tighten spacing", textKey: "tmplSpacingText", fallbackText: "Tighten padding and alignment here to match surrounding rhythm." },
  { id: "contrast", labelKey: "tmplContrastLabel", fallbackLabel: "Fix contrast", textKey: "tmplContrastText", fallbackText: "Increase text contrast to pass WCAG AA (4.5:1+)." },
  { id: "copy", labelKey: "tmplCopyLabel", fallbackLabel: "Refine copy", textKey: "tmplCopyText", fallbackText: "Shorten and clarify this copy for quicker scannability." },
  { id: "responsive", labelKey: "tmplMobileLabel", fallbackLabel: "Mobile wrap", textKey: "tmplMobileText", fallbackText: "Check mobile wrapping and prevent horizontal overflow." },
];

export function createComposer(root, { t, lang, onSubmit, onCancel }) {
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
