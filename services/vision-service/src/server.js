"use strict";

const http = require("http");

function fallbackLabels(userItemName) {
  const hint = typeof userItemName === "string" && userItemName.trim() ? userItemName.trim() : "Household Item";
  const lower = hint.toLowerCase();
  const parents = [];
  if (/plastic|bottle|pet|hdpe|container/.test(lower)) parents.push("Plastic");
  if (/glass|jar/.test(lower)) parents.push("Glass");
  if (/can|metal|aluminum|steel|tin/.test(lower)) parents.push("Metal");
  if (/paper|cardboard|tissue|napkin/.test(lower)) parents.push("Paper");
  if (/battery|phone|cable|laptop|electronic/.test(lower)) parents.push("Electronics");
  return [{ name: hint, confidence: 88.0, parents }];
}

async function detectWithGemini({ imageBase64, mimeType, apiKey, model, fetchImpl }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    contents: [
      {
        parts: [
          {
            text: 'Identify up to 8 waste/household object and material labels from this image. Return ONLY JSON: {"labels":[{"name":"string","confidence":90,"parents":["Material"]}]}.',
          },
          { inlineData: { mimeType, data: imageBase64 } },
        ],
      },
    ],
    generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
  };
  const resp = await fetchImpl(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  if (!resp.ok) {
    throw new Error(`Vision API returned HTTP ${resp.status}`);
  }
  const payload = await resp.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  const parsed = JSON.parse(text);
  return Array.isArray(parsed.labels) ? parsed.labels : [];
}

function createServer({
  apiKey = process.env.GEMINI_API_KEY || "",
  model = process.env.VISION_MODEL_ID || "gemini-2.5-flash",
  fetchImpl = fetch,
} = {}) {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || "/").split("?")[0];
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    if (req.method === "GET" && urlPath === "/healthz") {
      res.writeHead(200);
      return res.end(JSON.stringify({ status: "ok", service: "vision-service" }));
    }

    if (req.method !== "POST" || urlPath !== "/detect") {
      res.writeHead(404);
      return res.end(JSON.stringify({ error: "Not found" }));
    }

    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const { imageBase64, mimeType, userItemName } = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");

      if (!imageBase64 || !mimeType) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: "imageBase64 and mimeType are required." }));
      }

      const labels = apiKey
        ? await detectWithGemini({ imageBase64, mimeType, apiKey, model, fetchImpl })
        : fallbackLabels(userItemName);

      res.writeHead(200);
      return res.end(JSON.stringify({ labels }));
    } catch (err) {
      console.error("vision_detect_failed", { message: err.message });
      res.writeHead(500);
      return res.end(JSON.stringify({ error: "Vision detection failed." }));
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8081);
  createServer().listen(port, () => {
    console.log(`vision-service listening on :${port}`);
  });
}

module.exports = { createServer, fallbackLabels };
