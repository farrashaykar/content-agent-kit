#!/usr/bin/env node
// Licensed asset search and manifest recording with conservative license filters. Zero dependencies.
//   node tools/assets.mjs search "community garden" [--limit 8] [--allow-share-alike] [--json]
//   node tools/assets.mjs search "community garden" --record assets.json --pick 1,3
//   node tools/assets.mjs verify assets.json [--allow-share-alike] [--json]
// Search uses the public Openverse API. Manifests record source, author, license, URL, and date.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { allowedLicenseCodes, createManifest, formatAssetLine, searchAssets, todayIso, upsertAsset, validateManifest } from "./lib/assets.mjs";

const USAGE = `Usage:
  node tools/assets.mjs search "<query>" [--limit 8] [--allow-share-alike] [--record <manifest.json>] [--pick 1,2] [--json]
  node tools/assets.mjs verify <manifest.json> [--allow-share-alike] [--json]

Default license allowlist: cc0, pdm, by. CC BY-SA is accepted only with --allow-share-alike.
Non-commercial, no-derivatives, and unknown licenses are always excluded.`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const booleans = new Set(["json", "allow-share-alike", "help"]);
  const values = new Set(["limit", "record", "pick"]);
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

function readManifest(file, allowShareAlike) {
  if (!existsSync(file)) return createManifest();
  let data;
  try { data = JSON.parse(readFileSync(file, "utf8")); }
  catch (error) { throw new Error(`Manifest is not valid JSON: ${error.message}`); }
  const validation = validateManifest(data, { allowShareAlike });
  if (!validation.ok) throw new Error(`Existing manifest has problems: ${validation.problems.join("; ")}`);
  return data;
}

function pickIndices(raw, count) {
  const picks = String(raw ?? "").split(",").map((part) => part.trim()).filter(Boolean).map((part) => Number(part));
  if (!picks.length) throw new Error("--pick needs at least one 1-based result number, for example --pick 1,3.");
  for (const pick of picks) {
    if (!Number.isInteger(pick) || pick < 1 || pick > count) throw new Error(`--pick ${pick} is outside the available results (1 to ${count}).`);
  }
  return [...new Set(picks)];
}

async function cmdSearch({ positional, flags }) {
  const query = positional.join(" ").trim();
  if (!query) throw new Error(USAGE);
  const limit = flags.limit === undefined ? 8 : Number(flags.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("--limit must be an integer from 1 to 20.");
  const allowShareAlike = Boolean(flags["allow-share-alike"]);
  const result = await searchAssets(query, { limit, allowShareAlike });
  let recorded = null;
  if (flags.record) {
    if (!flags.pick) throw new Error("--record requires --pick <n>[,<n>].");
    const picks = pickIndices(flags.pick, result.count);
    const manifestPath = resolve(flags.record);
    let manifest = readManifest(manifestPath, allowShareAlike);
    const selected = picks.map((pick) => result.results[pick - 1]);
    for (const asset of selected) manifest = upsertAsset(manifest, asset, { allowShareAlike, date: todayIso() });
    mkdirSync(dirname(manifestPath), { recursive: true });
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    recorded = { manifest: manifestPath, picked: picks, assets: selected };
  }
  const payload = { ok: true, ...result, ...(recorded ? { recorded } : {}) };
  if (flags.json) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  console.log(`query: ${result.query}`);
  console.log(`licenses: ${result.filter.licenses.join(", ")}${allowShareAlike ? " (share-alike allowed)" : ""}`);
  console.log(result.count ? `${result.count} result${result.count === 1 ? "" : "s"}` : "No results passed the conservative license filter.");
  for (const [index, asset] of result.results.entries()) {
    console.log(formatAssetLine(asset, index));
    console.log(`   ${asset.url}`);
  }
  if (recorded) console.log(`recorded ${recorded.assets.length} asset${recorded.assets.length === 1 ? "" : "s"} in ${recorded.manifest}`);
}

function cmdVerify({ positional, flags }) {
  if (!positional[0]) throw new Error("Usage: node tools/assets.mjs verify <manifest.json> [--allow-share-alike] [--json]");
  const file = resolve(positional[0]);
  if (!existsSync(file)) throw new Error(`Manifest not found: ${file}`);
  let manifest;
  try { manifest = JSON.parse(readFileSync(file, "utf8")); }
  catch (error) { throw new Error(`Manifest is not valid JSON: ${error.message}`); }
  const allowShareAlike = Boolean(flags["allow-share-alike"]);
  const validation = validateManifest(manifest, { allowShareAlike });
  const payload = { ok: validation.ok, manifest: file, count: validation.count, allowShareAlike, licenses: allowedLicenseCodes(allowShareAlike), problems: validation.problems };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  else {
    console.log(file);
    console.log(validation.ok ? `ok: ${validation.count} asset${validation.count === 1 ? "" : "s"} recorded` : `${validation.problems.length} problem${validation.problems.length === 1 ? "" : "s"} found`);
    for (const problem of validation.problems) console.log(`  ${problem}`);
    console.log(validation.ok ? "Result: PASS" : "Result: FAIL");
  }
  if (!validation.ok) process.exitCode = 1;
}

export async function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.help || !positional[0]) { console.log(USAGE); return; }
  const [command, ...rest] = positional;
  const sub = { positional: rest, flags };
  if (command === "search") return cmdSearch(sub);
  if (command === "verify") return cmdVerify(sub);
  throw new Error(`Unknown command "${command}". Run: node tools/assets.mjs --help`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(`assets: ${error.message}`); process.exitCode = 1; });
}
