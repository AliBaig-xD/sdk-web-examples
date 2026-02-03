import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".map": "application/json"
};

const CREATE_SESSION_URL = "https://verification.didit.me/v3/session/";

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/api/session" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      try {
        const parsed = JSON.parse(body);
        const { workflow_id, api_key, ...sessionData } = parsed;

        if (!workflow_id) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "workflow_id is required" }));
        }
        sessionData["workflow_id"] = workflow_id;
        const url = `${CREATE_SESSION_URL}`;

        console.log(`[Proxy] Creating session: ${url}`);
        console.log(`[Proxy] Using API key: ${api_key ? "Yes" : "No"}`);

        const headers = {
          "Content-Type": "application/json"
        };

        if (api_key) {
          headers["x-api-key"] = api_key;
        }
        console.log("sessionData beautiful: ", JSON.stringify(sessionData, null, 2));
        const response = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(sessionData)
        });

        const data = await response.text();
        console.log(`[Proxy] Response status: ${response.status}`);
        console.log("response json beautiful: ", JSON.stringify(JSON.parse(data), null, 2));

        res.writeHead(response.status, { "Content-Type": "application/json" });
        res.end(data);
      } catch (err) {
        console.error("[Proxy] Error:", err.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  let filePath = req.url === "/" ? "/index.html" : req.url;
  filePath = path.join(__dirname, filePath);

  filePath = path.normalize(filePath);

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === "ENOENT") {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("404 Not Found");
      } else {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end("500 Internal Server Error");
      }
    } else {
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    }
  });
});

server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🔐 Didit SDK Web Demo                                       ║
║                                                               ║
║   Server running at: http://localhost:${PORT}                   ║
║                                                               ║
║   This demo uses @didit-protocol/sdk-web from npm      ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});
