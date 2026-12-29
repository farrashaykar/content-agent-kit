#!/usr/bin/env node
// GitHub Action helper: check changed Markdown content files against a format contract.
//   node tools/action.mjs --format article [--files a.md,b.md] [--channel blog] [--mode content] [--strict] [--paths content/] [--json]
// Without --files, reads changed .md files from git diff between --base-sha and --head-sha (or GitHub pull_request SHAs).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { getChannel, getFormat } from "./lib/formats.mjs";
import { checkText } from "./lib/workspace.mjs";

const USAGE = `Usage:
  node tools/action.mjs --format <format> [--files a.md,b.md] [--channel <channel>] [--mode content] [--strict] [--paths content/,posts/] [--base-sha <sha>] [--head-sha <sha>] [--json]

Without --files, lists changed Markdown files with git diff. In a pull request, pass fetch-depth: 0 on checkout or provide base-sha and head-sha.`;

function parseArgs(argv) {
  const flags = {};
  const booleans = new Set(["json", "strict", "help"]);
  const values = new Set(["files", "format", "channel", "mode", "paths", "base-sha", "head-sha"]);
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (!arg.startsWith("--")) continue;
    const name = arg.slice(2);
    if (booleans.has(name)) { flags[name] = true; continue; }
    if (!values.has(name)) throw new Error(`Unknown option: --${name}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for --${name}`);
    flags[name] = value;
    index++;
  }
  return flags;
}

function splitList(value) {
  return String(value ?? "").split(/[,\n]/).map((item) => item.trim()).filter(Boolean);
}

function truthy(value) {
  return value === true || /^(?:true|1|yes)$/i.test(String(value ?? "").trim());
}

function listChangedMarkdown({ baseSha, headSha, paths }) {
  const base = baseSha || process.env.GITHUB_BASE_SHA;
  const head = headSha || process.env.GITHUB_HEAD_SHA || process.env.GITHUB_SHA || "HEAD";
  if (!base) throw new Error("No base SHA. Pass --base-sha/--head-sha, set pull_request, or pass --files explicitly.");
  const diff = spawnSync("git", ["diff", "--name-only", "--diff-filter=ACMR", base, head], { encoding: "utf8" });
  if (diff.status !== 0) throw new Error(`git diff failed: ${(diff.stderr || diff.stdout).trim()}`);
  const prefixes = splitList(paths).map((prefix) => prefix.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "") + "/");
  return diff.stdout.split(/\r?\n/).map((line) => line.trim()).filter((file) => file.toLowerCase().endsWith(".md"))
    .filter((file) => existsSync(resolve(file)))
    .filter((file) => !prefixes.length || prefixes.some((prefix) => file.replace(/\\/g, "/").startsWith(prefix)))
    .sort();
}

export function main(argv = process.argv.slice(2), env = process.env) {
  const flags = parseArgs(argv);
  if (flags.help) { console.log(USAGE); return; }
  const format = flags.format || env.INPUT_FORMAT;
  const channel = flags.channel || env.INPUT_CHANNEL || undefined;
  const mode = flags.mode || env.INPUT_MODE || "content";
  const strict = Boolean(flags.strict) || truthy(env.INPUT_STRICT);
  const filesInput = flags.files ?? env.INPUT_FILES ?? "";
  if (!format) throw new Error(`--format is required. ${USAGE}`);
  getFormat(format);
  if (channel) getChannel(channel);
  let files = splitList(filesInput);
  if (files.length) {
    for (const file of files) if (!existsSync(resolve(file))) throw new Error(`Content file not found: ${file}`);
  } else {
    files = listChangedMarkdown({
      baseSha: flags["base-sha"] || env.INPUT_BASE_SHA,
      headSha: flags["head-sha"] || env.INPUT_HEAD_SHA,
      paths: flags.paths || env.INPUT_PATHS || "",
    });
  }
  const results = files.map((file) => {
    const text = readFileSync(resolve(file), "utf8");
    const checked = checkText({ text, file: resolve(file), format, mode, channel });
    const strictFailure = strict && (checked.notJustX.findings.length > 0 || checked.spelling.length > 0);
    return {
      file,
      ok: checked.ok && !strictFailure,
      formatOk: checked.lint.ok,
      notJustXFindings: checked.notJustX.findings.map((finding) => finding.rule),
      spellingFindings: checked.spelling.length,
      blockers: checked.blockers.length,
      gaps: checked.gaps.length,
      strictFailure,
    };
  });
  const passed = results.every((result) => result.ok);
  const payload = { ok: passed, format, channel: channel ?? null, mode, strict, checked: results.length, files: results };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    console.log(`${files.length ? `${results.length} changed content file${results.length === 1 ? "" : "s"}` : "No changed Markdown content files"} (${format}${channel ? ` on ${channel}` : ""}${strict ? ", strict" : ""})`);
    for (const result of results) {
      console.log(`  ${result.ok ? "PASS" : "FAIL"} ${result.file}${result.formatOk ? "" : " [format]"}`);
      if (result.notJustXFindings.length) console.log(`    style: ${result.notJustXFindings.join(", ")}`);
      if (result.spellingFindings) console.log(`    spelling findings: ${result.spellingFindings}`);
      if (result.blockers) console.log(`    blockers: ${result.blockers}`);
      if (result.gaps) console.log(`    unresolved gaps: ${result.gaps}`);
    }
    console.log(passed ? "Result: PASS" : "Result: FAIL");
  }
  if (!passed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`action: ${error.message}`); process.exitCode = 1; }
}
