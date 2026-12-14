# Counterfactual Echo Risk (CER-1)

CER-1 is a deterministic, dependency-free heuristic for ranking potentially fragile source-code lines during review.

## Why "echo"

A line can be locally simple but still sit at a high-coupling point. CER measures two forms of symbol echo:

- **File echo:** the fraction of identifiers on a line that also occur on other lines.
- **Neighborhood echo:** the fraction of identifiers that reappear within two lines in either direction.

It combines those signals with control-flow density, mutation, side-effect calls, async boundaries, and lexical nesting. The output is a ranked hotspot list rather than a pass/fail verdict.

## API

`analyzeCode(source)` returns per-line scores, signal breakdowns, average risk, and up to eight hotspots.

`analyzeChange(before, after)` finds the changed middle region using common unchanged prefixes and suffixes, then reports risk for that region.

Scores range from 0 to 100. They are prioritization hints, not calibrated probabilities.

## Limitations

CER-1 is lexical, not AST-based. It does not resolve imports, scopes, types, control-flow paths, or runtime behavior. Its results can contain false positives and false negatives, especially for minified code, nested templates, and languages with syntax unlike JavaScript. It must not be used as a security gate or as a substitute for tests, static analysis, or human review.

## Reproducibility

The engine uses no random values, network calls, model inference, or third-party dependencies. The same input produces the same output. Tests run with Node's built-in test runner:

```sh
npm test
```
