"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createServer, fallbackLabels } = require("../src/server");

test("fallbackLabels classifies plastic bottle hint", () => {
  const labels = fallbackLabels("Plastic water bottle");
  assert.equal(labels[0].name, "Plastic water bottle");
  assert.ok(labels[0].parents.includes("Plastic"));
});

test("POST /detect returns labels offline without external API key", async () => {
  const server = createServer({ apiKey: "" });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const resp = await fetch(`http://127.0.0.1:${port}/detect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: "iVBORw0KGgo=",
        mimeType: "image/png",
        userItemName: "Aluminum soda can",
      }),
    });
    assert.equal(resp.status, 200);
    const data = await resp.json();
    assert.equal(data.labels[0].name, "Aluminum soda can");
    assert.ok(data.labels[0].parents.includes("Metal"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
