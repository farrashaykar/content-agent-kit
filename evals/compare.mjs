#!/usr/bin/env node
// Illustrative practice-only comparison: model with Content Agent Kit prompt vs bare prompt.
//   node evals/compare.mjs --cases practice-en-report,practice-id-article --dry-run
//   node evals/compare.mjs --cases practice-en-report,practice-id-article --runs 1 --out evals/runs/compare.json
// This runner never uses the frozen official test split. It uses the same default OpenCode model for both conditions.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "../tools/lib/workspace.mjs";
import { callOpenCode, buildEvalPrompt, opencodeDefaultModel } from "./run.mjs";
import { gradeOutput, loadCases } from "./grade.mjs";

const BOOLEAN_FLAGS = new Set(["dry-run", "json", "help", "resume"]);
const VALUE_FLAGS = new Set(["case", "cases", "runs", "out", "timeout", "order"]);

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

export function buildBarePrompt(caseData) {
  const task = caseData.task === "edit" ? "Edit the supplied draft into a finished piece." : "Write a finished piece from the supplied notes.";
  return `You are completing one content writing task. ${task}

## Task

${caseData.prompt}

## ${caseData.task === "edit" ? "Draft to edit" : "Notes to write from"}

${caseData.input}

Return only the finished content, ready to use. No commentary, no change list, no surrounding code fence.`;
}

export function buildComparePrompt(caseData, condition) {
  if (condition === "kit") return buildEvalPrompt(caseData);
  if (condition === "bare") return buildBarePrompt(caseData);
  throw new Error(`Unknown condition: ${condition}`);
}

function summarize(results) {
  const conditions = {};
  for (const condition of ["bare", "kit"]) {
    const rows = results.filter((item) => item.condition === condition);
    const completed = rows.filter((item) => !item.broken);
    conditions[condition] = {
      runs: rows.length,
      completed: completed.length,
      broken: rows.length - completed.length,
      passed: completed.filter((item) => item.grade?.pass).length,
      averageScore: completed.length ? Number((completed.reduce((sum, item) => sum + (item.grade?.score ?? 0), 0) / completed.length).toFixed(3)) : null,
      cost: Number(rows.reduce((sum, item) => sum + (item.stats?.cost ?? 0), 0).toFixed(5)),
    };
  }
  return { conditions };
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help) {
    console.log("Usage: node evals/compare.mjs --cases <practice-id>[,<practice-id>] [--runs 1] [--order bare-first|kit-first] [--timeout 10] [--resume] [--out <file>] [--json] [--dry-run]");
    console.log("Practice cases only. The official test split is never accepted. --dry-run never calls a model.");
    return;
  }
  const requested = String(flags.cases ?? flags.case ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  if (!requested.length) throw new Error("--cases is required and accepts practice case ids separated by commas.");
  const practice = loadCases("practice");
  const cases = requested.map((id) => {
    const found = practice.find((item) => item.id === id);
    if (!found) throw new Error(`Unknown practice case: ${id}. Use node evals/run.mjs --split practice --list to see ids.`);
    return found;
  });
  if (flags["dry-run"]) {
    const rows = cases.map((item) => ({ id: item.id, bareChars: buildBarePrompt(item).length, kitChars: buildEvalPrompt(item).length, barePrompt: buildBarePrompt(item), kitPromptPrefix: buildEvalPrompt(item).slice(0, 300) }));
    if (flags.json) console.log(JSON.stringify(rows, null, 2));
    else for (const row of rows) console.log(`${row.id}: bare ${row.bareChars} chars, kit ${row.kitChars} chars`);
    return;
  }
  const model = opencodeDefaultModel();
  if (!model) throw new Error("No default model found in OpenCode config (~/.config/opencode/opencode.json). Set a default model in OpenCode first; this kit does not route models or use Claude Code.");
  const runs = flags.runs === undefined ? 1 : Number(flags.runs);
  if (!Number.isInteger(runs) || runs < 1 || runs > 5) throw new Error("--runs must be an integer from 1 to 5");
  const timeoutMinutes = flags.timeout === undefined ? 10 : Number(flags.timeout);
  if (!Number.isFinite(timeoutMinutes) || timeoutMinutes <= 0) throw new Error("--timeout must be a positive number of minutes");
  const order = flags.order ?? "bare-first";
  if (!["bare-first", "kit-first"].includes(order)) throw new Error("--order must be bare-first or kit-first");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputPath = flags.out ? join(process.cwd(), flags.out) : join(ROOT, "evals", "results", `compare-${timestamp}.json`);
  mkdirSync(join(outputPath, ".."), { recursive: true });
  const manifest = JSON.parse(readFileSync(join(ROOT, "tools", "vendor-manifest.json"), "utf8"));
  const meta = {
    schema: 1,
    kind: "practice-comparison",
    split: "practice",
    model,
    runner: "opencode",
    timestamp,
    kitVersion: JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version,
    notJustXCommit: manifest.commit,
    caseIds: cases.map((item) => item.id),
    runs,
    order,
    note: "Illustrative practice-only comparison. The bare prompt gets the task instruction and input only; the kit prompt adds the core skill, not-just-x, language and medium references, format contract, and channel profile. Not the official test set and not a multi-model benchmark.",
  };
  const results = [];
  const existing = new Map();
  if (flags.resume && existsSync(outputPath)) {
    try {
      const previous = JSON.parse(readFileSync(outputPath, "utf8"));
      if (previous.kind === "practice-comparison" && previous.model === model && previous.runs === runs && JSON.stringify(previous.caseIds) === JSON.stringify(meta.caseIds)) {
        for (const record of previous.results ?? []) if (!record.broken && record.grade) existing.set(`${record.id}|${record.run}|${record.condition}`, record);
      }
    } catch { /* start fresh when resume data is unreadable */ }
  }
  const conditions = order === "kit-first" ? ["kit", "bare"] : ["bare", "kit"];
  const save = () => writeFileSync(outputPath, `${JSON.stringify({ ...meta, summary: summarize(results), results }, null, 2)}\n`);
  save();
  for (const item of cases) {
    for (let run = 1; run <= runs; run++) {
      for (const condition of conditions) {
        const key = `${item.id}|${run}|${condition}`;
        if (existing.has(key)) {
          const reused = existing.get(key);
          results.push(reused);
          save();
          if (!flags.json) console.log(`REUSED ${item.id} run ${run} ${condition} score ${reused.grade?.score ?? "n/a"}`);
          continue;
        }
        const prompt = buildComparePrompt(item, condition);
        let response;
        let attempts = 0;
        do {
          attempts++;
          response = await callOpenCode(prompt, { model, timeoutMinutes });
          if (response.broken && attempts < 2) await new Promise((done) => setTimeout(done, 2000));
        } while (response.broken && attempts < 2);
        const grade = response.broken ? null : gradeOutput(item, response.text);
        results.push({ id: item.id, run, condition, promptChars: prompt.length, broken: response.broken, output: response.text, grade, stats: { cost: response.cost, steps: response.steps, durationMs: response.durationMs, attempts } });
        save();
        if (!flags.json) console.log(`${response.broken ? "BROKEN" : grade.pass ? "PASS" : "FAIL"} ${item.id} run ${run} ${condition} score ${grade?.score ?? "n/a"}${attempts > 1 ? ` after ${attempts} attempts` : ""}`);
      }
    }
  }
  const summary = summarize(results);
  if (flags.json) console.log(JSON.stringify({ ...meta, summary, resultsFile: outputPath }, null, 2));
  else {
    console.log(`comparison | model ${model} | ${cases.map((item) => item.id).join(", ")} | order ${order}`);
    for (const condition of ["bare", "kit"]) {
      const stats = summary.conditions[condition];
      console.log(`${condition.padEnd(4)} passed ${stats.passed}/${stats.runs}, average score ${stats.averageScore}, broken ${stats.broken}, cost ${stats.cost}`);
    }
    console.log(`results: ${outputPath}`);
  }
  if (results.some((item) => item.broken)) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(`compare: ${error.message}`); process.exitCode = 1; });
}
