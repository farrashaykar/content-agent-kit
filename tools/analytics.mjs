#!/usr/bin/env node
// Local aggregate analytics import and similar-post review. Zero dependencies, no network, no scraping.
//   node tools/analytics.mjs import <export.csv|export.json> [--out normalized.json] [--json]
//   node tools/analytics.mjs review <normalized.json> [--format markdown|text] [--out review.md] [--min-sample 30] [--min-group-posts 5] [--json]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { formatAnalyticsReview, importAnalytics, reviewAnalytics } from "./lib/analytics.mjs";

const USAGE = `Usage:
  node tools/analytics.mjs import <export.csv|export.json> [--out <normalized.json>] [--json]
  node tools/analytics.mjs review <normalized.json> [--format markdown|text] [--out <file>] [--min-sample 30] [--min-group-posts 5] [--json]

Inputs are local aggregate exports. Personal-data columns are rejected. The tool never logs in, scrapes, or calls a platform API.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "help"]);
  const values = new Set(["out", "format", "min-sample", "min-group-posts"]);
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (!arg.startsWith("--")) { positional.push(arg); continue; }
    const name = arg.slice(2);
    if (booleans.has(name)) { flags[name] = true; continue; }
    if (!values.has(name)) throw new Error(`Unknown option: --${name}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for --${name}`);
    flags[name] = value;
    index++;
  }
  return { positional, flags };
}

function positiveFlag(value, name, fallback) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`--${name} must be a positive number.`);
  return number;
}

function cmdImport({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const absolute = resolve(positional[0]);
  if (!existsSync(absolute)) throw new Error(`Analytics file not found: ${absolute}`);
  const text = readFileSync(absolute, "utf8");
  const dataset = importAnalytics({ text, file: absolute });
  let out = null;
  if (flags.out) {
    out = resolve(flags.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${JSON.stringify(dataset, null, 2)}\n`);
  }
  if (flags.json) console.log(JSON.stringify({ ok: true, ...dataset, out }, null, 2));
  else {
    console.log(absolute);
    console.log(`imported ${dataset.posts.length} aggregate row${dataset.posts.length === 1 ? "" : "s"}; columns: ${dataset.columns.join(", ")}`);
    if (dataset.warnings.length) {
      for (const warning of dataset.warnings) console.log(`  warn ${warning.rule}: ${warning.message}`);
    } else console.log("clear-data checks: ok (only aggregate columns)");
    if (out) console.log(`wrote ${out}`);
    console.log("Result: PASS");
  }
}

function cmdReview({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const absolute = resolve(positional[0]);
  if (!existsSync(absolute)) throw new Error(`Normalized analytics file not found: ${absolute}`);
  let dataset;
  try { dataset = JSON.parse(readFileSync(absolute, "utf8")); }
  catch (error) { throw new Error(`Normalized analytics file is not valid JSON: ${error.message}`); }
  const format = String(flags.format ?? "markdown").toLowerCase();
  if (!["markdown", "text"].includes(format)) throw new Error("--format must be markdown or text.");
  const review = reviewAnalytics(dataset, {
    minSample: positiveFlag(flags["min-sample"], "min-sample", 30),
    minGroupPosts: Math.round(positiveFlag(flags["min-group-posts"], "min-group-posts", 5)),
  });
  const text = formatAnalyticsReview(review, format);
  let out = null;
  if (flags.out) {
    out = resolve(flags.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, text);
  }
  if (flags.json) console.log(JSON.stringify({ ok: true, file: absolute, out, format, review }, null, 2));
  else if (out) console.log(`${absolute} -> ${out} (${review.groups.length} similar-post group${review.groups.length === 1 ? "" : "s"})`);
  else process.stdout.write(text);
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "import") cmdImport(sub);
  else if (command === "review") cmdReview(sub);
  else throw new Error(`Unknown command "${command}". Run: node tools/analytics.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`analytics: ${error.message}`); process.exitCode = 1; }
}
