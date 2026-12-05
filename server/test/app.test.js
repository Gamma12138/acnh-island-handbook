import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../src/app.js";
import { DOMAINS } from "../src/domains.js";
import { createMemoryStore } from "../src/store/memory.js";

function makeApp() {
  return createApp({ store: createMemoryStore() });
}

async function put(app, domain, baseRevision, data) {
  return app.request(`/api/state/${domain}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ baseRevision, data }),
  });
}

test("health responds and disables caching", async () => {
  const response = await makeApp().request("/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("empty state exposes all four domains with revision zero", async () => {
  const response = await makeApp().request("/api/state");
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(Object.keys(body.domains), DOMAINS);
  for (const domain of DOMAINS) {
    assert.deepEqual(body.domains[domain], {
      domain,
      revision: 0,
      updatedAt: null,
      data: null,
    });
  }
});

test("put increments the revision and get returns the payload", async () => {
  const app = makeApp();
  const response = await put(app, "museum", 0, {
    version: 3,
    hemisphere: "north",
    donated: { critters: ["fish-1"], artworks: [], fossils: [] },
  });
  assert.equal(response.status, 200);
  const saved = await response.json();
  assert.equal(saved.domain, "museum");
  assert.equal(saved.revision, 1);
  assert.equal(typeof saved.updatedAt, "string");

  const stored = await app.request("/api/state/museum");
  assert.equal(stored.status, 200);
  const entry = await stored.json();
  assert.equal(entry.revision, 1);
  assert.deepEqual(entry.data.donated.critters, ["fish-1"]);
});

test("a stale baseRevision returns 409 with the current state", async () => {
  const app = makeApp();
  await put(app, "songs", 0, { version: 1, owned: ["song-1"] });
  const response = await put(app, "songs", 0, {
    version: 1,
    owned: ["song-2"],
  });
  assert.equal(response.status, 409);
  const body = await response.json();
  assert.equal(body.error.code, "revision_conflict");
  assert.equal(body.state.revision, 1);
  assert.deepEqual(body.state.data.owned, ["song-1"]);
});

test("unknown domains return 404", async () => {
  const app = makeApp();
  const read = await app.request("/api/state/unknown");
  assert.equal(read.status, 404);
  assert.equal((await read.json()).error.code, "unknown_domain");

  const write = await put(app, "unknown", 0, {});
  assert.equal(write.status, 404);
});

test("invalid revision or payload returns 400", async () => {
  const app = makeApp();
  const badRevision = await app.request("/api/state/islanders", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ baseRevision: "0", data: {} }),
  });
  assert.equal(badRevision.status, 400);
  assert.equal((await badRevision.json()).error.code, "invalid_revision");

  const badData = await app.request("/api/state/islanders", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ baseRevision: 0, data: [] }),
  });
  assert.equal(badData.status, 400);
  assert.equal((await badData.json()).error.code, "invalid_data");
});

test("invalid JSON returns 400", async () => {
  const response = await makeApp().request("/api/state/birthday", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: "{not-json",
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, "invalid_json");
});

test("payloads larger than 256 KiB return 413", async () => {
  const response = await put(makeApp(), "museum", 0, {
    blob: "x".repeat(300 * 1024),
  });
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error.code, "payload_too_large");
});
