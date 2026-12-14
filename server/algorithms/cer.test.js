import test from "node:test";
import assert from "node:assert/strict";
import { analyzeCode, analyzeChange } from "./cer.js";

test("returns stable empty-source analysis", () => {
  const result = analyzeCode("");
  assert.equal(result.algorithm, "CER-1");
  assert.equal(result.lineCount, 1);
  assert.equal(result.averageRisk, 0);
  assert.deepEqual(result.hotspots, []);
});

test("ranks effectful and mutating lines above plain declarations", () => {
  const result = analyzeCode([
    "const total = 1;",
    "if (enabled) {",
    "  await fetch(url);",
    "  state.items.push(value);",
    "}",
  ].join("\n"));
  assert.ok(result.hotspots.length > 0);
  assert.ok(result.hotspots[0].risk > 0);
  assert.ok(result.hotspots.some(item => item.signals.sideEffects > 0));
  assert.ok(result.hotspots.some(item => item.signals.mutation > 0));
});

test("detects changed line range and reports change risk", () => {
  const before = "const value = 1;\nreturn value;";
  const after = "const value = 1;\nawait fetch(url);\nreturn value;";
  const result = analyzeChange(before, after);
  assert.deepEqual(result.change, {
    startLine: 2,
    endLine: 2,
    addedLines: 1,
    removedLines: 0,
    changedLineCount: 1,
    averageRisk: result.change.averageRisk,
    hotspots: result.change.hotspots,
  });
  assert.ok(result.change.averageRisk > 0);
});

test("rejects non-string and oversized input", () => {
  assert.throws(() => analyzeCode(null), TypeError);
  assert.throws(() => analyzeCode("x".repeat(20001)), RangeError);
  assert.throws(() => analyzeChange("", "x".repeat(20001)), RangeError);
});

test("does not flag unchanged files as changed", () => {
  const result = analyzeChange("const x = 1;", "const x = 1;");
  assert.equal(result.change.changedLineCount, 0);
  assert.equal(result.change.startLine, null);
  assert.equal(result.change.averageRisk, 0);
});
