import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const PORT = Number.parseInt(process.env.PORT || "8080", 10);
const SITE_DIR = path.resolve(process.env.SITE_DIR || "/srv/site");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
};

function cacheControl(relPath, ext) {
  if (ext === ".html") {
    return "public, max-age=60, must-revalidate";
  }
  if ((relPath.startsWith("assets/") || relPath.startsWith("dead-signal/assets/")) && /\.(js|css)$/.test(ext)) {
    return "public, max-age=31536000, immutable";
  }
  return "public, max-age=86400";
}

function sendText(res, status, body, extraHeaders = {}) {
  const buf = Buffer.from(body, "utf-8");
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": String(buf.length),
    ...extraHeaders,
  });
  res.end(buf);
}

const server = http.createServer(async (req, res) => {
  const method = (req.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return sendText(res, 405, "Method Not Allowed\n", { Allow: "GET, HEAD" });
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
  } catch {
    return sendText(res, 400, "Bad Request\n");
  }

  if (pathname.includes("\0")) {
    return sendText(res, 400, "Bad Request\n");
  }

  if (pathname === "/up") {
    const body = "ok\n";
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Length": String(Buffer.byteLength(body)),
    });
    return res.end(method === "HEAD" ? undefined : body);
  }

  if (pathname === "/dead-signal") {
    res.writeHead(301, {
      ...SECURITY_HEADERS,
      Location: "/dead-signal/",
      "Content-Length": "0",
    });
    return res.end();
  }

  const trimmed = pathname.replace(/^\/+/, "");
  const segments = trimmed.split("/").filter(Boolean);
  if (segments.some((s) => s.startsWith(".") || s === "..")) {
    return sendText(res, 404, "Not Found\n");
  }
  if (trimmed === "firebase.json" || segments[0] === "deploy") {
    return sendText(res, 404, "Not Found\n");
  }

  const relPath = pathname.endsWith("/") ? `${trimmed}index.html` : trimmed;
  const fullPath = path.resolve(SITE_DIR, relPath);
  if (fullPath !== SITE_DIR && !fullPath.startsWith(SITE_DIR + path.sep)) {
    return sendText(res, 404, "Not Found\n");
  }

  let info;
  try {
    info = await stat(fullPath);
  } catch {
    return sendText(res, 404, "Not Found\n");
  }
  if (!info.isFile()) {
    return sendText(res, 404, "Not Found\n");
  }

  const ext = path.extname(fullPath).toLowerCase();
  const data = method === "HEAD" ? null : await readFile(fullPath);
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": cacheControl(relPath, ext),
    "Content-Length": String(info.size),
  });
  return res.end(data || undefined);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`laierd-site listening on :${PORT} serving ${SITE_DIR}`);
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
