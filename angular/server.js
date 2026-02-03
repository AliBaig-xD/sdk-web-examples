import http from "http";

const PORT = process.env.API_PORT || 3000;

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

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🔐 Didit SDK Angular Demo - API Proxy                         ║
║                                                               ║
║   Proxy running at: http://localhost:${PORT}                    ║
║                                                               ║
║   This proxy handles API key authentication securely.         ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});
