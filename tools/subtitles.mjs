#!/usr/bin/env node
// Zero-dependency SRT/WebVTT reading-speed checker and converter.
//   node tools/subtitles.mjs check captions.srt [--max-cps 17] [--max-line-chars 42] [--strict] [--json]
//   node tools/subtitles.mjs convert captions.srt --to vtt [--out captions.vtt] [--json]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DEFAULT_SUBTITLE_LIMITS, checkSubtitles, convertSubtitles, detectFormat, parseSubtitles } from "./lib/subtitles.mjs";

const USAGE = `Usage:
  node tools/subtitles.mjs check <file.srt|file.vtt> [--max-lines 2] [--max-line-chars 42] [--max-cps 17] [--min-duration 1] [--strict] [--json]
  node tools/subtitles.mjs convert <file.srt|file.vtt> [--to srt|vtt] [--out <file>] [--json]

Defaults: 2 lines, 42 characters per line, 17 characters per second, 1 second minimum per cue.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "strict", "help"]);
  const values = new Set(["max-lines", "max-line-chars", "max-cps", "min-duration", "to", "out"]);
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

function numberFlag(value, name, fallback) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`--${name} must be a positive number.`);
  return number;
}

function readSubtitleFile(file) {
  const absolute = resolve(file);
  if (!existsSync(absolute)) throw new Error(`Subtitle file not found: ${absolute}`);
  return { absolute, text: readFileSync(absolute, "utf8") };
}

function cmdCheck({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, text } = readSubtitleFile(positional[0]);
  const format = detectFormat(text, absolute);
  const cues = parseSubtitles(text, format);
  const limits = {
    maxLines: Math.round(numberFlag(flags["max-lines"], "max-lines", DEFAULT_SUBTITLE_LIMITS.maxLines)),
    maxLineChars: Math.round(numberFlag(flags["max-line-chars"], "max-line-chars", DEFAULT_SUBTITLE_LIMITS.maxLineChars)),
    maxCps: numberFlag(flags["max-cps"], "max-cps", DEFAULT_SUBTITLE_LIMITS.maxCps),
    minDurationSec: numberFlag(flags["min-duration"], "min-duration", DEFAULT_SUBTITLE_LIMITS.minDurationSec),
  };
  const checked = checkSubtitles(cues, limits);
  const warnings = checked.findings.filter((finding) => finding.severity === "warn").length;
  const strictFailure = Boolean(flags.strict) && warnings > 0;
  const passed = checked.ok && !strictFailure;
  const payload = { ok: passed, strict: Boolean(flags.strict), file: absolute, format, ...checked };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    console.log(absolute);
    console.log(`${format.toUpperCase()}: ${checked.stats.cues} cue${checked.stats.cues === 1 ? "" : "s"}, max ${checked.stats.maxCps} CPS, max ${checked.stats.maxLineCharsSeen} chars/line, max ${checked.stats.maxLinesSeen} line(s), ${(checked.stats.lastEndMs / 1000).toFixed(1)}s total`);
    if (checked.findings.length) {
      for (const finding of checked.findings) console.log(`  ${finding.severity} ${finding.rule}: ${finding.message}`);
    } else console.log("timing, line length, and reading speed: ok");
    if (strictFailure) console.log(`strict: ${warnings} warning${warnings === 1 ? "" : "s"}`);
    console.log(passed ? "Result: PASS" : `Result: FAIL${checked.ok ? " (strict)" : ""}`);
  }
  if (!passed) process.exitCode = 1;
}

function cmdConvert({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, text } = readSubtitleFile(positional[0]);
  const from = detectFormat(text, absolute);
  const to = String(flags.to ?? (from === "srt" ? "vtt" : "srt")).toLowerCase();
  if (!["srt", "vtt"].includes(to)) throw new Error("--to must be srt or vtt.");
  const { cues, output } = convertSubtitles(text, from, to);
  let out = null;
  if (flags.out) {
    out = resolve(flags.out);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, output);
  }
  if (flags.json) console.log(JSON.stringify({ ok: true, input: absolute, output: out, from, to, cues: cues.length }, null, 2));
  else if (out) console.log(`${absolute} -> ${out} (${from} -> ${to}, ${cues.length} cue${cues.length === 1 ? "" : "s"})`);
  else process.stdout.write(output);
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "check") cmdCheck(sub);
  else if (command === "convert") cmdConvert(sub);
  else throw new Error(`Unknown command "${command}". Run: node tools/subtitles.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`subtitles: ${error.message}`); process.exitCode = 1; }
}
