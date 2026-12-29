#!/usr/bin/env node
// Zero-dependency neutral voiceover tag checker and TTS converter.
//   node tools/voice.mjs check script.md [--json]
//   node tools/voice.mjs convert script.md --engine ssml|azure|elevenlabs|openai [--voice Name] [--locale en-US] [--out file] [--json]
//   node tools/voice.mjs engines [--json]
// No voice models, recordings, credentials, or network calls are bundled or used.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { convertVoiceScript, parseVoiceScript, voiceEngines } from "./lib/voiceover.mjs";

const USAGE = `Usage:
  node tools/voice.mjs check <script.md> [--json]
  node tools/voice.mjs convert <script.md> [--engine ssml|azure|elevenlabs|openai] [--voice <name>] [--locale <code>] [--out <file>] [--json]
  node tools/voice.mjs engines [--json]

Neutral tags: [pause 0.5s], [emphasis]...[/emphasis], [spell]...[/spell], [lang id]...[/lang], [slow]...[/slow], [fast]...[/fast].
Azure conversion requires --voice from your own account. No voice model or credential is bundled.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "help"]);
  const values = new Set(["engine", "voice", "locale", "out"]);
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

function readScript(file) {
  const absolute = resolve(file);
  if (!existsSync(absolute)) throw new Error(`Voice script not found: ${absolute}`);
  return { absolute, text: readFileSync(absolute, "utf8") };
}

function cmdCheck({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, text } = readScript(positional[0]);
  const ast = parseVoiceScript(text);
  const converted = convertVoiceScript(text, "ssml");
  const payload = { ok: true, file: absolute, stats: converted.stats, astNodes: ast.children.length };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    const tags = Object.entries(payload.stats.inlineTags).filter(([, count]) => count > 0).map(([tag, count]) => `${tag} x${count}`).join(", ") || "none";
    console.log(absolute);
    console.log(`words: ${payload.stats.words}, characters: ${payload.stats.characters}, pauses: ${payload.stats.pauses} (${payload.stats.pauseMs}ms), inline tags: ${tags}`);
    console.log("Result: PASS");
  }
}

function cmdConvert({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, text } = readScript(positional[0]);
  const built = convertVoiceScript(text, flags.engine ?? "ssml", { voice: flags.voice, locale: flags.locale ?? "en-US" });
  let out = null;
  if (flags.out) {
    out = resolve(flags.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${built.output}\n`);
  }
  if (flags.json) console.log(JSON.stringify({ ...built, file: absolute, out }, null, 2));
  else {
    if (out) {
      console.log(`${absolute} -> ${out} (${built.engineLabel})`);
      console.log(`words: ${built.stats.words}, pauses: ${built.stats.pauses} (${built.stats.pauseMs}ms)`);
    } else process.stdout.write(`${built.output}\n`);
    for (const warning of built.warnings) console.error(`warning: ${warning}`);
  }
}

function cmdEngines({ flags }) {
  if (flags.json) console.log(JSON.stringify({ engines: voiceEngines() }, null, 2));
  else for (const engine of voiceEngines()) console.log(`${engine.id.padEnd(11)} ${engine.label}`);
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "check") cmdCheck(sub);
  else if (command === "convert") cmdConvert(sub);
  else if (command === "engines") cmdEngines(sub);
  else throw new Error(`Unknown command "${command}". Run: node tools/voice.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`voice: ${error.message}`); process.exitCode = 1; }
}
