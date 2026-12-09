import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = path.join(ROOT, "src", "overlay");

const MODULES = [
  "core/hotkeys.js",
  "core/i18n.js",
  "core/dom.js",
  "core/geometry.js",
  "core/color-a11y.js",
  "core/css-engine.js",
  "core/draw-engine.js",
  "core/capture.js",
  "core/store.js",
  "core/hyperframes.js",
  "core/raf.js",
  "ui/icons.js",
  "ui/dom-builder.js",
  "ui/tour-toasts.js",
  "ui/reticle.js",
  "ui/magnetic-dock.js",
  "ui/dock.js",
  "ui/pins.js",
  "ui/pin-ledger.js",
  "ui/composer.js",
  "ui/pin-inspector.js",
  "ui/style-inspector.js",
  "ui/audit-drawer.js",
  "ui/draw-studio.js",
  "index.js",
];

const LOCALE_MAP = [
  ["en", "locale/en.json"],
  ["pt", "locale/pt-BR.json"],
  ["es", "locale/es.json"],
  ["fr", "locale/fr.json"],
  ["de", "locale/de.json"],
  ["ja", "locale/ja.json"],
  ["zh", "locale/zh-CN.json"],
  ["ru", "locale/ru.json"],
];

function resolveId(fromId, spec) {
  const baseDir = path.posix.dirname(fromId);
  return path.posix.normalize(path.posix.join(baseDir, spec));
}

function transformModule(id, source) {
  let code = source.replace(/\r\n/g, "\n");
  const exported = [];

  code = code.replace(
    /^import\s*\{([\s\S]*?)\}\s*from\s*["']([^"']+)["'];?/gm,
    (_match, names, spec) => {
      const targetId = resolveId(id, spec);
      const destructured = names
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((part) => part.replace(/\s+as\s+/g, ": "))
        .join(", ");
      return `const { ${destructured} } = __req(${JSON.stringify(targetId)});`;
    }
  );

  code = code.replace(/^export\s+(async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/gm, (_m, asyncKw, name) => {
    exported.push(name);
    return `${asyncKw || ""}function ${name}(`;
  });

  code = code.replace(/^export\s+(const|let)\s+([A-Za-z0-9_$]+)\s*=/gm, (_m, kw, name) => {
    exported.push(name);
    return `${kw} ${name} =`;
  });

  const exportFooter = exported.map((name) => `  exports.${name} = ${name};`).join("\n");
  return `  __mods[${JSON.stringify(id)}] = function(__req, exports) {\n${code}\n${exportFooter}\n  };`;
}

function loadLocales() {
  const out = {};
  for (const [key, relPath] of LOCALE_MAP) {
    const raw = JSON.parse(readFileSync(path.join(ROOT, relPath), "utf8"));
    const cleaned = { ...raw };
    delete cleaned.meta;
    out[key] = cleaned;
  }
  return out;
}

const css = readFileSync(path.join(SRC_ROOT, "styles", "redline.css"), "utf8").replace(/\r\n/g, "\n");
const locales = loadLocales();

const bundledModules = MODULES.map((id) => {
  const fullPath = path.join(SRC_ROOT, ...id.split("/"));
  const src = readFileSync(fullPath, "utf8");
  return transformModule(id, src);
}).join("\n\n");

const output = `(function () {
  "use strict";
  const __mods = Object.create(null);
  const __cache = Object.create(null);
  function __req(id) {
    if (__cache[id]) return __cache[id];
    const fn = __mods[id];
    if (!fn) throw new Error("Redline module not found: " + id);
    const exports = Object.create(null);
    __cache[id] = exports;
    fn(__req, exports);
    return exports;
  }

${bundledModules}

  const REDLINE_CSS = ${JSON.stringify(css)};
  const UI_LOCALES = ${JSON.stringify(locales)};
  const entry = __req("index.js");
  entry.bootRedlineOverlay({ cssText: REDLINE_CSS, locales: UI_LOCALES });
})();
`;

new vm.Script(output, { filename: "lib/overlay.js" });

const outPath = path.join(ROOT, "lib", "overlay.js");
writeFileSync(outPath, output, "utf8");
console.log(`lib/overlay.js built: ${output.length} chars (${MODULES.length} modules, css ${css.length} chars)`);
