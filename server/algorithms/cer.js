const CONTROL = /\b(if|else|switch|case|for|while|do|catch|try)\b/g;
const MUTATION = /(?:\+\+|--|(?<![=!<>])=(?!=|>))|\b(delete|push|pop|splice|set|write|update)\s*\(/g;
const EFFECT = /\b(fetch|axios|XMLHttpRequest|send|emit|exec|spawn|writeFile|readFile|localStorage|sessionStorage|process\.env|query|insert|remove)\b/g;
const ASYNC = /\b(await|async|Promise|then)\b/g;
const EXCEPTION = /\b(throw|try|catch|finally)\b/g;
const IDENTIFIER = /\b[a-zA-Z_$][\w$]*\b/g;
const KEYWORDS = new Set(("if else switch case for while do catch try finally throw return const let var function class new this super async await yield import export from default extends implements interface type enum public private protected static get set true false null undefined void typeof instanceof in of delete await Promise").split(" "));

function countMatches(text, pattern) {
  return [...text.matchAll(pattern)].length;
}

function identifiers(text) {
  return new Set([...text.matchAll(IDENTIFIER)].map(match => match[0]).filter(word => !KEYWORDS.has(word)));
}

function clamp(value, max) {
  return Math.min(value, max) / max;
}

function scoreLine(line, depth, sharedRatio, neighborRatio) {
  const control = clamp(countMatches(line, CONTROL), 3);
  const mutation = clamp(countMatches(line, MUTATION), 3);
  const effects = clamp(countMatches(line, EFFECT), 2);
  const async = clamp(countMatches(line, ASYNC), 2);
  const exceptions = clamp(countMatches(line, EXCEPTION), 2);
  const nesting = clamp(depth, 5);
  const echo = sharedRatio;
  const counterfactual = neighborRatio;
  const raw = control * 12 + mutation * 16 + effects * 18 + async * 10 +
    exceptions * 6 + nesting * 10 + echo * 14 + counterfactual * 14;
  return Math.round(Math.min(100, raw));
}

/**
 * Counterfactual Echo Risk (CER) is a deterministic, dependency-free heuristic.
 * It ranks source lines by local control/effect density and cross-line symbol coupling.
 * It is not a parser, security scanner, or proof of correctness.
 */
export function analyzeCode(source) {
  if (typeof source !== "string") throw new TypeError("source must be a string");
  if (source.length > 20000) throw new RangeError("source exceeds 20000 characters");
  const lines = source.split(/\r?\n/);
  const lineSymbols = lines.map(identifiers);
  const occurrences = new Map();
  for (const symbols of lineSymbols) {
    for (const symbol of symbols) occurrences.set(symbol, (occurrences.get(symbol) || 0) + 1);
  }

  let depth = 0;
  const details = lines.map((line, index) => {
    const currentDepth = depth;
    const symbols = lineSymbols[index];
    const shared = [...symbols].filter(symbol => (occurrences.get(symbol) || 0) > 1).length;
    const sharedRatio = symbols.size ? shared / symbols.size : 0;
    const neighborSymbols = new Set();
    for (let offset = Math.max(0, index - 2); offset <= Math.min(lines.length - 1, index + 2); offset++) {
      if (offset !== index) for (const symbol of lineSymbols[offset]) neighborSymbols.add(symbol);
    }
    const neighborRatio = symbols.size
      ? [...symbols].filter(symbol => neighborSymbols.has(symbol)).length / symbols.size
      : 0;
    const risk = scoreLine(line, currentDepth, sharedRatio, neighborRatio);
    depth = Math.max(0, depth + countMatches(line, /\{/g) - countMatches(line, /\}/g));
    return {
      line: index + 1,
      risk,
      signals: {
        control: countMatches(line, CONTROL),
        mutation: countMatches(line, MUTATION),
        sideEffects: countMatches(line, EFFECT),
        async: countMatches(line, ASYNC),
        nesting: currentDepth,
        symbolEcho: Number(sharedRatio.toFixed(3)),
        neighborCoupling: Number(neighborRatio.toFixed(3)),
      },
    };
  });

  const ranked = [...details].filter(item => item.risk > 0).sort((a, b) => b.risk - a.risk || a.line - b.line);
  const averageRisk = details.length
    ? Math.round(details.reduce((sum, item) => sum + item.risk, 0) / details.length)
    : 0;
  return {
    algorithm: "CER-1",
    lineCount: lines.length,
    averageRisk,
    hotspots: ranked.slice(0, 8),
    lines: details,
  };
}

export function analyzeChange(before, after) {
  if (typeof before !== "string" || typeof after !== "string") {
    throw new TypeError("before and after must be strings");
  }
  if (before.length > 20000 || after.length > 20000) {
    throw new RangeError("source exceeds 20000 characters");
  }
  const oldLines = before.split(/\r?\n/);
  const newLines = after.split(/\r?\n/);
  let prefix = 0;
  while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) prefix++;
  let suffix = 0;
  while (suffix < oldLines.length - prefix && suffix < newLines.length - prefix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]) suffix++;
  const startLine = prefix + 1;
  const endLine = Math.max(prefix, newLines.length - suffix);
  const analysis = analyzeCode(after);
  const changed = analysis.lines.filter(item => item.line >= startLine && item.line <= endLine);
  const changedRisk = changed.length
    ? Math.round(changed.reduce((sum, item) => sum + item.risk, 0) / changed.length)
    : 0;
  return {
    ...analysis,
    change: {
      startLine: changed.length ? startLine : null,
      endLine: changed.length ? endLine : null,
      addedLines: Math.max(0, newLines.length - prefix - suffix),
      removedLines: Math.max(0, oldLines.length - prefix - suffix),
      changedLineCount: changed.length,
      averageRisk: changedRisk,
      hotspots: changed.filter(item => item.risk > 0).sort((a, b) => b.risk - a.risk).slice(0, 5),
    },
  };
}
