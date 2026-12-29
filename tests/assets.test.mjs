import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { allowedLicenseCodes, buildSearchUrl, createManifest, licenseInfo, normalizeOpenverseItem, searchAssets, upsertAsset, validateAsset, validateManifest } from "../tools/lib/assets.mjs";

const ROOT = join(import.meta.dirname, "..");
const sample = [
  { id: "a1", title: "Seed swap table", creator: "A. Rivera", license: "by", license_version: "4.0", license_url: "https://creativecommons.org/licenses/by/4.0/", url: "https://example.org/seed.jpg", foreign_landing_url: "https://example.org/seed", provider: "flickr", source: "flickr", width: 1200, height: 800 },
  { id: "a2", title: "Garden tools", creator: "", license: "cc0", license_version: "1.0", url: "https://example.org/tools.png", foreign_landing_url: "https://example.org/tools", provider: "stocksnap", source: "stocksnap", width: 800, height: 600 },
  { id: "a3", title: "Share alike bench", creator: "B. Chen", license: "by-sa", license_version: "4.0", url: "https://example.org/sa.jpg", foreign_landing_url: "https://example.org/sa", source: "wikimedia", width: 640, height: 480 },
  { id: "a4", title: "Noncommercial poster", creator: "C. Doe", license: "by-nc", license_version: "4.0", url: "https://example.org/nc.jpg", foreign_landing_url: "https://example.org/nc", source: "flickr" },
  { id: "a5", title: "No derivatives photo", creator: "D. E", license: "by-nd", license_version: "4.0", url: "https://example.org/nd.jpg", foreign_landing_url: "https://example.org/nd", source: "flickr" },
  { id: "a6", title: "Broken URL", creator: "E", license: "by", license_version: "4.0", url: "javascript:alert(1)", foreign_landing_url: "https://example.org/broken", source: "flickr" },
  { id: "a7", title: "Missing license", creator: "F", url: "https://example.org/none.jpg", foreign_landing_url: "https://example.org/none", source: "flickr" },
];

test("license allowlist is conservative by default and only widens with share-alike", () => {
  assert.deepEqual(allowedLicenseCodes(false), ["cc0", "pdm", "by"]);
  assert.deepEqual(allowedLicenseCodes(true), ["cc0", "pdm", "by", "by-sa"]);
  assert.deepEqual(licenseInfo("by", "4.0"), { code: "by", label: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" });
  assert.deepEqual(licenseInfo("cc0", "1.0"), { code: "cc0", label: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" });
  assert.equal(licenseInfo("by-nc"), null);
  assert.equal(normalizeOpenverseItem(sample[0], { query: "seed swap", date: "2026-12-29" }).author, "A. Rivera");
  assert.equal(normalizeOpenverseItem(sample[1], { query: "seed swap", date: "2026-12-29" }).author, "Unknown");
  assert.equal(normalizeOpenverseItem(sample[2], {}), null);
  assert.equal(normalizeOpenverseItem(sample[2], { allowShareAlike: true }).license, "CC BY-SA 4.0");
  assert.equal(normalizeOpenverseItem(sample[3], {}), null);
  assert.equal(normalizeOpenverseItem(sample[4], {}), null);
  assert.equal(normalizeOpenverseItem(sample[5], {}), null);
  assert.equal(normalizeOpenverseItem(sample[6], {}), null);
});

test("search builds a bounded request and filters results through the allowlist", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, async json() { return { result_count: 100, results: sample }; } };
  };
  const result = await searchAssets("seed swap", { limit: 8, fetchImpl, date: "2026-12-29" });
  assert.equal(result.count, 2);
  assert.deepEqual(result.results.map((item) => item.id), ["openverse-a1", "openverse-a2"]);
  assert.equal(result.results[0].date, "2026-12-29");
  assert.equal(result.results[0].query, "seed swap");
  assert.equal(result.results[0].page_url, "https://example.org/seed");
  assert.equal(result.results[0].license, "CC BY 4.0");
  const sent = new URL(calls[0].url);
  assert.equal(sent.hostname, "api.openverse.org");
  assert.equal(sent.searchParams.get("q"), "seed swap");
  assert.equal(sent.searchParams.get("page_size"), "20");
  assert.equal(sent.searchParams.get("mature"), "false");
  assert.equal(calls[0].init.headers.Accept, "application/json");
  assert.match(calls[0].init.headers["User-Agent"], /content-agent-kit/);
  const limited = await searchAssets("seed swap", { limit: 1, fetchImpl, date: "2026-12-29" });
  assert.equal(limited.count, 1);
  const wider = await searchAssets("seed swap", { limit: 8, allowShareAlike: true, fetchImpl, date: "2026-12-29" });
  assert.deepEqual(wider.results.map((item) => item.id), ["openverse-a1", "openverse-a2", "openverse-a3"]);
  const url = new URL(buildSearchUrl("x", { limit: 2 }));
  assert.equal(url.searchParams.get("page_size"), "10");
});

test("search surfaces HTTP and network failures with clear messages", async () => {
  await assert.rejects(() => searchAssets("x", { fetchImpl: async () => ({ ok: false, status: 503 }) }), /HTTP 503/);
  await assert.rejects(() => searchAssets("", { fetchImpl: async () => ({ ok: true }) }), /query is required/);
  await assert.rejects(() => searchAssets("x", { fetchImpl: async () => { throw new Error("offline"); } }), /offline/);
});

test("manifest recording keeps required attribution fields, deduplicates ids, and rejects unsafe entries", () => {
  const asset = normalizeOpenverseItem(sample[0], { query: "seed swap", date: "2026-12-29" });
  let manifest = createManifest();
  manifest = upsertAsset(manifest, asset, { allowShareAlike: false, date: "2026-12-29" });
  assert.equal(manifest.assets.length, 1);
  assert.deepEqual(validateManifest(manifest), { ok: true, count: 1, problems: [] });
  manifest = upsertAsset(manifest, { ...asset, title: "Updated title" }, { date: "2026-12-29" });
  assert.equal(manifest.assets.length, 1);
  assert.equal(manifest.assets[0].title, "Updated title");
  assert.ok(validateAsset({ ...asset, author: "" }).some((problem) => /author/.test(problem)));
  assert.ok(validateAsset({ ...asset, date: "29-12-2026" }).some((problem) => /date must be/.test(problem)));
  assert.ok(validateAsset({ ...asset, url: "ftp://example.org/a.jpg" }).some((problem) => /http\(s\) URL/.test(problem)));
  const shareAlike = normalizeOpenverseItem(sample[2], { allowShareAlike: true });
  assert.ok(validateAsset(shareAlike).some((problem) => /--allow-share-alike/.test(problem)));
  assert.deepEqual(validateAsset(shareAlike, { allowShareAlike: true }), []);
  const badLicense = { ...asset, license_code: "by-nc" };
  assert.ok(validateAsset(badLicense).some((problem) => /conservative allowlist/.test(problem)));
  const duplicated = { schema: 1, assets: [asset, asset] };
  assert.ok(validateManifest(duplicated).problems.some((problem) => /duplicate id/.test(problem)));
  assert.throws(() => upsertAsset(createManifest(), { ...asset, license_code: "by-nd" }), /conservative allowlist/);
});

test("assets CLI verifies manifests and honors the share-alike flag", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-assets-test-"));
  try {
    const asset = normalizeOpenverseItem(sample[0], { query: "seed swap", date: "2026-12-29" });
    const manifest = { schema: 1, assets: [asset] };
    const file = join(dir, "assets.json");
    writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    const okRun = spawnSync(process.execPath, [join(ROOT, "tools", "assets.mjs"), "verify", file, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(okRun.status, 0, okRun.stderr);
    const okJson = JSON.parse(okRun.stdout);
    assert.equal(okJson.ok, true);
    assert.equal(okJson.count, 1);
    const shareAlike = normalizeOpenverseItem(sample[2], { allowShareAlike: true });
    writeFileSync(file, `${JSON.stringify({ schema: 1, assets: [asset, shareAlike] }, null, 2)}\n`);
    const strictRun = spawnSync(process.execPath, [join(ROOT, "tools", "assets.mjs"), "verify", file], { cwd: ROOT, encoding: "utf8" });
    assert.equal(strictRun.status, 1);
    assert.match(strictRun.stdout, /allow-share-alike/);
    const widerRun = spawnSync(process.execPath, [join(ROOT, "tools", "assets.mjs"), "verify", file, "--allow-share-alike", "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(widerRun.status, 0, widerRun.stderr);
    assert.equal(JSON.parse(widerRun.stdout).count, 2);
    assert.equal(readFileSync(file, "utf8").includes("Share alike bench"), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
