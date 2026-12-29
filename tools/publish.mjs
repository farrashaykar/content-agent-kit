#!/usr/bin/env node
// Draft-only publishing payloads and per-post human approval gate. Zero dependencies, no network.
//   node tools/publish.mjs validate <publish-plan.json> [--json]
//   node tools/publish.mjs approve <publish-plan.json> --post <id> --by "<human>" --confirm [--at <iso>] [--json]
//   node tools/publish.mjs draft <publish-plan.json> --out <dir> [--json]
// This tool never authenticates, sends, schedules, or calls any platform API.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { approvePost, buildDraftPayloads, validatePublishPlan } from "./lib/publish.mjs";

const USAGE = `Usage:
  node tools/publish.mjs validate <publish-plan.json> [--json]
  node tools/publish.mjs approve <publish-plan.json> --post <id> --by "<human approver>" --confirm [--at <iso datetime>] [--json]
  node tools/publish.mjs draft <publish-plan.json> --out <dir> [--json]

This tool writes local draft payloads only. It makes no network requests and never sends or schedules anything.
Platforms: buffer, newsletter, cms, youtube. Scheduling is blocked without explicit per-post approval of the exact content.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "help", "confirm"]);
  const values = new Set(["post", "by", "at", "out"]);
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

function loadPlan(file) {
  const absolute = resolve(file);
  if (!existsSync(absolute)) throw new Error(`Publish plan not found: ${absolute}`);
  let plan;
  try { plan = JSON.parse(readFileSync(absolute, "utf8")); }
  catch (error) { throw new Error(`Publish plan is not valid JSON: ${error.message}`); }
  const baseDir = dirname(absolute);
  const content = {};
  if (Array.isArray(plan?.posts)) {
    for (const post of plan.posts) {
      if (!post || typeof post !== "object" || typeof post.id !== "string" || typeof post.contentFile !== "string") continue;
      const rel = post.contentFile.trim();
      if (!rel || rel.includes("\0") || rel.includes("://") || rel.startsWith("/") || /^[A-Za-z]:[\\/]/.test(rel) || rel.startsWith("\\\\")) continue;
      if (rel.split(/[\\/]+/).some((part) => part === ".." || part === "")) continue;
      const target = resolve(baseDir, rel);
      if (!target.startsWith(baseDir + sep)) continue;
      if (existsSync(target)) content[post.id] = readFileSync(target, "utf8");
    }
  }
  return { absolute, plan, content };
}

function cmdValidate({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  const { absolute, plan, content } = loadPlan(positional[0]);
  const problems = validatePublishPlan(plan, { content });
  const payload = {
    ok: problems.length === 0,
    file: absolute,
    posts: Array.isArray(plan?.posts) ? plan.posts.length : 0,
    scheduled: Array.isArray(plan?.posts) ? plan.posts.filter((post) => post?.action === "schedule").length : 0,
    problems,
  };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    console.log(absolute);
    if (payload.ok) console.log(`ok: ${payload.posts} post(s), ${payload.scheduled} scheduled with per-post approval; draft payloads only`);
    else {
      console.log(`${problems.length} problem${problems.length === 1 ? "" : "s"} found`);
      for (const problem of problems) console.log(`  ${problem}`);
    }
    console.log(payload.ok ? "Result: PASS" : "Result: FAIL");
  }
  if (!payload.ok) process.exitCode = 1;
}

function cmdApprove({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  if (!flags.post) throw new Error("approve requires --post <id>.");
  if (!flags.by) throw new Error("approve requires --by <human approver>.");
  if (!flags.confirm) throw new Error("Human approval must be explicit. Review the exact content, then pass --confirm.");
  const { absolute, plan, content } = loadPlan(positional[0]);
  const post = Array.isArray(plan?.posts) ? plan.posts.find((item) => item?.id === flags.post) : null;
  if (!post) throw new Error(`Unknown post id: ${flags.post}`);
  if (typeof content[flags.post] !== "string") throw new Error(`Content file could not be read for post ${flags.post}: ${post.contentFile ?? "(missing)"}`);
  const at = flags.at ?? new Date().toISOString();
  const updated = approvePost(plan, { postId: flags.post, by: flags.by, at, content: content[flags.post] });
  writeFileSync(absolute, `${JSON.stringify(updated, null, 2)}\n`);
  const approval = updated.posts.find((item) => item.id === flags.post).approval;
  if (flags.json) console.log(JSON.stringify({ ok: true, file: absolute, post_id: flags.post, approval }, null, 2));
  else {
    console.log(`${absolute}`);
    console.log(`approved ${flags.post} by ${approval.approved_by} at ${approval.approved_at}`);
    console.log(`content_sha256: ${approval.content_sha256}`);
    console.log("Any later change to the content invalidates this approval for scheduling.");
  }
}

function cmdDraft({ positional, flags }) {
  if (!positional[0]) throw new Error(USAGE);
  if (!flags.out) throw new Error("draft requires --out <dir>.");
  const { absolute, plan, content } = loadPlan(positional[0]);
  const payloads = buildDraftPayloads(plan, { content });
  const outDir = resolve(flags.out);
  mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const payload of payloads) {
    const file = resolve(outDir, `${payload.post_id}.json`);
    if (!file.startsWith(outDir + sep)) throw new Error(`Invalid output path for post ${payload.post_id}`);
    writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`);
    written.push({ post_id: payload.post_id, platform: payload.platform, action: payload.action, status: payload.status, file });
  }
  if (flags.json) console.log(JSON.stringify({ ok: true, file: absolute, out: outDir, drafts: written }, null, 2));
  else {
    console.log(`${absolute}`);
    console.log(`wrote ${written.length} local draft payload${written.length === 1 ? "" : "s"} to ${outDir}`);
    for (const item of written) console.log(`  ${item.post_id}: ${item.platform} (${item.action}, status ${item.status}) -> ${item.file}`);
    console.log("No network request was made. Payloads are local drafts only; sending and scheduling stay outside this tool.");
    console.log("Result: PASS");
  }
}

export function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "validate") cmdValidate(sub);
  else if (command === "approve") cmdApprove(sub);
  else if (command === "draft") cmdDraft(sub);
  else throw new Error(`Unknown command "${command}". Run: node tools/publish.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(`publish: ${error.message}`); process.exitCode = 1; }
}
