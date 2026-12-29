// Analytics import and similar-post review helpers. Zero dependencies, no network, no scraping.
// Inputs are local aggregate exports only. Personal-data columns are rejected, never stored.

export const METRIC_FIELDS = ["impressions", "reach", "engagements", "likes", "comments", "shares", "saves", "clicks", "views", "watch_time_sec", "followers", "sample_size"];
export const PERFORMANCE_METRICS = METRIC_FIELDS.filter((field) => field !== "sample_size");
export const ALLOWED_COLUMNS = ["post_id", "platform", "format", "published_at", "collected_at", ...METRIC_FIELDS];
const ALLOWED = new Set(ALLOWED_COLUMNS);
const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function normalizeText(text) {
  return String(text ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

export function parseCsv(text) {
  const source = normalizeText(text);
  if (!source.trim()) throw new Error("Analytics input is empty.");
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (inQuotes) {
      if (char === "\"") {
        if (source[index + 1] === "\"") { field += "\""; index++; }
        else inQuotes = false;
      } else field += char;
      continue;
    }
    if (char === "\"") { inQuotes = true; continue; }
    if (char === ",") { row.push(field); field = ""; continue; }
    if (char === "\n") { row.push(field); rows.push(row); row = []; field = ""; continue; }
    field += char;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  if (inQuotes) throw new Error("CSV has an unclosed quoted field.");
  const nonEmpty = rows.filter((cells) => !(cells.length === 1 && cells[0].trim() === ""));
  if (nonEmpty.length === 0) throw new Error("Analytics CSV has no header row.");
  const headers = nonEmpty.shift().map((header) => header.trim().toLowerCase());
  const seen = new Set();
  headers.forEach((header) => {
    if (!header) throw new Error("Analytics CSV has an empty column name.");
    if (seen.has(header)) throw new Error(`Analytics CSV has a duplicate column: ${header}`);
    seen.add(header);
  });
  const records = nonEmpty.map((cells, index) => {
    if (cells.length !== headers.length) throw new Error(`CSV row ${index + 2} has ${cells.length} cells; expected ${headers.length}.`);
    return Object.fromEntries(headers.map((header, columnIndex) => [header, cells[columnIndex].trim()]));
  });
  return { headers, records };
}

function validDate(value) {
  return typeof value === "string" && ISO_DATE.test(value) && Number.isFinite(Date.parse(value));
}

export function normalizeAnalyticsRecords(records, { source = "" } = {}) {
  if (!Array.isArray(records)) throw new Error("Analytics records must be an array.");
  const problems = [];
  const warnings = [];
  const posts = [];
  const columnSet = new Set();
  records.forEach((raw, index) => {
    const label = `row ${index + 1}`;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) { problems.push(`${label}: must be an object`); return; }
    const row = {};
    for (const [key, value] of Object.entries(raw)) {
      const normalizedKey = String(key).trim().toLowerCase();
      if (!ALLOWED.has(normalizedKey)) { problems.push(`${label}: column "${key}" is not allowed. Use aggregate columns only and remove personal data before import.`); continue; }
      row[normalizedKey] = value;
      columnSet.add(normalizedKey);
    }
    for (const field of ["post_id", "platform", "format", "published_at", "collected_at"]) {
      if (row[field] !== undefined && typeof row[field] !== "number" && EMAIL_PATTERN.test(String(row[field]))) problems.push(`${label}: ${field} looks like an email address; remove personal data before import`);
    }
    const postId = typeof row.post_id === "string" ? row.post_id.trim() : "";
    if (!postId) problems.push(`${label}: post_id must be a non-empty string`);
    else if (EMAIL_PATTERN.test(postId)) problems.push(`${label}: post_id looks like an email address; remove personal data before import`);
    const platform = String(row.platform ?? "").trim().toLowerCase();
    const format = String(row.format ?? "").trim().toLowerCase();
    if (!platform) problems.push(`${label}: platform must be a non-empty string`);
    if (!format) problems.push(`${label}: format must be a non-empty string`);
    if (!validDate(row.published_at)) problems.push(`${label}: published_at must be an ISO date like 2026-12-01 or an ISO datetime`);
    if (row.collected_at !== undefined && row.collected_at !== "" && !validDate(row.collected_at)) problems.push(`${label}: collected_at must be an ISO date or datetime when present`);
    const metrics = {};
    let performanceMetricSeen = false;
    for (const field of METRIC_FIELDS) {
      const rawValue = row[field];
      if (rawValue === undefined || rawValue === null || rawValue === "") continue;
      const number = Number(rawValue);
      if (!Number.isFinite(number) || number < 0) { problems.push(`${label}: ${field} must be a non-negative number`); continue; }
      metrics[field] = number;
      if (PERFORMANCE_METRICS.includes(field)) performanceMetricSeen = true;
    }
    if (!performanceMetricSeen) problems.push(`${label}: add at least one aggregate metric such as impressions, reach, engagements, or clicks`);
    if (!postId || !platform || !format) return;
    if (metrics.sample_size !== undefined && metrics.sample_size < 30) {
      warnings.push({ row: index + 1, post_id: postId, rule: "small_sample", message: `sample_size ${metrics.sample_size} is below 30; treat this row as a clue, not proof.` });
    }
    posts.push({ post_id: postId, platform, format, published_at: row.published_at, collected_at: row.collected_at || null, metrics });
  });
  if (problems.length) throw new Error(`Analytics import rejected: ${problems.join("; ")}`);
  if (posts.length === 0) throw new Error("Analytics import has no valid rows.");
  const columns = ALLOWED_COLUMNS.filter((column) => columnSet.has(column));
  return { schema: 1, source, columns, rowCount: records.length, posts, warnings };
}

export function importAnalytics({ text, file = "", format = "" } = {}) {
  const source = normalizeText(text);
  if (!source.trim()) throw new Error("Analytics input is empty.");
  const kind = format || (/\.json$/i.test(file) ? "json" : /^\s*[\[{]/.test(source) ? "json" : "csv");
  if (kind === "json") {
    let data;
    try { data = JSON.parse(source); }
    catch (error) { throw new Error(`Analytics JSON is invalid: ${error.message}`); }
    const records = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : null;
    if (!records) throw new Error("Analytics JSON must be an array of rows or an object with a posts array.");
    return normalizeAnalyticsRecords(records, { source: file });
  }
  const { headers, records } = parseCsv(source);
  const unknown = headers.filter((header) => !ALLOWED.has(header));
  if (unknown.length) throw new Error(`Analytics import rejected: column${unknown.length === 1 ? "" : "s"} not allowed: ${unknown.join(", ")}. Use aggregate columns only and remove personal data before import.`);
  return normalizeAnalyticsRecords(records, { source: file });
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function round(value, digits = 4) {
  return value === null ? null : Number(value.toFixed(digits));
}

export function reviewAnalytics(dataset, { minSample = 30, minGroupPosts = 5 } = {}) {
  if (!dataset || !Array.isArray(dataset.posts) || dataset.posts.length === 0) throw new Error("Analytics dataset has no posts.");
  const groups = new Map();
  for (const post of dataset.posts) {
    const key = `${post.platform}|${post.format}`;
    if (!groups.has(key)) groups.set(key, { platform: post.platform, format: post.format, posts: [] });
    groups.get(key).posts.push(post);
  }
  const summarized = [];
  for (const group of [...groups.values()].sort((a, b) => a.platform.localeCompare(b.platform) || a.format.localeCompare(b.format))) {
    const rows = group.posts.map((post) => {
      const metrics = post.metrics ?? {};
      const reach = typeof metrics.reach === "number" && metrics.reach > 0 ? metrics.reach : null;
      const impressions = typeof metrics.impressions === "number" && metrics.impressions > 0 ? metrics.impressions : null;
      const denominator = reach ?? impressions;
      const denominatorSource = reach !== null ? "reach" : impressions !== null ? "impressions" : null;
      const engagements = typeof metrics.engagements === "number" ? metrics.engagements : null;
      const rate = denominator !== null && engagements !== null ? engagements / denominator : null;
      const sampleSize = typeof metrics.sample_size === "number" ? metrics.sample_size : null;
      const smallSample = sampleSize !== null && sampleSize < minSample;
      return {
        post_id: post.post_id,
        published_at: post.published_at,
        engagements,
        denominator,
        denominatorSource,
        engagementRate: round(rate),
        sampleSize,
        smallSample,
        vsGroupMedian: null,
      };
    });
    const medianRate = median(rows.map((row) => row.engagementRate).filter((rate) => rate !== null));
    for (const row of rows) row.vsGroupMedian = row.engagementRate !== null && medianRate !== null ? round(row.engagementRate - medianRate) : null;
    const clueOnly = rows.length < minGroupPosts || rows.some((row) => row.smallSample);
    const reasons = [];
    if (rows.length < minGroupPosts) reasons.push(`only ${rows.length} comparable post${rows.length === 1 ? "" : "s"}; fewer than ${minGroupPosts}`);
    if (rows.some((row) => row.smallSample)) reasons.push(`sample_size below ${minSample} on ${rows.filter((row) => row.smallSample).length} post${rows.filter((row) => row.smallSample).length === 1 ? "" : "s"}`);
    if (rows.every((row) => row.engagementRate === null)) reasons.push("no reach or impressions denominator");
    summarized.push({
      platform: group.platform,
      format: group.format,
      postCount: rows.length,
      clueOnly,
      clueReasons: reasons,
      medianEngagementRate: round(medianRate),
      posts: rows,
    });
  }
  return {
    ok: true,
    source: dataset.source ?? "",
    postCount: dataset.posts.length,
    thresholds: { minSample, minGroupPosts },
    note: `Compare similar posts only. A group with fewer than ${minGroupPosts} posts or a row with sample_size below ${minSample} is a clue, not proof.`,
    groups: summarized,
  };
}

function percent(rate) {
  return rate === null ? "n/a" : `${(rate * 100).toFixed(2)}%`;
}

export function formatAnalyticsReview(review, format = "markdown") {
  if (format === "text") {
    const lines = [`Performance review: ${review.postCount} post(s)`];
    if (review.source) lines.push(`Source: ${review.source}`);
    lines.push(review.note);
    for (const group of review.groups) {
      lines.push(`\n[${group.platform} / ${group.format}] posts=${group.postCount} median=${percent(group.medianEngagementRate)}${group.clueOnly ? " (clue only)" : ""}`);
      if (group.clueReasons.length) lines.push(`  clue: ${group.clueReasons.join("; ")}`);
      for (const post of group.posts) lines.push(`  ${post.post_id} | published ${post.published_at} | rate ${percent(post.engagementRate)} | engagements ${post.engagements ?? "n/a"} / ${post.denominatorSource ?? "denominator"} ${post.denominator ?? "n/a"} | sample ${post.sampleSize ?? "n/a"}${post.smallSample ? " (small)" : ""}`);
    }
    return `${lines.join("\n")}\n`;
  }
  if (format !== "markdown") throw new Error(`Unknown review format: ${format}. Use markdown or text.`);
  const lines = [`# Performance review`, ""];
  if (review.source) lines.push(`Source: ${review.source}`, "");
  lines.push(review.note, "");
  for (const group of review.groups) {
    lines.push(`## ${group.platform} / ${group.format} (${group.postCount} post${group.postCount === 1 ? "" : "s"})`, "");
    lines.push(`Group median engagement rate: ${percent(group.medianEngagementRate)}${group.clueOnly ? " (clue only)" : ""}.`, "");
    if (group.clueReasons.length) lines.push(`Clue reason: ${group.clueReasons.join("; ")}.`, "");
    lines.push("| Post | Published | Engagement rate | Engagements | Denominator | Sample size | vs median |", "|---|---|---:|---:|---|---:|---:|");
    for (const post of group.posts) {
      const denominator = post.denominator === null ? "n/a" : `${post.denominator} ${post.denominatorSource}`;
      lines.push(`| ${post.post_id} | ${post.published_at} | ${percent(post.engagementRate)} | ${post.engagements ?? "n/a"} | ${denominator} | ${post.sampleSize ?? "n/a"}${post.smallSample ? " (small)" : ""} | ${post.vsGroupMedian === null ? "n/a" : percent(post.vsGroupMedian)} |`);
    }
    lines.push("");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}
