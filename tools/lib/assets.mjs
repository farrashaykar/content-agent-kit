// Licensed asset search helpers and manifest validation. Zero dependencies.
// Uses the public Openverse API for search and keeps a conservative license allowlist.

export const OPENVERSE_ENDPOINT = "https://api.openverse.org/v1/images/";
export const BASE_LICENSE_CODES = ["cc0", "pdm", "by"];
export const SHARE_ALIKE_LICENSE_CODES = ["by-sa"];
const LICENSE_LABELS = {
  cc0: { label: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
  pdm: { label: "Public Domain Mark 1.0", url: "https://creativecommons.org/publicdomain/mark/1.0/" },
  by: { label: "CC BY", url: "https://creativecommons.org/licenses/by/" },
  "by-sa": { label: "CC BY-SA", url: "https://creativecommons.org/licenses/by-sa/" },
};
const ASSET_REQUIRED = ["id", "source", "author", "license", "license_code", "license_url", "url", "page_url", "date"];

export function todayIso(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function allowedLicenseCodes(allowShareAlike = false) {
  return [...BASE_LICENSE_CODES, ...(allowShareAlike ? SHARE_ALIKE_LICENSE_CODES : [])];
}

export function licenseInfo(code, version = "4.0") {
  const key = String(code ?? "").trim().toLowerCase();
  const info = LICENSE_LABELS[key];
  if (!info) return null;
  if (key === "by" || key === "by-sa") {
    const normalizedVersion = String(version ?? "4.0").trim() || "4.0";
    return { code: key, label: `${info.label} ${normalizedVersion}`, url: `${info.url}${normalizedVersion}/` };
  }
  return { code: key, label: info.label, url: info.url };
}

export function isConservativeLicense(code, { allowShareAlike = false } = {}) {
  return allowedLicenseCodes(allowShareAlike).includes(String(code ?? "").trim().toLowerCase());
}

function httpUrl(value) {
  try {
    const parsed = new URL(String(value ?? "").trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function buildSearchUrl(query, { limit = 8, endpoint = OPENVERSE_ENDPOINT } = {}) {
  const url = new URL(endpoint);
  const requestSize = Math.min(20, Math.max(limit * 3, 10));
  url.searchParams.set("q", String(query ?? "").trim());
  url.searchParams.set("page_size", String(requestSize));
  url.searchParams.set("mature", "false");
  return url.toString();
}

export function normalizeOpenverseItem(item, { query = "", date = todayIso(), allowShareAlike = false } = {}) {
  if (!item || typeof item !== "object") return null;
  const license = licenseInfo(item.license, item.license_version);
  if (!license || !isConservativeLicense(license.code, { allowShareAlike })) return null;
  const url = httpUrl(item.url);
  if (!url) return null;
  const pageUrl = httpUrl(item.foreign_landing_url) ?? url;
  const id = String(item.id ?? "").trim();
  if (!id) return null;
  const title = String(item.title ?? "").trim() || "Untitled";
  const author = String(item.creator ?? "").trim() || "Unknown";
  const source = String(item.source ?? item.provider ?? "openverse").trim() || "openverse";
  const licenseUrl = httpUrl(item.license_url) ?? license.url;
  const width = Number.isFinite(Number(item.width)) ? Number(item.width) : null;
  const height = Number.isFinite(Number(item.height)) ? Number(item.height) : null;
  return {
    id: `openverse-${id}`,
    provider: "openverse",
    source,
    title,
    author,
    license: license.label,
    license_code: license.code,
    license_url: licenseUrl,
    url,
    page_url: pageUrl,
    width,
    height,
    date,
    query: String(query ?? "").trim(),
  };
}

export async function searchAssets(query, {
  limit = 8,
  allowShareAlike = false,
  fetchImpl = globalThis.fetch,
  endpoint = OPENVERSE_ENDPOINT,
  timeoutMs = 20000,
  date = todayIso(),
} = {}) {
  const text = String(query ?? "").trim();
  if (!text) throw new Error("Search query is required.");
  if (typeof fetchImpl !== "function") throw new Error("No fetch implementation is available. Use Node 20 or newer.");
  const url = buildSearchUrl(text, { limit, endpoint });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetchImpl(url, {
      headers: { Accept: "application/json", "User-Agent": "content-agent-kit (https://github.com/farrashaykar/content-agent-kit)" },
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw new Error(`Openverse request timed out after ${timeoutMs}ms.`);
    throw new Error(`Openverse request failed: ${error.message}`);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new Error(`Openverse request failed: HTTP ${response.status}`);
  let data;
  try { data = await response.json(); }
  catch { throw new Error("Openverse returned invalid JSON."); }
  const raw = Array.isArray(data?.results) ? data.results : [];
  const seen = new Set();
  const results = [];
  for (const item of raw) {
    const normalized = normalizeOpenverseItem(item, { query: text, date, allowShareAlike });
    if (!normalized || seen.has(normalized.id)) continue;
    seen.add(normalized.id);
    results.push(normalized);
    if (results.length >= limit) break;
  }
  return {
    query: text,
    filter: { licenses: allowedLicenseCodes(allowShareAlike), allowShareAlike: Boolean(allowShareAlike) },
    endpoint,
    resultCount: Number.isFinite(Number(data?.result_count)) ? Number(data.result_count) : null,
    count: results.length,
    searchedAt: new Date().toISOString(),
    results,
  };
}

export function createManifest() {
  return { schema: 1, assets: [] };
}

export function validateAsset(asset, { allowShareAlike = false } = {}) {
  const problems = [];
  if (!asset || typeof asset !== "object" || Array.isArray(asset)) return ["asset must be an object"];
  for (const field of ASSET_REQUIRED) {
    if (typeof asset[field] !== "string" || !asset[field].trim()) problems.push(`missing field "${field}"`);
  }
  if (typeof asset.date === "string" && !/^\d{4}-\d{2}-\d{2}$/.test(asset.date)) problems.push(`date must be YYYY-MM-DD: ${asset.date}`);
  for (const field of ["url", "page_url", "license_url"]) {
    if (typeof asset[field] === "string" && asset[field].trim() && !httpUrl(asset[field])) problems.push(`${field} must be an http(s) URL`);
  }
  if (typeof asset.license_code === "string" && asset.license_code.trim()) {
    const code = asset.license_code.trim().toLowerCase();
    if (!isConservativeLicense(code, { allowShareAlike })) {
      const hint = SHARE_ALIKE_LICENSE_CODES.includes(code) ? " (use --allow-share-alike to accept CC BY-SA)" : "";
      problems.push(`license_code "${code}" is outside the conservative allowlist${hint}`);
    }
  }
  return problems;
}

export function validateManifest(manifest, { allowShareAlike = false } = {}) {
  const problems = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return { ok: false, count: 0, problems: ["manifest must be a JSON object"] };
  if (manifest.schema !== 1) problems.push("manifest schema must be 1");
  if (!Array.isArray(manifest.assets)) return { ok: false, count: 0, problems: [...problems, "manifest assets must be an array"] };
  const seen = new Set();
  manifest.assets.forEach((asset, index) => {
    const label = asset?.id ? `asset ${asset.id}` : `asset #${index + 1}`;
    for (const problem of validateAsset(asset, { allowShareAlike })) problems.push(`${label}: ${problem}`);
    if (asset?.id) {
      if (seen.has(asset.id)) problems.push(`${label}: duplicate id`);
      seen.add(asset.id);
    }
  });
  return { ok: problems.length === 0, count: manifest.assets.length, problems };
}

export function upsertAsset(manifest, asset, { allowShareAlike = false, date } = {}) {
  const base = manifest && typeof manifest === "object" && Array.isArray(manifest.assets) ? manifest : createManifest();
  const entry = { ...asset, ...(date ? { date } : {}) };
  const problems = validateAsset(entry, { allowShareAlike });
  if (problems.length) throw new Error(`Cannot record asset: ${problems.join("; ")}`);
  const assets = base.assets.slice();
  const index = assets.findIndex((item) => item.id === entry.id);
  if (index >= 0) assets[index] = entry;
  else assets.push(entry);
  return { schema: 1, assets };
}

export function formatAssetLine(asset, index) {
  const dimensions = asset.width && asset.height ? `, ${asset.width}x${asset.height}` : "";
  return `${index + 1}. ${asset.title} | ${asset.author} | ${asset.license} | ${asset.source}${dimensions}\n   ${asset.page_url}`;
}
