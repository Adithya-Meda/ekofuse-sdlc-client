"use strict";

const SYSTEM_PROMPT = `You are ekoFuse, a global recycling and waste-disposal advisor with expertise in local municipal solid waste rules and household item classification.
Respond with ONLY a single JSON object using exact keys: itemName, isRecyclable, recyclability ("recyclable" | "conditionally_recyclable" | "not_recyclable"), advice.`;

function buildUserPrompt({ labels, city, userItemName }) {
  const labelLines = (labels || [])
    .map(
      (label) =>
        `- ${label.name} (${label.confidence}%)${
          label.parents?.length ? ` parents: ${label.parents.join(", ")}` : ""
        }`
    )
    .join("\n");
  const userHintLine = userItemName
    ? `\n[USER PROVIDED ITEM NAME - PRIMARY SOURCE]: "${userItemName}"\nUse this as the definitive item identification.`
    : "";
  return `City: ${city}${userHintLine}\n\nDetected labels:\n${labelLines || "- (none)"}`;
}

function extractJsonObject(text) {
  if (!text || typeof text !== "string") {
    return null;
  }
  const stripped = text.replace(/```json/gi, "```").replace(/```/g, "").trim();
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  try {
    return JSON.parse(stripped.slice(start, end + 1));
  } catch {
    return null;
  }
}

function extractBinFromAdvice(advice) {
  if (!advice) return "unknown";
  const lower = advice.toLowerCase();
  if (/blue bin|recycling bin|dry waste/.test(lower)) return "blue bin / recycling";
  if (/green bin|compost|organic/.test(lower)) return "green bin / compost";
  if (/black bin|general waste|landfill/.test(lower)) return "black bin / general waste";
  if (/e-waste|hazardous|special.*collection/.test(lower)) return "e-waste / hazardous collection";
  return "check local rules";
}

function normalizeAdvice(parsed, labels, city, userItemName = null) {
  const top = userItemName || labels?.[0]?.name || "unknown item";
  const labelText = [
    userItemName || "",
    ...(labels || []).flatMap((l) => [l.name, ...(l.parents || [])]),
  ].join(" ");

  if (/\b(battery|phone|laptop|charger|paint|chemical|syringe|bulb)\b/i.test(labelText) && !parsed) {
    return {
      itemName: top,
      isRecyclable: false,
      recyclability: "not_recyclable",
      advice: `Do not place ${top} in regular curbside or recycling bins in ${city}. Take it to a certified hazardous waste or e-waste collection drop-off point.`,
    };
  }

  if (!parsed || typeof parsed !== "object") {
    const looksRecyclable = /\b(plastic|bottle|glass|jar|can|aluminum|metal|cardboard|paper)\b/i.test(labelText);
    return {
      itemName: top,
      isRecyclable: looksRecyclable,
      recyclability: looksRecyclable ? "recyclable" : "conditionally_recyclable",
      advice: looksRecyclable
        ? `Empty and rinse ${top}, keep it clean and dry, and place it in the recycling or dry-waste bin in ${city}.`
        : `Check municipal sorting guidance in ${city} for ${top}; if clean and dry, verify local collection rules before placing it in recycling.`,
    };
  }

  const raw = String(parsed.recyclability || "").toLowerCase();
  const allowed = new Set(["recyclable", "conditionally_recyclable", "not_recyclable"]);
  let finalRecyclability = allowed.has(raw)
    ? raw
    : parsed.isRecyclable
      ? "recyclable"
      : "conditionally_recyclable";

  const advice =
    typeof parsed.advice === "string" && parsed.advice.trim()
      ? parsed.advice.trim().slice(0, 2000)
      : `Check local recycling rules in ${city} for ${top}.`;

  const adviceLower = advice.toLowerCase();
  const saysNot = /not recyclable|don't put|do not put|general waste|landfill|hazardous.*collection/i.test(adviceLower);
  const saysYes = /recycl|blue bin|green bin|dry waste|compost/i.test(adviceLower);
  if (saysNot && finalRecyclability === "recyclable") {
    finalRecyclability = "not_recyclable";
  } else if (saysYes && finalRecyclability === "not_recyclable" && !adviceLower.includes("hazardous")) {
    finalRecyclability = "recyclable";
  }

  return {
    itemName:
      typeof parsed.itemName === "string" && parsed.itemName.trim()
        ? parsed.itemName.trim().slice(0, 80)
        : top,
    isRecyclable: finalRecyclability !== "not_recyclable",
    recyclability: finalRecyclability,
    advice,
  };
}

async function callGemini({ prompt, apiKey, model, temperature, fetchImpl }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetchImpl(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: 700, temperature },
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!resp.ok) {
    throw new Error(`Gemini advisor returned HTTP ${resp.status}`);
  }
  const data = await resp.json();
  return extractJsonObject(data?.candidates?.[0]?.content?.parts?.[0]?.text || "");
}

async function getRecyclingAdvice({
  labels,
  city,
  userItemName = null,
  apiKey = process.env.GEMINI_API_KEY || "",
  model = process.env.GEMINI_MODEL_ID || "gemini-2.5-flash",
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    return normalizeAdvice(null, labels, city, userItemName);
  }
  const userPrompt = buildUserPrompt({ labels, city, userItemName });
  const baseClassification = await callGemini({
    prompt: userPrompt,
    apiKey,
    model,
    temperature: 0.1,
    fetchImpl,
  });
  const suffix = baseClassification
    ? `\nPREVIOUS CLASSIFICATION: ${baseClassification.recyclability} (${extractBinFromAdvice(baseClassification.advice)})`
    : "";
  const varied = await callGemini({
    prompt: `${userPrompt}${suffix}\nRephrase naturally while preserving classification.`,
    apiKey,
    model,
    temperature: 0.7,
    fetchImpl,
  });
  const finalResult = normalizeAdvice(varied || baseClassification, labels, city, userItemName);
  if (baseClassification?.recyclability) {
    finalResult.recyclability = baseClassification.recyclability;
    finalResult.isRecyclable = baseClassification.isRecyclable !== false;
  }
  return finalResult;
}

module.exports = {
  buildUserPrompt,
  extractBinFromAdvice,
  extractJsonObject,
  getRecyclingAdvice,
  normalizeAdvice,
};
