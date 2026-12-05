import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { createMemoryStore } from "./store/memory.js";

const port = Number(process.env.PORT) || 3000;
const hostname = process.env.HOST || "127.0.0.1";
const app = createApp({ store: createMemoryStore() });

serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`[api] listening on http://${hostname}:${info.port}`);
});
