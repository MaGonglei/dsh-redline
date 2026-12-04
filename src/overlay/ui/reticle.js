import { el, clear } from "./dom-builder.js";
import { quickLabel, detectComponentName } from "../core/dom.js";
import {
  roundPx,
  boxModelOf,
  marginBandsFor,
  paddingBandsFor,
  gapBandsFor,
  measureBetween,
} from "../core/geometry.js";

export function createReticle(root) {
  const layer = el("div", { class: "rl-reticle-layer" });
  const bandsBox = el("div");
  const guidesBox = el("div");
  const groupBox = el("div");
  const reticle = el("div", { class: "rl-reticle", style: { display: "none" } }, [
    el("span", { class: "rl-bracket nw" }),
    el("span", { class: "rl-bracket ne" }),
    el("span", { class: "rl-bracket sw" }),
    el("span", { class: "rl-bracket se" }),
  ]);
  const loupe = el("div", { class: "rl-loupe", style: { display: "none" } });

  layer.appendChild(bandsBox);
  layer.appendChild(groupBox);
  layer.appendChild(reticle);
  layer.appendChild(guidesBox);
  layer.appendChild(loupe);
  root.appendChild(layer);

  function hide() {
    reticle.style.display = "none";
    loupe.style.display = "none";
    clear(bandsBox);
    clear(guidesBox);
  }

  function renderBand(band, cls) {
    if (band.width < 1 || band.height < 1) return;
    const showVal = band.value >= 4 && ((band.width >= 18 && band.height >= 12) || (band.height >= 18 && band.width >= 12));
    bandsBox.appendChild(
      el("div", {
        class: `rl-band ${cls}`,
        text: showVal ? String(band.value) : "",
        style: {
          left: `${Math.round(band.left)}px`,
          top: `${Math.round(band.top)}px`,
          width: `${Math.round(band.width)}px`,
          height: `${Math.round(band.height)}px`,
        },
      })
    );
  }

  function showHover(target, opts = {}) {
    if (!target || typeof target.getBoundingClientRect !== "function") {
      hide();
      return;
    }
    const r = target.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      hide();
      return;
    }

    reticle.style.display = "block";
    reticle.classList.toggle("is-group", opts.mode === "group");
    reticle.style.left = `${Math.round(r.left)}px`;
    reticle.style.top = `${Math.round(r.top)}px`;
    reticle.style.width = `${Math.round(r.width)}px`;
    reticle.style.height = `${Math.round(r.height)}px`;

    // Dual-row optical Loupe HUD
    clear(loupe);
    const label = quickLabel(target);
    const comp = detectComponentName(target);
    const cs = window.getComputedStyle(target);
    const fontSize = cs ? cs.fontSize : "";
    const dims = `${roundPx(r.width)} × ${roundPx(r.height)} px`;

    const row1 = el("div", { class: "rl-loupe-row1" }, [
      el("span", { text: label }),
      comp ? el("span", { class: "rl-loupe-comp", text: `· <${comp}>` }) : null,
    ]);
    const row2 = el("div", { class: "rl-loupe-row2" }, [
      el("span", { text: dims }),
      fontSize ? el("span", { text: `· ${fontSize}` }) : null,
    ]);
    loupe.appendChild(row1);
    loupe.appendChild(row2);
    loupe.style.display = "flex";

    const loupeH = 44;
    const loupeW = Math.min(300, Math.max(150, (label.length + (comp ? comp.length + 5 : 0)) * 7.2 + 24));
    let lx = r.left;
    let ly = r.top - loupeH - 8;
    if (ly < 8) ly = r.bottom + 8;
    if (ly + loupeH > window.innerHeight - 8) ly = Math.max(8, r.top + 8);
    if (lx + loupeW > window.innerWidth - 8) lx = Math.max(8, window.innerWidth - loupeW - 8);
    if (lx < 8) lx = 8;
    loupe.style.left = `${Math.round(lx)}px`;
    loupe.style.top = `${Math.round(ly)}px`;

    // Box-Model overlay bands when rulerOn or adjust mode
    clear(bandsBox);
    if (opts.rulerOn || opts.mode === "adjust") {
      const bm = boxModelOf(target);
      if (bm) {
        for (const b of marginBandsFor(r, bm)) renderBand(b, "rl-band-margin");
        for (const b of paddingBandsFor(r, bm)) renderBand(b, "rl-band-padding");
        for (const b of gapBandsFor(target, bm)) renderBand(b, "rl-band-gap");
      }
    }

    // Alt-hold Figma-style spacing guides against reference element
    clear(guidesBox);
    if (opts.measureRef && opts.measureRef !== target && typeof opts.measureRef.getBoundingClientRect === "function") {
      const refRect = opts.measureRef.getBoundingClientRect();
      const segs = measureBetween(r, refRect);
      for (const seg of segs) {
        if (seg.axis === "h") {
          const w = Math.max(1, seg.end - seg.start);
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide",
              style: { left: `${Math.round(seg.start)}px`, top: `${Math.round(seg.y)}px`, width: `${Math.round(w)}px`, height: "1.5px" },
            })
          );
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide-label",
              text: `${seg.distance}px`,
              style: { left: `${Math.round((seg.start + seg.end) / 2)}px`, top: `${Math.round(seg.y)}px` },
            })
          );
        } else {
          const h = Math.max(1, seg.end - seg.start);
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide",
              style: { left: `${Math.round(seg.x)}px`, top: `${Math.round(seg.start)}px`, width: "1.5px", height: `${Math.round(h)}px` },
            })
          );
          guidesBox.appendChild(
            el("div", {
              class: "rl-guide-label",
              text: `${seg.distance}px`,
              style: { left: `${Math.round(seg.x)}px`, top: `${Math.round((seg.start + seg.end) / 2)}px` },
            })
          );
        }
      }
    }
  }

  function renderGroupSelection(elements = []) {
    clear(groupBox);
    elements.forEach((node, i) => {
      if (!node || typeof node.getBoundingClientRect !== "function") return;
      const r = node.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      groupBox.appendChild(
        el("div", {
          class: "rl-group-outline",
          style: {
            left: `${Math.round(r.left)}px`,
            top: `${Math.round(r.top)}px`,
            width: `${Math.round(r.width)}px`,
            height: `${Math.round(r.height)}px`,
          },
        }, [el("span", { class: "rl-group-index", text: String(i + 1) })])
      );
    });
  }

  function pulseElement(target, variant = "") {
    if (!target || typeof target.getBoundingClientRect !== "function") return;
    const r = target.getBoundingClientRect();
    const ring = el("div", {
      class: variant === "fix" ? "rl-radar-ring is-fix" : "rl-radar-ring",
      style: {
        left: `${Math.round(r.left - 4)}px`,
        top: `${Math.round(r.top - 4)}px`,
        width: `${Math.round(r.width + 8)}px`,
        height: `${Math.round(r.height + 8)}px`,
      },
    });
    layer.appendChild(ring);
    setTimeout(() => ring.remove(), 880);
  }

  return {
    showHover,
    hide,
    renderGroupSelection,
    pulseElement,
    destroy() {
      layer.remove();
    },
  };
}
