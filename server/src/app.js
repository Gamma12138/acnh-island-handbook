import { Hono } from "hono";
import { isDomain } from "./domains.js";
import { RevisionConflict } from "./store/errors.js";

const MAX_BODY_BYTES = 256 * 1024;

function fail(c, status, code, message) {
  return c.json({ error: { code, message } }, status);
}

export function createApp({ store }) {
  const app = new Hono();

  app.use("/api/*", async (c, next) => {
    await next();
    c.header("Cache-Control", "no-store");
  });

  app.get("/api/health", (c) => c.json({ ok: true }));

  app.get("/api/state", (c) => c.json({ domains: store.getAll() }));

  app.get("/api/state/:domain", (c) => {
    const domain = c.req.param("domain");
    if (!isDomain(domain)) {
      return fail(c, 404, "unknown_domain", `Unknown domain: ${domain}`);
    }
    return c.json(store.get(domain));
  });

  app.put("/api/state/:domain", async (c) => {
    const domain = c.req.param("domain");
    if (!isDomain(domain)) {
      return fail(c, 404, "unknown_domain", `Unknown domain: ${domain}`);
    }

    const declaredLength = Number(c.req.header("content-length") ?? 0);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return fail(c, 413, "payload_too_large", "Payload exceeds 256 KiB.");
    }

    const text = await c.req.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
      return fail(c, 413, "payload_too_large", "Payload exceeds 256 KiB.");
    }

    let body;
    try {
      body = JSON.parse(text);
    } catch {
      return fail(c, 400, "invalid_json", "Request body must be valid JSON.");
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return fail(c, 400, "invalid_request", "Request body must be an object.");
    }

    const { baseRevision, data } = body;
    if (!Number.isInteger(baseRevision) || baseRevision < 0) {
      return fail(
        c,
        400,
        "invalid_revision",
        "baseRevision must be a non-negative integer.",
      );
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return fail(c, 400, "invalid_data", "data must be an object.");
    }

    try {
      const next = store.put(domain, baseRevision, data);
      return c.json({
        domain: next.domain,
        revision: next.revision,
        updatedAt: next.updatedAt,
      });
    } catch (error) {
      if (error instanceof RevisionConflict) {
        return c.json(
          {
            error: {
              code: "revision_conflict",
              message: "baseRevision does not match the current revision.",
            },
            state: error.state,
          },
          409,
        );
      }
      throw error;
    }
  });

  app.notFound((c) => fail(c, 404, "not_found", "Route not found."));

  app.onError((error, c) => {
    console.error("[api] unhandled error", error);
    return fail(c, 500, "internal_error", "Unexpected server error.");
  });

  return app;
}
