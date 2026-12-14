import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "coding-ai-memory-"));
process.env.MEMORY_FILE = path.join(tempDir, "memory.json");
process.env.OLLAMA_ENABLED = "false";
delete process.env.GITHUB_TOKEN;

const { analyzeCode, runAssistant, clearSessionMemory } = await import("./engine.js");

after(async () => fs.rm(tempDir, { recursive: true, force: true }));

test("detects risky dynamic evaluation", () => {
  const result = analyzeCode("const value = eval(input)", "javascript");
  assert.equal(result.findings.some(item => item.severity === "high"), true);
});

test("returns basic code metrics", () => {
  const result = analyzeCode("const a = 1;\\nconst b = 2;", "javascript");
  assert.equal(result.lines, 2);
  assert.equal(result.language, "javascript");
});

test("preserves concurrent messages and clears a session", async () => {
  await Promise.all([
    runAssistant({ sessionId: "parallel", messages: [{ role: "user", content: "first" }] }),
    runAssistant({ sessionId: "parallel", messages: [{ role: "user", content: "second" }] }),
  ]);
  let memory = JSON.parse(await fs.readFile(process.env.MEMORY_FILE, "utf8"));
  assert.equal(memory.parallel.length, 4);
  assert.deepEqual(new Set(memory.parallel.filter(item => item.role === "user").map(item => item.content)), new Set(["first", "second"]));

  await clearSessionMemory("parallel");
  memory = JSON.parse(await fs.readFile(process.env.MEMORY_FILE, "utf8"));
  assert.equal(Object.hasOwn(memory, "parallel"), false);
});
