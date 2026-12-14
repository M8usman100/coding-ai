import test from "node:test";
import assert from "node:assert/strict";
import { analyzeCode } from "./engine.js";

test("detects risky dynamic evaluation", () => {
  const result = analyzeCode("const value = eval(input)", "javascript");
  assert.equal(result.findings.some(item => item.severity === "high"), true);
});

test("returns basic code metrics", () => {
  const result = analyzeCode("const a = 1;\nconst b = 2;", "javascript");
  assert.equal(result.lines, 2);
  assert.equal(result.language, "javascript");
});
