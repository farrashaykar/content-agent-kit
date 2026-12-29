#!/usr/bin/env node
// Zero-dependency repository lint: JavaScript syntax, JSON validity, UTF-8, final newlines, and trailing whitespace.
//   node tools/lint.mjs
// The vendored not-just-x skill is skipped because its style is owned upstream.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const SKIP_DIRS = new Set([".git", "node_modules", ".upstream", "tmp"]);
const SKIP_PATHS = new Set(["skills/not-just-x", "evals/results"]);
const TEXT_EXT = new Set([".md", ".json", ".mjs", ".js", ".yml", ".yaml", ".cff", ".txt", ".svg", ".html", ".css"]);
const problems = [];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    const rel = relative(ROOT, full).split("\\").join("/");
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name) && !SKIP_PATHS.has(rel)) walk(full, out);
    } else if (entry.isFile()) out.push({ full, rel });
  }
  return out;
}

const files = walk(ROOT).sort((a, b) => a.rel.localeCompare(b.rel));
let checked = 0;
let mjsChecked = 0;
for (const { full, rel } of files) {
  const ext = extname(rel).toLowerCase();
  const base = rel.split("/").pop();
  if (!TEXT_EXT.has(ext) && base !== ".gitignore" && base !== ".gitattributes" && base !== "CODEOWNERS") continue;
  const text = readFileSync(full, "utf8");
  checked++;
  if (text.includes("\uFFFD")) problems.push(`${rel}: replacement character`);
  if (text.includes("\r")) problems.push(`${rel}: CRLF line ending`);
  if (text.includes("\uFEFF")) problems.push(`${rel}: byte order mark`);
  if (text.length && !text.endsWith("\n") && base !== ".gitkeep") problems.push(`${rel}: missing final newline`);
  text.split("\n").forEach((line, index) => { if (/[ \t]+$/.test(line)) problems.push(`${rel}:${index + 1}: trailing whitespace`); });
  if (ext === ".json") {
    try { JSON.parse(text); } catch (error) { problems.push(`${rel}: invalid JSON: ${error.message}`); }
  }
  if (ext === ".mjs") {
    mjsChecked++;
    const result = spawnSync(process.execPath, ["--check", full], { encoding: "utf8" });
    if (result.status !== 0) problems.push(`${rel}: syntax check failed: ${(result.stderr || result.stdout).trim().split(/\r?\n/).slice(0, 3).join(" ")}`);
  }
}

if (problems.length) {
  console.log(`${problems.length} lint problem${problems.length === 1 ? "" : "s"} found:`);
  for (const problem of problems.slice(0, 60)) console.log(`  ${problem}`);
  if (problems.length > 60) console.log(`  ... and ${problems.length - 60} more`);
  process.exit(1);
}
console.log(`lint ok: ${checked} text files checked, ${mjsChecked} JavaScript files syntax-checked`);
