#!/usr/bin/env node
// Optional model-backed evaluation runner. No model is called in CI or unit tests.
//   node evals/run.mjs --split practice --dry-run        print the compiled prompts without calling a model
//   node evals/run.mjs --split practice                  run practice cases with the default OpenCode model
//   node evals/run.mjs --split test --official           run the frozen official test set
//   node evals/run.mjs --list [--split practice]         list cases without a model
// The runner reads the default model from OpenCode's config, never modifies global config, never routes to another model,
// and never uses Claude Code. Results go to evals/results/<split>-<timestamp>.json.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { formatGuide, channelGuide } from "../tools/lib/formats.mjs";
import { ROOT } from "../tools/lib/workspace.mjs";
import { gradeOutput, loadCases } from "./grade.mjs";
import { checkLock } from "./freeze.mjs";

const VALUE_FLAGS = new Set(["split", "case", "runs", "out", "timeout"]);
const BOOLEAN_FLAGS = new Set(["official", "dry-run", "list", "json", "help"]);

function parseArgs(argv) {
  const flags = {};
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (!arg.startsWith("--")) throw new Error(`Unexpected argument: ${arg}`);
    const name = arg.slice(2);
    if (BOOLEAN_FLAGS.has(name)) { flags[name] = true; continue; }
    if (!VALUE_FLAGS.has(name)) throw new Error(`Unknown option: --${name}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for --${name}`);
    flags[name] = value;
    index++;
  }
  return flags;
}

export function opencodeDefaultModel() {
  const files = [
    process.env.OPENCODE_CONFIG,
    join(homedir(), ".config", "opencode", "opencode.json"),
    join(homedir(), ".config", "opencode", "opencode.jsonc"),
  ].filter(Boolean);
  for (const file of files) {
    if (!existsSync(file)) continue;
    try {
      const raw = readFileSync(file, "utf8");
      try { const model = JSON.parse(raw).model; if (typeof model === "string" && model.trim()) return model.trim(); }
      catch { const match = raw.match(/"model"\s*:\s*"([^"]+)"/); if (match) return match[1]; }
    } catch { /* try the next config location */ }
  }
  return null;
}

function readText(relative) {
  return readFileSync(join(ROOT, relative), "utf8").trim();
}

function readFirst(relatives) {
  for (const rel of relatives) if (existsSync(join(ROOT, rel))) return readText(rel);
  throw new Error(`Missing required reference file; tried ${relatives.join(", ")}`);
}

export function buildEvalPrompt(caseData) {
  const languageName = caseData.language === "id" ? "indonesian" : caseData.language === "zh" ? "chinese" : "english";
  const languageRef = readFirst([`skills/not-just-x/references/language/${languageName}.md`, `skills/not-just-x/references/${languageName}.md`]);
  // not-just-x upstream supports both the flat reference layout and the core/mediums layout. Read whichever is vendored.
  const coreRefPath = "skills/not-just-x/references/core.md";
  const coreSection = existsSync(join(ROOT, coreRefPath)) ? `\n## Core anti-slop reference\n\n${readText(coreRefPath)}\n` : "";
  const contentRef = readFirst(["skills/not-just-x/references/mediums/content/core.md", "skills/not-just-x/references/content.md"]);
  const task = caseData.task === "edit" ? "Edit the supplied draft into a finished piece." : "Write a finished piece from the supplied notes.";
  return `You are completing one evaluation task for content-agent-kit. ${task}

Return only the finished content, ready to use. No commentary, no change list, no surrounding code fence. Follow the format contract exactly, including required headings and language. Required section headings must be level 2 Markdown (## Subject, ## Preview, ## Body; ## Hook, ## Body, ## CTA; ## Executive summary, ## Findings, ## Risks and limits, ## Sources; and the other sections in the format guide). Never write a required section as # Subject, a bold label, or a plain line. If a format uses Indonesian headings (Subjek, Pratinjau, Isi, Pembuka, Penutup), use them with ##. Exception: the email format has no Markdown headings at all. Its first line must be a plain "Subject: ..." or "Subjek: ..." line, followed by plain paragraphs. Keep every number, date, time, and name exactly as written in the input. Do not invent facts, quotes, sources, customers, or measurements. Do not use tools.

## Task

${caseData.prompt}

## Target parameters

- Language: ${caseData.language}
- Format: ${caseData.format}
- Channel: ${caseData.channel}
- Task: ${caseData.task}
- Mode: ${caseData.mode}

## Format contract

${JSON.stringify(formatGuide(caseData.format), null, 2)}

## Channel profile

${JSON.stringify(channelGuide(caseData.channel), null, 2)}

## Input (${caseData.task === "edit" ? "draft to edit" : "notes to write from"})

${caseData.input}

## Core workflow skill

${readText("skills/content-agent-kit/SKILL.md")}

## Anti-slop and humanizer skill

${readText("skills/not-just-x/SKILL.md")}
${coreSection}
## Language reference

${languageRef}

## Content medium reference

${contentRef}
`;
}

function killProcess(child) {
  if (process.platform === "win32" && child.pid) {
    try { spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* already gone */ }
    return;
  }
  try { child.kill(); } catch { /* already gone */ }
}

function quoteCmdArg(value) {
  const text = String(value);
  return /[\s"&|<>^]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// Spawn OpenCode without shell:true. On Windows, npm installs opencode as a .cmd shim, so invoke cmd.exe explicitly.
function spawnOpenCode(args, options) {
  if (process.platform === "win32") {
    const line = ["opencode", ...args].map(quoteCmdArg).join(" ");
    return spawn(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", line], { ...options, shell: false });
  }
  return spawn("opencode", args, { ...options, shell: false });
}

export function callOpenCode(prompt, { model, timeoutMinutes = 10 } = {}) {
  if (!model) return Promise.resolve({ broken: "No default OpenCode model configured", text: "", events: [], cost: 0, steps: 0 });
  const cwd = mkdtempSync(join(tmpdir(), "content-kit-eval-"));
  writeFileSync(join(cwd, "opencode.json"), JSON.stringify({ $schema: "https://opencode.ai/config.json", permissions: [{ action: "*", resource: "*", effect: "deny" }] }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^OPENCODE_(SESSION_ID|TERMINAL|ROOT)/.test(key)));
  const started = Date.now();
  return new Promise((done) => {
    const child = spawnOpenCode(["run", "-m", model, "--format", "json", "--auto", "--archived"], { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
    const outChunks = [];
    const errChunks = [];
    let late = false;
    const stop = setTimeout(() => { late = true; killProcess(child); }, timeoutMinutes * 60000);
    child.stdout.on("data", (chunk) => { outChunks.push(chunk); });
    child.stderr.on("data", (chunk) => { errChunks.push(chunk); });
    child.on("error", (error) => { errChunks.push(Buffer.from(error.message)); });
    child.stdin.on("error", () => {});
    child.on("close", () => {
      clearTimeout(stop);
      // Decode once after collecting all bytes so multi-byte UTF-8 characters split across chunks stay intact.
      const out = Buffer.concat(outChunks).toString("utf8");
      const err = Buffer.concat(errChunks).toString("utf8");
      let cost = 0;
      let steps = 0;
      let sawError = null;
      let lastTextMessage = null;
      const texts = new Map();
      for (const line of out.split(/\r?\n/).filter(Boolean)) {
        let event;
        try { event = JSON.parse(line); } catch { continue; }
        if (event.type === "step_finish") {
          steps++;
          cost += event.part?.cost ?? 0;
        } else if (event.type === "text" && event.part?.text) {
          const message = event.part.messageID ?? "0";
          if (!texts.has(message)) texts.set(message, new Map());
          texts.get(message).set(event.part.id ?? "0", event.part.text);
          lastTextMessage = message;
        } else if (event.type === "error") {
          sawError = String(event.error?.message ?? JSON.stringify(event)).slice(0, 300);
        }
      }
      const text = lastTextMessage ? [...texts.get(lastTextMessage).values()].join("\n\n").trim() : "";
      const broken = late ? `stopped after ${timeoutMinutes} minutes` : sawError ? sawError : !steps ? String(err || "no result").trim().slice(0, 300) || "no result" : !text ? "empty answer" : null;
      try { rmSync(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* temp cleanup is best effort */ }
      done({ broken, text, events: out.split(/\r?\n/).filter(Boolean).length, cost, steps, durationMs: Date.now() - started });
    });
    child.stdin.end(prompt);
  });
}

function printHumanSummary(results, meta) {
  console.log(`split ${meta.split}${meta.official ? " (official)" : ""} | model ${meta.model} | ${meta.timestamp}`);
  for (const item of results) {
    const label = item.broken ? "BROKEN" : item.grade.pass ? "PASS" : "FAIL";
    console.log(`${label.padEnd(6)} ${item.id} run ${item.run}${item.grade ? ` score ${item.grade.score}` : ""}${item.broken ? `: ${item.broken}` : ""}`);
    if (item.grade) for (const check of item.grade.checks.filter((entry) => !entry.pass)) console.log(`       [${check.name}] ${check.detail}`);
  }
  const total = results.length;
  const passed = results.filter((item) => !item.broken && item.grade?.pass).length;
  console.log(`${passed} of ${total} runs passed. Broken runs count as unfinished, never as passed.`);
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help) {
    console.log("Usage: node evals/run.mjs [--split practice|test] [--case <filter>] [--runs 1] [--list] [--dry-run] [--json] [--out <file>]");
    console.log("The test split needs --official. --dry-run and --list never call a model.");
    return;
  }
  const split = flags.split ?? "practice";
  if (!["practice", "test"].includes(split)) throw new Error("--split must be practice or test");
  if (split === "test" && !flags.official) throw new Error("The official test split is held out. Pass --official to run it, and never use it for tuning.");
  if (split === "test") {
    const lock = checkLock();
    if (!lock.ok) throw new Error(`Test lock check failed: ${lock.problems.join("; ")}`);
  }
  const cases = loadCases(split, { filter: flags.case ?? "" });
  if (!cases.length) throw new Error(`No ${split} cases matched${flags.case ? ` "${flags.case}"` : ""}.`);
  if (flags.list) {
    if (flags.json) console.log(JSON.stringify(cases.map(({ id, split: caseSplit, title, task, language, format, channel, mode }) => ({ id, split: caseSplit, title, task, language, format, channel, mode })), null, 2));
    else for (const item of cases) console.log(`${item.id}\t${item.task}\t${item.language}/${item.format}/${item.channel}\t${item.title}`);
    return;
  }
  if (flags["dry-run"]) {
    const prompts = cases.map((item) => ({ id: item.id, prompt: buildEvalPrompt(item), chars: buildEvalPrompt(item).length }));
    if (flags.json) console.log(JSON.stringify(prompts, null, 2));
    else for (const item of prompts) console.log(`${item.id}: ${item.chars} characters`);
    return;
  }
  const model = opencodeDefaultModel();
  if (!model) throw new Error("No default model found in OpenCode config (~/.config/opencode/opencode.json). Set a default model in OpenCode first; this kit does not route models or use Claude Code.");
  const runs = flags.runs === undefined ? 1 : Number(flags.runs);
  if (!Number.isInteger(runs) || runs < 1 || runs > 10) throw new Error("--runs must be an integer from 1 to 10");
  const timeoutMinutes = flags.timeout === undefined ? 10 : Number(flags.timeout);
  if (!Number.isFinite(timeoutMinutes) || timeoutMinutes <= 0) throw new Error("--timeout must be a positive number of minutes");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputPath = flags.out ? join(process.cwd(), flags.out) : join(ROOT, "evals", "results", `${split}-${timestamp}.json`);
  mkdirSync(join(outputPath, ".."), { recursive: true });
  const manifest = JSON.parse(readFileSync(join(ROOT, "tools", "vendor-manifest.json"), "utf8"));
  const meta = { schema: 1, split, official: split === "test", model, runner: "opencode", timestamp, kitVersion: JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version, notJustXCommit: manifest.commit };
  const results = [];
  const save = () => writeFileSync(outputPath, `${JSON.stringify({ ...meta, results }, null, 2)}\n`);
  save();
  for (const item of cases) {
    const prompt = buildEvalPrompt(item);
    for (let run = 1; run <= runs; run++) {
      const response = await callOpenCode(prompt, { model, timeoutMinutes });
      const grade = response.broken ? null : gradeOutput(item, response.text);
      const record = { id: item.id, run, broken: response.broken, output: response.text, grade, stats: { cost: response.cost, steps: response.steps, durationMs: response.durationMs } };
      results.push(record);
      save();
      if (!flags.json) console.log(`${response.broken ? "BROKEN" : grade.pass ? "PASS" : "FAIL"} ${item.id} run ${run}`);
    }
  }
  if (flags.json) console.log(JSON.stringify({ ...meta, passed: results.filter((item) => !item.broken && item.grade?.pass).length, total: results.length, resultsFile: outputPath }, null, 2));
  else { printHumanSummary(results, meta); console.log(`results: ${outputPath}`); }
  if (results.some((item) => item.broken || !item.grade?.pass)) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(`eval: ${error.message}`); process.exitCode = 1; });
}
