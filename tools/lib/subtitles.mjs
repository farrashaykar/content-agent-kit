// Zero-dependency SRT/WebVTT parsing, conversion, and reading-speed checks.

export const DEFAULT_SUBTITLE_LIMITS = {
  maxLines: 2,
  maxLineChars: 42,
  maxCps: 17,
  minDurationSec: 1,
};

function normalizeText(text) {
  return String(text ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

function parseTimestamp(value, label = "timestamp") {
  const match = String(value ?? "").trim().match(/^(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})$/);
  if (!match) throw new Error(`Invalid ${label}: ${value}`);
  const hours = match[1] === undefined ? 0 : Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const milliseconds = Number(match[4]);
  if (minutes > 59 || seconds > 59) throw new Error(`Invalid ${label}: ${value}`);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + milliseconds;
}

function timestamp(ms, { separator = ",", hours = true } = {}) {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3600000);
  const m = Math.floor((total % 3600000) / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  const hh = String(h).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  const mmm = String(millis).padStart(3, "0");
  return hours ? `${hh}:${mm}:${ss}${separator}${mmm}` : `${mm}:${ss}${separator}${mmm}`;
}

function cueLines(block) {
  return block.split("\n").map((line) => line.replace(/\s+$/, "")).filter((line, index, all) => !(index === all.length - 1 && line === ""));
}

export function parseSrt(text) {
  const blocks = normalizeText(text).trim().split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const cues = [];
  for (const block of blocks) {
    const lines = cueLines(block);
    let cursor = 0;
    if (/^\d+$/.test(lines[0]) && lines.length > 1) cursor = 1;
    const timing = lines[cursor]?.match(/^(.+?)\s*-->\s*(.+?)$/);
    if (!timing) throw new Error(`Invalid SRT timing line: ${lines[cursor] ?? "(missing)"}`);
    const startMs = parseTimestamp(timing[1], "SRT start time");
    const endMs = parseTimestamp(timing[2].trim().split(/\s+/)[0], "SRT end time");
    const cueText = lines.slice(cursor + 1).join("\n");
    cues.push({ index: cues.length + 1, startMs, endMs, text: cueText, lines: cueText ? cueText.split("\n") : [] });
  }
  return cues;
}

export function parseVtt(text) {
  const normalized = normalizeText(text).trim();
  if (!/^WEBVTT(?:\s|$)/.test(normalized)) throw new Error("WebVTT must start with WEBVTT");
  const blocks = normalized.split(/\n{2,}/).slice(1).map((block) => block.trim()).filter(Boolean);
  const cues = [];
  for (const block of blocks) {
    if (/^(?:NOTE|STYLE|REGION)\b/.test(block)) continue;
    const lines = cueLines(block);
    let cursor = 0;
    if (!lines[0].includes("-->")) cursor = 1;
    const timing = lines[cursor]?.match(/^(.+?)\s*-->\s*(\S+)(?:\s+(.*))?$/);
    if (!timing) throw new Error(`Invalid WebVTT timing line: ${lines[cursor] ?? "(missing)"}`);
    const startMs = parseTimestamp(timing[1], "WebVTT start time");
    const endMs = parseTimestamp(timing[2], "WebVTT end time");
    const settings = (timing[3] ?? "").trim();
    const cueText = lines.slice(cursor + 1).join("\n");
    cues.push({ index: cues.length + 1, startMs, endMs, text: cueText, lines: cueText ? cueText.split("\n") : [], ...(settings ? { settings } : {}) });
  }
  return cues;
}

export function detectFormat(text, file = "") {
  const lower = String(file ?? "").toLowerCase();
  if (lower.endsWith(".vtt")) return "vtt";
  if (lower.endsWith(".srt")) return "srt";
  const normalized = normalizeText(text).trimStart();
  if (/^WEBVTT(?:\s|$)/.test(normalized)) return "vtt";
  if (/\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[,.]\d{3}/.test(normalized)) return "srt";
  throw new Error("Could not detect subtitle format. Use a .srt or .vtt extension.");
}

export function parseSubtitles(text, format) {
  const name = String(format ?? "").toLowerCase();
  if (name === "srt") return parseSrt(text);
  if (name === "vtt") return parseVtt(text);
  throw new Error(`Unknown subtitle format: ${format}`);
}

export function formatSrt(cues) {
  return `${cues.map((cue, index) => `${index + 1}\n${timestamp(cue.startMs, { separator: "," })} --> ${timestamp(cue.endMs, { separator: "," })}\n${cue.lines?.length ? cue.lines.join("\n") : cue.text ?? ""}`).join("\n\n")}\n`;
}

export function formatVtt(cues) {
  const blocks = cues.map((cue, index) => {
    const settings = cue.settings ? ` ${cue.settings}` : "";
    return `${index + 1}\n${timestamp(cue.startMs, { separator: ".", hours: true })} --> ${timestamp(cue.endMs, { separator: ".", hours: true })}${settings}\n${cue.lines?.length ? cue.lines.join("\n") : cue.text ?? ""}`;
  });
  return `WEBVTT\n\n${blocks.join("\n\n")}\n`;
}

function stripTags(value) {
  return String(value ?? "").replace(/<\/?[^>]+>/g, "").replace(/\{\\[^}]+\}/g, "");
}

function codepointLength(value) {
  return [...value].length;
}

const UNIT_START = /^(?:%|‰|kg|g|mg|km|m|cm|mm|ml|l|juta|miliar|triliun|ribu|persen|orang|tahun|bulan|minggu|hari|jam|menit|detik|million|billion|trillion|thousand|percent|people|tons?|tonnes?|kilograms?|grams?|kilometers?|meters?|miles?|years?|months?|weeks?|days?|hours?|minutes?|seconds?|dollars?|euros?)\b/i;

export function checkSubtitles(cues, { maxLines = DEFAULT_SUBTITLE_LIMITS.maxLines, maxLineChars = DEFAULT_SUBTITLE_LIMITS.maxLineChars, maxCps = DEFAULT_SUBTITLE_LIMITS.maxCps, minDurationSec = DEFAULT_SUBTITLE_LIMITS.minDurationSec } = {}) {
  const findings = [];
  const add = (rule, severity, cue, message) => findings.push({ rule, severity, index: cue?.index ?? null, startMs: cue?.startMs ?? null, endMs: cue?.endMs ?? null, message });
  if (!cues.length) add("empty", "error", null, "No subtitle cues found.");
  let previous = null;
  for (const cue of cues) {
    const label = `Cue ${cue.index}`;
    const start = timestamp(cue.startMs, { separator: "." });
    const end = timestamp(cue.endMs, { separator: "." });
    if (!(cue.endMs > cue.startMs)) add("timing_order", "error", cue, `${label}: end time ${end} must be after start time ${start}.`);
    const durationMs = Math.max(0, cue.endMs - cue.startMs);
    if (durationMs > 0 && durationMs < minDurationSec * 1000) add("min_duration", "error", cue, `${label}: lasts ${(durationMs / 1000).toFixed(2)}s; minimum is ${minDurationSec}s.`);
    if (previous && cue.startMs < previous.endMs) add("overlap", "error", cue, `${label}: starts at ${start}, before cue ${previous.index} ends at ${timestamp(previous.endMs, { separator: "." })}.`);
    if (!(cue.startMs >= 0)) add("negative_time", "error", cue, `${label}: start time must not be negative.`);
    const lines = (cue.lines?.length ? cue.lines : String(cue.text ?? "").split("\n"));
    if (lines.length > maxLines) add("max_lines", "error", cue, `${label}: has ${lines.length} lines; maximum is ${maxLines}.`);
    const visibleText = stripTags(lines.join(" ")).replace(/\s+/g, " ").trim();
    if (!visibleText) add("empty_text", "error", cue, `${label}: text is empty.`);
    for (const [lineIndex, line] of lines.entries()) {
      const length = codepointLength(stripTags(line).trim());
      if (length > maxLineChars) add("max_line_chars", "error", cue, `${label} line ${lineIndex + 1}: ${length} characters; maximum is ${maxLineChars}.`);
    }
    if (lines.length > 1) {
      for (let lineIndex = 0; lineIndex < lines.length - 1; lineIndex++) {
        const first = stripTags(lines[lineIndex]).trim();
        const second = stripTags(lines[lineIndex + 1]).trim();
        if (/(?:\d|[$€£¥])\s*$/.test(first) && UNIT_START.test(second)) add("number_unit_split", "warn", cue, `${label}: line ${lineIndex + 1} ends with a number and line ${lineIndex + 2} starts with its unit.`);
      }
    }
    if (durationMs > 0 && visibleText) {
      const chars = codepointLength(visibleText);
      const cps = chars / (durationMs / 1000);
      if (cps > maxCps + 0.005) add("reading_speed", "error", cue, `${label}: ${cps.toFixed(1)} characters per second (${chars} chars in ${(durationMs / 1000).toFixed(2)}s); maximum is ${maxCps}.`);
    }
    previous = !previous || cue.endMs >= previous.endMs ? cue : previous;
  }
  for (let index = 1; index < cues.length; index++) {
    if (cues[index].startMs < cues[index - 1].startMs) add("cue_order", "error", cues[index], `Cue ${cues[index].index}: starts before the previous cue.`);
  }
  const stats = summarizeSubtitles(cues);
  return { ok: !findings.some((finding) => finding.severity === "error"), thresholds: { maxLines, maxLineChars, maxCps, minDurationSec }, stats, findings };
}

export function summarizeSubtitles(cues) {
  let maxLinesSeen = 0;
  let maxLineCharsSeen = 0;
  let maxCpsSeen = 0;
  let totalChars = 0;
  let totalWords = 0;
  let totalDurationMs = 0;
  for (const cue of cues) {
    const lines = cue.lines?.length ? cue.lines : String(cue.text ?? "").split("\n");
    maxLinesSeen = Math.max(maxLinesSeen, lines.length);
    for (const line of lines) {
      maxLineCharsSeen = Math.max(maxLineCharsSeen, codepointLength(stripTags(line).trim()));
      totalWords += stripTags(line).trim().split(/\s+/).filter(Boolean).length;
    }
    const text = stripTags(lines.join(" ")).replace(/\s+/g, " ").trim();
    totalChars += codepointLength(text);
    const durationMs = Math.max(0, cue.endMs - cue.startMs);
    totalDurationMs += durationMs;
    if (durationMs > 0 && text) maxCpsSeen = Math.max(maxCpsSeen, codepointLength(text) / (durationMs / 1000));
  }
  return {
    cues: cues.length,
    maxLinesSeen,
    maxLineCharsSeen,
    maxCps: Number(maxCpsSeen.toFixed(2)),
    totalChars,
    totalWords,
    totalDurationMs,
    lastEndMs: cues.length ? Math.max(...cues.map((cue) => cue.endMs)) : 0,
  };
}

export function convertSubtitles(text, from, to) {
  const cues = parseSubtitles(text, from);
  const output = to === "srt" ? formatSrt(cues) : to === "vtt" ? formatVtt(cues) : null;
  if (output === null) throw new Error(`Unknown target format: ${to}`);
  return { cues, output };
}
