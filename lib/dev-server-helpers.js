// SPDX-License-Identifier: MIT
import path from "node:path";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm"
};

export function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

export function resolveStaticPath(pathname, docsRoot) {
  if (typeof pathname !== "string" || pathname.includes("\0")) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;

  let relative;
  if (decoded === "/" || decoded === "/index.html") {
    relative = path.join("demo", "index.html");
  } else if (decoded.startsWith("/docs/")) {
    relative = decoded.slice("/docs/".length);
  } else if (decoded.startsWith("/assets/") || decoded.startsWith("/demo/")) {
    relative = decoded.slice(1);
  } else {
    relative = path.join("demo", decoded.replace(/^\/+/, ""));
  }

  const root = path.resolve(docsRoot);
  const candidate = path.resolve(root, relative);
  if (candidate !== root && !candidate.startsWith(root + path.sep)) return null;
  return candidate;
}

export function isSameOriginAsHost(originHeader, hostHeader) {
  if (typeof originHeader !== "string" || originHeader === "") return false;
  if (typeof hostHeader !== "string" || hostHeader === "") return false;
  let parsedOrigin;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }
  if (parsedOrigin.protocol !== "http:" && parsedOrigin.protocol !== "https:") return false;
  return parsedOrigin.host.toLowerCase() === hostHeader.trim().toLowerCase();
}

export function rewriteProxiedApiBase(html, loopbackPort) {
  if (typeof html !== "string" || !Number.isInteger(loopbackPort)) return html;
  const target = `"apiBase":"http://127.0.0.1:${loopbackPort}"`;
  return html.replace(target, `"apiBase":""`);
}
