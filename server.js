// SPDX-License-Identifier: MIT
import { createServer, request as httpRequest } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "./lib/index.js";
import {
  contentTypeFor,
  isSameOriginAsHost,
  resolveStaticPath,
  rewriteProxiedApiBase
} from "./lib/dev-server-helpers.js";

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.join(ROOT_DIR, "docs");

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function forwardToRedline(req, res, redlinePort) {
  const incomingHost = typeof req.headers.host === "string" ? req.headers.host : "";
  const incomingOrigin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
  const loopbackHost = `127.0.0.1:${redlinePort}`;

  const headers = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (lower === "host" || lower === "origin" || lower === "accept-encoding" || lower === "connection") continue;
    headers[key] = value;
  }
  headers.host = loopbackHost;
  if (incomingOrigin !== undefined) {
    headers.origin = isSameOriginAsHost(incomingOrigin, incomingHost)
      ? `http://${loopbackHost}`
      : incomingOrigin;
  }

  const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
  const shouldRewriteHtml = pathname.startsWith("/p/") || (typeof req.headers.cookie === "string" && req.headers.cookie.includes("lr_session="));

  const upstream = httpRequest(
    {
      hostname: "127.0.0.1",
      port: redlinePort,
      method: req.method,
      path: req.url ?? "/",
      headers
    },
    async (upstreamRes) => {
      try {
        const body = await readBody(upstreamRes);
        const contentType = String(upstreamRes.headers["content-type"] ?? "");
        const outHeaders = { ...upstreamRes.headers };
        delete outHeaders["transfer-encoding"];
        delete outHeaders["content-length"];

        let payload = body;
        if (shouldRewriteHtml && /text\/html/i.test(contentType)) {
          payload = Buffer.from(rewriteProxiedApiBase(body.toString("utf8"), redlinePort), "utf8");
        }
        outHeaders["content-length"] = String(payload.length);
        res.writeHead(upstreamRes.statusCode ?? 502, outHeaders);
        res.end(payload);
      } catch (error) {
        if (!res.headersSent) {
          res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
        }
        res.end(`Proxy error: ${String(error?.message ?? error)}`);
      }
    }
  );

  upstream.on("error", (error) => {
    if (!res.headersSent) {
      res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    }
    res.end(`Upstream error: ${String(error?.message ?? error)}`);
  });

  req.pipe(upstream);
}

export async function createDevServer(options = {}) {
  const listenPort = Number.isInteger(options.port) ? options.port : Number(process.env.PORT || 3000);
  const listenHost = typeof options.host === "string" ? options.host : "0.0.0.0";
  const redlinePortOpt = Number.isInteger(options.redlinePort)
    ? options.redlinePort
    : process.env.DSH_REDLINE_PORT
      ? Number(process.env.DSH_REDLINE_PORT)
      : undefined;

  const redlineServer = await startServer(
    Number.isInteger(redlinePortOpt) ? { port: redlinePortOpt } : {}
  );

  const server = createServer(async (req, res) => {
    try {
      const parsed = new URL(req.url ?? "/", "http://127.0.0.1");
      const pathname = parsed.pathname;

      if (pathname.startsWith("/.lr/") || pathname === "/.lr" || pathname.startsWith("/p/")) {
        forwardToRedline(req, res, redlineServer.port);
        return;
      }

      if (req.method === "GET" || req.method === "HEAD") {
        if (pathname === "/demo/client.js") {
          const clientPath = path.join(ROOT_DIR, "lib", "client.js");
          const data = await readFile(clientPath);
          res.writeHead(200, {
            "content-type": "text/javascript; charset=utf-8",
            "content-length": String(data.length),
            "cache-control": "no-store"
          });
          res.end(req.method === "HEAD" ? undefined : data);
          return;
        }
        const filePath = resolveStaticPath(pathname, DOCS_DIR);
        if (filePath !== null) {
          try {
            const info = await stat(filePath);
            if (info.isFile()) {
              const data = await readFile(filePath);
              res.writeHead(200, {
                "content-type": contentTypeFor(filePath),
                "content-length": String(data.length),
                "cache-control": "no-store"
              });
              res.end(req.method === "HEAD" ? undefined : data);
              return;
            }
          } catch {
            // File not found under docs/; fall through to session proxy or 404
          }
        }
      }

      if (typeof req.headers.cookie === "string" && req.headers.cookie.includes("lr_session=")) {
        forwardToRedline(req, res, redlineServer.port);
        return;
      }

      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
    } catch (error) {
      if (!res.headersSent) {
        res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      }
      res.end(`Internal error: ${String(error?.message ?? error)}`);
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(listenPort, listenHost, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });

  const address = server.address();
  const actualPort = typeof address === "object" && address !== null ? address.port : listenPort;

  return {
    server,
    redlineServer,
    port: actualPort,
    redlinePort: redlineServer.port,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await new Promise((resolve) => redlineServer.close(resolve));
    }
  };
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  const instance = await createDevServer();
  console.log(`dsh-redline dev server listening on http://0.0.0.0:${instance.port} (redline loopback :${instance.redlinePort})`);

  const shutdown = async () => {
    await instance.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
