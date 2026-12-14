import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { clearSessionMemory, runAssistant } from "./engine.js";
import { analyzeCode, analyzeChange } from "./algorithms/cer.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const allowedOrigins = new Set((process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173,capacitor://localhost,http://localhost,https://localhost").split(",").map(value => value.trim()));

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin) || /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  },
}));
app.use(express.json({ limit: "256kb" }));

const buckets = new Map();
app.use("/api", (req, res, next) => {
  const key = req.ip || "unknown";
  const now = Date.now();
  const bucket = buckets.get(key) || { count: 0, reset: now + 60000 };
  if (now > bucket.reset) { bucket.count = 0; bucket.reset = now + 60000; }
  bucket.count += 1;
  buckets.set(key, bucket);
  res.setHeader("RateLimit-Limit", "60");
  res.setHeader("RateLimit-Remaining", String(Math.max(0, 60 - bucket.count)));
  if (bucket.count > 60) return res.status(429).json({ error: "Rate limit exceeded. Try again in one minute." });
  next();
});

app.get("/api/health", (_req, res) => res.json({ ok: true, name: "Coding AI", providers: { ollama: true, githubModels: Boolean(process.env.GITHUB_TOKEN) } }));

app.post("/api/analyze", (req, res) => {
  const body = req.body || {};
  try {
    if (typeof body.source === "string") return res.json(analyzeCode(body.source));
    if (typeof body.before === "string" && typeof body.after === "string") {
      return res.json(analyzeChange(body.before, body.after));
    }
    return res.status(400).json({ error: "Provide source, or both before and after strings." });
  } catch (error) {
    if (error instanceof TypeError || error instanceof RangeError) {
      return res.status(400).json({ error: error.message });
    }
    console.error("analysis request failed:", error.message);
    return res.status(500).json({ error: "Code analysis failed." });
  }
});

app.post("/api/chat", async (req, res) => {
  const { messages, code = "", language = "javascript", sessionId = "default" } = req.body || {};
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 30) {
    return res.status(400).json({ error: "messages must contain between 1 and 30 items" });
  }
  if (typeof code !== "string" || code.length > 20000 || typeof language !== "string" || language.length > 40) {
    return res.status(400).json({ error: "Invalid code context or language" });
  }
  if (typeof sessionId !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(sessionId)) {
    return res.status(400).json({ error: "Invalid sessionId" });
  }
  const validMessages = messages.every(item =>
    item && ["user", "assistant"].includes(item.role) &&
    typeof item.content === "string" && item.content.length > 0 && item.content.length <= 12000
  );
  if (!validMessages || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Invalid messages. The last message must be a user message." });
  }
  try {
    const result = await runAssistant({ messages, code, language, sessionId });
    res.json(result);
  } catch (error) {
    console.error("chat request failed:", error.message);
    res.status(502).json({ error: "AI provider request failed. Check the configured local model or provider." });
  }
});

app.delete("/api/chat/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(sessionId)) {
    return res.status(400).json({ error: "Invalid sessionId" });
  }
  try {
    await clearSessionMemory(sessionId);
    res.status(204).end();
  } catch (error) {
    console.error("chat clear failed:", error.message);
    res.status(500).json({ error: "Could not clear conversation history" });
  }
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.resolve(here, "../client/dist")));
  app.get("*", (_req, res) => res.sendFile(path.resolve(here, "../client/dist/index.html")));
}

export function createApp() { return app; }

if (process.env.NODE_ENV !== "test" && process.env.ELECTRON_RUN !== "true") {
  const port = Number(process.env.PORT || 3001);
  const host = process.env.HOST || "127.0.0.1";
  app.listen(port, host, () => console.log("Coding AI server listening on http://" + host + ":" + port));
}
