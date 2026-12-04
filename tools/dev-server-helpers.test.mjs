// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  contentTypeFor,
  isSameOriginAsHost,
  resolveStaticPath,
  rewriteProxiedApiBase
} from "../lib/dev-server-helpers.js";
import { createDevServer } from "../server.js";

test("resolveStaticPath maps root and docs paths safely", () => {
  const docsRoot = "/workspace/docs";
  assert.equal(resolveStaticPath("/", docsRoot), path.resolve(docsRoot, "demo/index.html"));
  assert.equal(resolveStaticPath("/index.html", docsRoot), path.resolve(docsRoot, "demo/index.html"));
  assert.equal(resolveStaticPath("/assets/icon.png", docsRoot), path.resolve(docsRoot, "assets/icon.png"));
  assert.equal(resolveStaticPath("/docs/assets/demo.gif", docsRoot), path.resolve(docsRoot, "assets/demo.gif"));
});

test("resolveStaticPath blocks directory traversal and null bytes", () => {
  const docsRoot = "/workspace/docs";
  assert.equal(resolveStaticPath("/../../package.json", docsRoot), null);
  assert.equal(resolveStaticPath("/docs/../package.json", docsRoot), null);
  assert.equal(resolveStaticPath("/%2e%2e/%2e%2e/etc/passwd", docsRoot), null);
  assert.equal(resolveStaticPath("/index.html%00.png", docsRoot), null);
});

test("contentTypeFor returns expected MIME types", () => {
  assert.equal(contentTypeFor("index.html"), "text/html; charset=utf-8");
  assert.equal(contentTypeFor("icon.svg"), "image/svg+xml");
  assert.equal(contentTypeFor("demo.gif"), "image/gif");
  assert.equal(contentTypeFor("promo.mp4"), "video/mp4");
  assert.equal(contentTypeFor("unknown.bin"), "application/octet-stream");
});

test("isSameOriginAsHost matches http/https origins to host header", () => {
  assert.equal(isSameOriginAsHost("http://localhost:3000", "localhost:3000"), true);
  assert.equal(isSameOriginAsHost("https://ais-dev-example.run.app", "ais-dev-example.run.app"), true);
  assert.equal(isSameOriginAsHost("https://evil.example", "localhost:3000"), false);
  assert.equal(isSameOriginAsHost("javascript:alert(1)", "localhost:3000"), false);
  assert.equal(isSameOriginAsHost("", "localhost:3000"), false);
});

test("rewriteProxiedApiBase clears loopback apiBase for same-origin proxy use", () => {
  const input = `<script>window.__LR__={"pageUrl":"http://127.0.0.1:3000/","apiBase":"http://127.0.0.1:47477","settings":{}};</script>`;
  const output = rewriteProxiedApiBase(input, 47477);
  assert.ok(output.includes(`"apiBase":""`));
  assert.ok(!output.includes("47477"));
});

test("createDevServer serves demo page, health, overlay, and enforces bridge origin checks", async () => {
  const instance = await createDevServer({ port: 0, host: "127.0.0.1", redlinePort: 48200 });
  const base = `http://127.0.0.1:${instance.port}`;
  try {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const homeHtml = await home.text();
    assert.ok(homeHtml.includes("dsh-"));
    assert.ok(homeHtml.includes("Point at any element on the page"));

    const health = await fetch(`${base}/.lr/health`);
    assert.equal(health.status, 200);
    const healthJson = await health.json();
    assert.equal(healthJson.ok, true);

    const statusDenied = await fetch(`${base}/.lr/status`);
    assert.equal(statusDenied.status, 401);

    const bridgeAllowed = await fetch(`${base}/.lr/bridge`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: base },
      body: JSON.stringify({ type: "state.get", payload: {} })
    });
    assert.equal(bridgeAllowed.status, 200);
    const bridgeJson = await bridgeAllowed.json();
    assert.equal(bridgeJson.ok, true);

    const bridgeDenied = await fetch(`${base}/.lr/bridge`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://evil.example" },
      body: JSON.stringify({ type: "state.get", payload: {} })
    });
    assert.equal(bridgeDenied.status, 401);

    const proxied = await fetch(`${base}/p/${encodeURIComponent(base + "/")}`);
    assert.equal(proxied.status, 200);
    const proxiedHtml = await proxied.text();
    assert.ok(proxiedHtml.includes("/.lr/overlay.js"));
    assert.ok(proxiedHtml.includes("/.lr/bridge.js"));
    assert.ok(proxiedHtml.includes(`"apiBase":""`));
  } finally {
    await instance.close();
  }
});
