// SPDX-License-Identifier: MIT
// Lightweight 8-language translator and Web Speech dictation locale resolver.

export const SUPPORTED_LANGUAGES = ["en", "pt", "es", "fr", "de", "ja", "zh", "ru"];

export function resolveUiLanguage(raw, navigatorLang = "en") {
  if (typeof raw === "string" && SUPPORTED_LANGUAGES.includes(raw)) return raw;
  const probe = String(raw && raw !== "auto" ? raw : navigatorLang || "en").toLowerCase();
  if (probe.startsWith("pt")) return "pt";
  if (probe.startsWith("es")) return "es";
  if (probe.startsWith("fr")) return "fr";
  if (probe.startsWith("de")) return "de";
  if (probe.startsWith("ja")) return "ja";
  if (probe.startsWith("zh")) return "zh";
  if (probe.startsWith("ru")) return "ru";
  return "en";
}

export function dictateLocale(lang, navigatorLang = "en-US") {
  if (lang === "pt") return "pt-BR";
  if (lang === "es") return "es-ES";
  if (lang === "fr") return "fr-FR";
  if (lang === "de") return "de-DE";
  if (lang === "ja") return "ja-JP";
  if (lang === "zh") return "zh-CN";
  if (lang === "ru") return "ru-RU";
  if (lang === "en") return "en-US";
  return navigatorLang || "en-US";
}

export function interpolate(template, vars) {
  if (typeof template !== "string") return "";
  if (!vars || typeof vars !== "object") return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match
  );
}

export function createTranslator(dictionaries, initialLang = "auto", navLang) {
  const browserLang =
    navLang || (typeof navigator !== "undefined" && navigator.language ? navigator.language : "en");
  let activeLang = resolveUiLanguage(initialLang, browserLang);

  function t(key, fallbackOrVars, maybeVars) {
    const dict = dictionaries[activeLang] ?? dictionaries.en ?? {};
    const enDict = dictionaries.en ?? {};
    const fallbackStr = typeof fallbackOrVars === "string" ? fallbackOrVars : key;
    const vars = typeof fallbackOrVars === "string" ? maybeVars : fallbackOrVars;
    const raw = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : Object.prototype.hasOwnProperty.call(enDict, key)
        ? enDict[key]
        : fallbackStr;
    return interpolate(raw, vars);
  }

  t.setLang = (next, nextNav) => {
    activeLang = resolveUiLanguage(next, nextNav || browserLang);
    return activeLang;
  };
  t.getLang = () => activeLang;
  return t;
}
