#!/usr/bin/env node
// Teleprompter output and voice recording/training project validation. Zero dependencies.
//   node tools/recording.mjs teleprompter <script.md> [--wpm 145] [--out <file>] [--json]
//   node tools/recording.mjs check <voice-project.json> [--json]
// No recordings, voice models, or model weights are read, generated, or bundled by this tool.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { teleprompterScript, validateVoiceProject } from "./lib/recording.mjs";

const USAGE = `Usage:
  node tools/recording.mjs teleprompter <script.md> [--wpm 145] [--out <file>] [--json]
  node tools/recording.mjs check <voice-project.json> [--json]

No recordings, voice models, or model weights are bundled. Keep audio and model files outside the repository.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "help"]);
  const values = new Set(["wpm", "out"]);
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

function readFile(file, label) {
  const absolute = resolve(file);
  if (!existsSync(absolute)) throw new Error(`${label} not found: ${absolute}`);
  return { absolute, text: readFileSync(absolute, "utf8") };
}

function cmdTeleprompter({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, text } = readFile(positional[0], "Voice script");
  const wpm = flags.wpm === undefined ? 145 : Number(flags.wpm);
  if (!Number.isFinite(wpm) || wpm <= 0) throw new Error("--wpm must be a positive number.");
  const result = teleprompterScript(text, { wpm });
  let out = null;
  if (flags.out) {
    out = resolve(flags.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, result.text);
  }
  const payload = { ...result, file: absolute, out };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else if (out) {
    console.log(`${absolute} -> ${out}`);
    console.log(`words: ${result.stats.words}, pauses: ${result.stats.pauses} (${result.stats.pauseMs}ms), estimate: ${result.stats.estimatedSeconds}s at ${wpm} wpm`);
    console.log(`note: ${result.note}`);
  } else process.stdout.write(result.text);
}

function cmdCheck({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, text } = readFile(positional[0], "Voice project");
  let project;
  try { project = JSON.parse(text); }
  catch (error) { throw new Error(`Voice project is not valid JSON: ${error.message}`); }
  const problems = validateVoiceProject(project);
  const payload = {
    ok: problems.length === 0,
    file: absolute,
    project: project?.project ?? null,
    voiceMode: project?.voice?.mode ?? null,
    recordings: Array.isArray(project?.recordings) ? project.recordings.length : 0,
    trainingEnabled: project?.training?.enabled === true,
    problems,
  };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    console.log(absolute);
    if (payload.ok) console.log(`ok: ${payload.recordings} recording reference(s), voice mode ${payload.voiceMode}, training ${payload.trainingEnabled ? "enabled" : "disabled"}`);
    else {
      console.log(`${problems.length} problem${problems.length === 1 ? "" : "s"} found`);
      for (const problem of problems) console.log(`  ${problem}`);
    }
    console.log(payload.ok ? "Result: PASS" : "Result: FAIL");
  }
  if (!payload.ok) process.exitCode = 1;
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "teleprompter") cmdTeleprompter(sub);
  else if (command === "check") cmdCheck(sub);
  else throw new Error(`Unknown command "${command}". Run: node tools/recording.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`recording: ${error.message}`); process.exitCode = 1; }
}
