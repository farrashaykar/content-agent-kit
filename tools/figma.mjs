#!/usr/bin/env node
// Figma frame spec validator and Plugin API script generator. Zero dependencies, no network, no credentials.
//   node tools/figma.mjs validate frames.json [--json]
//   node tools/figma.mjs build frames.json [--out build-figma.js] [--json]
// The generated script is run with the official Figma MCP tools (create_new_file, then use_figma)
// or another trusted Plugin API runner inside the user's own Figma account.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { buildFigmaScript, figmaFontList, validateFrameSpec } from "./lib/figma.mjs";

const USAGE = `Usage:
  node tools/figma.mjs validate <frames.json> [--json]
  node tools/figma.mjs build <frames.json> [--out <build-figma.js>] [--json]

Build validates the frame spec and writes a self-contained Figma Plugin API script.
No network request is made. Use the script with the official Figma MCP server and your own account.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "help"]);
  const values = new Set(["out"]);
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

function readSpec(file) {
  const absolute = resolve(file);
  if (!existsSync(absolute)) throw new Error(`Frame spec not found: ${absolute}`);
  let spec;
  try { spec = JSON.parse(readFileSync(absolute, "utf8")); }
  catch (error) { throw new Error(`Frame spec is not valid JSON: ${error.message}`); }
  return { absolute, spec };
}

function validateCommand({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, spec } = readSpec(positional[0]);
  const problems = validateFrameSpec(spec);
  const fonts = problems.length ? [] : figmaFontList(spec);
  const frameCount = Array.isArray(spec?.frames) ? spec.frames.length : 0;
  const payload = { ok: problems.length === 0, spec: absolute, frameCount, fonts, problems };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    console.log(absolute);
    if (payload.ok) console.log(`ok: ${frameCount} frame${frameCount === 1 ? "" : "s"}, ${fonts.length} font${fonts.length === 1 ? "" : "s"} (${fonts.map((font) => `${font.family} ${font.style}`).join(", ") || "none"})`);
    else {
      console.log(`${problems.length} problem${problems.length === 1 ? "" : "s"} found`);
      for (const problem of problems) console.log(`  ${problem}`);
    }
    console.log(payload.ok ? "Result: PASS" : "Result: FAIL");
  }
  if (!payload.ok) process.exitCode = 1;
}

function buildCommand({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, spec } = readSpec(positional[0]);
  let built;
  try { built = buildFigmaScript(spec); }
  catch (error) {
    if (flags.json) console.log(JSON.stringify({ ok: false, spec: absolute, error: error.message }, null, 2));
    throw error;
  }
  let out = null;
  if (flags.out) {
    out = resolve(flags.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${built.script}\n`);
  }
  if (flags.json) console.log(JSON.stringify({ ...built, spec: absolute, out }, null, 2));
  else if (out) {
    console.log(absolute);
    console.log(`built ${built.frameCount} frame${built.frameCount === 1 ? "" : "s"}, ${built.fonts.length} font${built.fonts.length === 1 ? "" : "s"}`);
    console.log(`wrote ${out}`);
    console.log("next: create a blank file with the official Figma MCP create_new_file tool, then run this script with use_figma");
    console.log("Result: PASS");
  } else console.log(built.script);
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "validate") validateCommand(sub);
  else if (command === "build") buildCommand(sub);
  else throw new Error(`Unknown command "${command}". Run: node tools/figma.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`figma: ${error.message}`); process.exitCode = 1; }
}
