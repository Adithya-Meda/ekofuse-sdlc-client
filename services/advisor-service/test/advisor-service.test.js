"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { normalizeAdvice } = require("../src/advisor");
const { createServer } = require("../src/server");

test("normalizeAdvice enforces consistency when advice says not recyclable", () => {
  const result = normalizeAdvice(
    {
      itemName: "Soiled pizza box",
      isRecyclable: true,
      recyclability: "recyclable",
      advice: "Do not put greasy cardboard in recycling; dispose in general waste.",
    },
    [{ name: "Cardboard", confidence: 90, parents: [] }],
    "Bengaluru"
  );
  assert.equal(result.recyclability, "not_recyclable");
  assert.equal(result.isRecyclable, false);
});

test("POST /advise returns deterministic fallback when offline", async () => {
  const server = createServer({ apiKey: "" });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const resp = await fetch(`http://127.0.0.1:${port}/advise`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        city: "Seattle",
        labels: [{ name: "Plastic bottle", confidence: 92, parents: ["Plastic"] }],
      }),
    });
    assert.equal(resp.status, 200);
    const data = await resp.json();
    assert.equal(data.recyclability, "recyclable");
    assert.equal(data.isRecyclable, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
