import test, { after } from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
delete process.env.CORS_ORIGINS;

const { createApp } = await import("./index.js");
const server = createApp().listen(0, "127.0.0.1");
await new Promise((resolve, reject) => {
  server.once("listening", resolve);
  server.once("error", reject);
});

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test("allows the HTTPS Capacitor origin by default", async () => {
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/api/chat", {
    method: "OPTIONS",
    headers: {
      Origin: "https://localhost",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });

  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://localhost");
});
