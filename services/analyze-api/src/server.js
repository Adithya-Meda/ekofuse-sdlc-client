"use strict";

const crypto = require("crypto");
const http = require("http");
const { validateAnalyzePayload, ValidationError } = require("./validator");

const MAX_REQUEST_BYTES = 8 * 1024 * 1024;

function securityHeaders() {
  return {
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Headers": "Content-Type,X-Api-Key,x-api-key",
    "Access-Control-Allow-Methods": "OPTIONS,POST,GET",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, securityHeaders());
  res.end(JSON.stringify(payload));
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_REQUEST_BYTES) {
        reject(new ValidationError("Request payload exceeds limit.", 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function postJson(url, body, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data.error || `Upstream error (${response.status})`);
    err.statusCode = response.status;
    throw err;
  }
  return data;
}

function createServer({
  visionUrl = process.env.VISION_SERVICE_URL || "http://vision-service:8081",
  advisorUrl = process.env.ADVISOR_SERVICE_URL || "http://advisor-service:8082",
  fetchImpl = fetch,
} = {}) {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || "/").split("?")[0];

    if (req.method === "GET" && urlPath === "/healthz") {
      return sendJson(res, 200, { status: "ok", service: "analyze-api" });
    }

    if (req.method === "OPTIONS" && (urlPath === "/api/analyze" || urlPath === "/analyze")) {
      res.writeHead(204, securityHeaders());
      return res.end();
    }

    if (req.method !== "POST" || (urlPath !== "/api/analyze" && urlPath !== "/analyze")) {
      return sendJson(res, 404, { error: "Not found. Use POST /api/analyze or GET /healthz." });
    }

    const requestId = crypto.randomUUID();
    let stage = "request validation";
    try {
      const rawBody = await readRawBody(req);
      const payload = validateAnalyzePayload(rawBody);

      stage = "object detection";
      const visionResp = await postJson(
        `${visionUrl.replace(/\/$/, "")}/detect`,
        {
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          userItemName: payload.userItemName,
        },
        fetchImpl
      );
      const labels = visionResp.labels || [];
      if (labels.length === 0) {
        return sendJson(res, 422, {
          error: "No recognisable objects were found. Try a clearer, well-lit photo of a single item.",
          requestId,
        });
      }

      stage = "recycling advice";
      const advice = await postJson(
        `${advisorUrl.replace(/\/$/, "")}/advise`,
        {
          labels,
          city: payload.city,
          userItemName: payload.userItemName,
        },
        fetchImpl
      );

      return sendJson(res, 200, {
        requestId,
        itemName: advice.itemName,
        isRecyclable: advice.isRecyclable,
        recyclability: advice.recyclability,
        advice: advice.advice,
        labels,
        location: { city: payload.city },
      });
    } catch (err) {
      if (err instanceof ValidationError) {
        return sendJson(res, err.statusCode, { error: err.message, requestId });
      }
      console.error("analyze_failed", { requestId, stage, message: err.message });
      return sendJson(res, 502, {
        error: `Analysis failed during ${stage}. Reference: ${requestId}`,
        requestId,
      });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8080);
  createServer().listen(port, () => {
    console.log(`analyze-api listening on :${port}`);
  });
}

module.exports = { createServer };
