"use strict";

const http = require("http");
const { getRecyclingAdvice } = require("./advisor");

function createServer({
  apiKey = process.env.GEMINI_API_KEY || "",
  model = process.env.GEMINI_MODEL_ID || "gemini-2.5-flash",
  fetchImpl = fetch,
} = {}) {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || "/").split("?")[0];
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    if (req.method === "GET" && urlPath === "/healthz") {
      res.writeHead(200);
      return res.end(JSON.stringify({ status: "ok", service: "advisor-service" }));
    }

    if (req.method !== "POST" || urlPath !== "/advise") {
      res.writeHead(404);
      return res.end(JSON.stringify({ error: "Not found" }));
    }

    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const { labels, city, userItemName } = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");

      if (!city || !Array.isArray(labels)) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: "city and labels array are required." }));
      }

      const result = await getRecyclingAdvice({ labels, city, userItemName, apiKey, model, fetchImpl });
      res.writeHead(200);
      return res.end(JSON.stringify(result));
    } catch (err) {
      console.error("advisor_failed", { message: err.message });
      res.writeHead(500);
      return res.end(JSON.stringify({ error: "Advice generation failed." }));
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8082);
  createServer().listen(port, () => {
    console.log(`advisor-service listening on :${port}`);
  });
}

module.exports = { createServer };
