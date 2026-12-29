#!/usr/bin/env node
// Video scene plan validation and credit sheet generation. Zero dependencies.
//   node tools/video.mjs validate video-plan.json [--allow-share-alike] [--json]
//   node tools/video.mjs credits video-plan.json [--format markdown|text] [--out credits.md] [--json]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { creditSheet, formatCreditSheet, validateVideoPlan } from "./lib/video.mjs";

const USAGE = `Usage:
  node tools/video.mjs validate <video-plan.json> [--allow-share-alike] [--json]
  node tools/video.mjs credits <video-plan.json> [--format markdown|text] [--out <file>] [--allow-share-alike] [--json]

Plans list scenes, asset metadata, and credits. Every asset used in a scene must have a credit
with the author and license, and licenses follow the same conservative allowlist as tools/assets.mjs.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "allow-share-alike", "help"]);
  const values = new Set(["format", "out"]);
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

function readPlan(file) {
  const absolute = resolve(file);
  if (!existsSync(absolute)) throw new Error(`Video plan not found: ${absolute}`);
  try { return { absolute, plan: JSON.parse(readFileSync(absolute, "utf8")) }; }
  catch (error) { throw new Error(`Video plan is not valid JSON: ${error.message}`); }
}

function cmdValidate({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, plan } = readPlan(positional[0]);
  const allowShareAlike = Boolean(flags["allow-share-alike"]);
  const problems = validateVideoPlan(plan, { allowShareAlike });
  const usedAssets = [];
  for (const scene of plan?.scenes ?? []) for (const id of scene?.assets ?? []) if (!usedAssets.includes(id)) usedAssets.push(id);
  const payload = {
    ok: problems.length === 0,
    file: absolute,
    title: plan?.title ?? null,
    scenes: Array.isArray(plan?.scenes) ? plan.scenes.length : 0,
    assets: Array.isArray(plan?.assets) ? plan.assets.length : 0,
    usedAssets,
    allowShareAlike,
    problems,
  };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    console.log(absolute);
    if (payload.ok) console.log(`ok: ${payload.scenes} scene(s), ${payload.assets} asset(s), ${payload.usedAssets.length} used in scenes`);
    else {
      console.log(`${problems.length} problem${problems.length === 1 ? "" : "s"} found`);
      for (const problem of problems) console.log(`  ${problem}`);
    }
    console.log(payload.ok ? "Result: PASS" : "Result: FAIL");
  }
  if (!payload.ok) process.exitCode = 1;
}

function cmdCredits({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, plan } = readPlan(positional[0]);
  const allowShareAlike = Boolean(flags["allow-share-alike"]);
  const format = String(flags.format ?? "markdown").toLowerCase();
  if (!["markdown", "text"].includes(format)) throw new Error("--format must be markdown or text.");
  const sheet = creditSheet(plan, { allowShareAlike });
  const text = formatCreditSheet(sheet, format);
  let out = null;
  if (flags.out) {
    out = resolve(flags.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, text);
  }
  if (flags.json) console.log(JSON.stringify({ ok: true, file: absolute, out, format, sheet }, null, 2));
  else if (out) console.log(`${absolute} -> ${out} (${sheet.entries.length} credited asset${sheet.entries.length === 1 ? "" : "s"})`);
  else process.stdout.write(text);
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "validate") cmdValidate(sub);
  else if (command === "credits") cmdCredits(sub);
  else throw new Error(`Unknown command "${command}". Run: node tools/video.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`video: ${error.message}`); process.exitCode = 1; }
}
