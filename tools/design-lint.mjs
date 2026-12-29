#!/usr/bin/env node
// Zero-dependency static design lint for HTML and embedded CSS, separate from not-just-x.
//   node tools/design-lint.mjs <file.html> [--strict] [--json]
// Errors fail by default (contrast and touch targets). Warnings (gradients, default fonts, card grids, decoration) fail only with --strict.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { formatDesignFindings, lintDesign } from "./lib/design.mjs";

const USAGE = "Usage: node tools/design-lint.mjs <file.html> [--strict] [--json]";

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (const arg of argv) {
    if (arg === "--json" || arg === "--strict" || arg === "--help") flags[arg.slice(2)] = true;
    else if (arg.startsWith("--")) throw new Error(`Unknown option: ${arg}`);
    else positional.push(arg);
  }
  return { positional, flags };
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const file = resolve(positional[0]);
  if (!existsSync(file)) throw new Error(`HTML file not found: ${file}`);
  const result = lintDesign(readFileSync(file, "utf8"), { file });
  const strictFailure = Boolean(flags.strict) && result.warningCount > 0;
  const passed = result.ok && !strictFailure;
  if (flags.json) console.log(JSON.stringify({ ok: passed, strict: Boolean(flags.strict), ...result }, null, 2));
  else {
    console.log(formatDesignFindings(result));
    if (strictFailure) console.log(`strict: ${result.warningCount} warning${result.warningCount === 1 ? "" : "s"}`);
    console.log(passed ? "Result: PASS" : `Result: FAIL${result.ok ? " (strict)" : ""}`);
  }
  if (!passed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`design-lint: ${error.message}`); process.exitCode = 1; }
}
