// Recording helpers: teleprompter text, duration estimate, and voice project manifest validation.
// Interfaces only: no recordings, voice models, or model weights are bundled or read by this module.
import { convertVoiceScript, parseVoiceScript } from "./voiceover.mjs";

const LANG_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const VOICE_MODES = ["licensed-api", "user-supplied-model", "human-recording"];
const AUDIO_EXTENSIONS = new Set([".wav", ".mp3", ".m4a", ".flac", ".ogg"]);

function safeRelativePath(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  const text = value.trim();
  if (text.includes("\0") || text.includes("://") || text.startsWith("/") || /^[A-Za-z]:[\\/]/.test(text) || text.startsWith("\\\\")) return false;
  const parts = text.split(/[\\/]+/);
  return !parts.some((part) => part === ".." || part === "") && !text.startsWith("data:");
}

function extname(value) {
  const clean = String(value).trim().replace(/[?#].*$/, "");
  const slash = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
  const dot = clean.lastIndexOf(".");
  return dot > slash ? clean.slice(dot).toLowerCase() : "";
}

export function teleprompterScript(text, { wpm = 145 } = {}) {
  if (!Number.isFinite(wpm) || wpm <= 0) throw new Error("wpm must be a positive number.");
  const converted = convertVoiceScript(text, "ssml");
  const ast = parseVoiceScript(text);
  const rendered = [];
  const visit = (nodes) => {
    for (const node of nodes) {
      if (node.type === "text") rendered.push(node.value.replace(/\r\n?/g, "\n"));
      else if (node.type === "pause") rendered.push("\n\n");
      else visit(node.children);
    }
  };
  visit(ast.children);
  const clean = rendered.join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const spokenSec = (converted.stats.words / wpm) * 60;
  const pauseSec = converted.stats.pauseMs / 1000;
  return {
    ok: true,
    text: clean ? `${clean}\n` : "",
    wpm,
    stats: {
      ...converted.stats,
      spokenSeconds: Number(spokenSec.toFixed(1)),
      pauseSeconds: Number(pauseSec.toFixed(1)),
      estimatedSeconds: Number((spokenSec + pauseSec).toFixed(1)),
    },
    note: "Estimated duration uses word count, pauses, and the chosen words per minute; measure real audio before claiming a duration.",
  };
}

function bcp47(value) {
  return typeof value === "string" && LANG_PATTERN.test(value);
}

export function validateVoiceProject(project) {
  const problems = [];
  if (!project || typeof project !== "object" || Array.isArray(project)) return ["project must be a JSON object"];
  if (project.schema !== 1) problems.push("schema must be 1");
  if (typeof project.project !== "string" || !project.project.trim()) problems.push("project must be a non-empty string");
  if (!bcp47(project.language)) problems.push("language must be a language code like en or id");
  if (!safeRelativePath(project.script)) problems.push("script must be a relative path without .. (for example templates/voiceover/example-script.md)");
  const voice = project.voice;
  if (!voice || typeof voice !== "object" || Array.isArray(voice)) problems.push("voice must be an object");
  else {
    if (!VOICE_MODES.includes(voice.mode)) problems.push(`voice.mode must be one of: ${VOICE_MODES.join(", ")}`);
    if (typeof voice.provider !== "string" || !voice.provider.trim()) problems.push("voice.provider must be a non-empty string");
    if (typeof voice.name !== "string" || !voice.name.trim()) problems.push("voice.name must be a non-empty string");
    if (voice.mode === "user-supplied-model") {
      if (typeof voice.model_ref !== "string" || !voice.model_ref.trim()) problems.push("voice.model_ref is required for a user-supplied-model");
      if (!(voice.consent === true || (typeof voice.consent === "string" && voice.consent.trim()))) problems.push("voice.consent is required for a user-supplied-model");
    }
  }
  const recordings = project.recordings === undefined ? [] : project.recordings;
  if (!Array.isArray(recordings)) problems.push("recordings must be an array");
  const recordingIds = new Set();
  if (Array.isArray(recordings)) {
    recordings.forEach((recording, index) => {
      const label = recording?.id ? `recording ${recording.id}` : `recording #${index + 1}`;
      if (!recording || typeof recording !== "object" || Array.isArray(recording)) { problems.push(`${label} must be an object`); return; }
      if (typeof recording.id !== "string" || !recording.id.trim()) problems.push(`${label}: id must be a non-empty string`);
      else if (recordingIds.has(recording.id)) problems.push(`${label}: duplicate id`);
      else recordingIds.add(recording.id);
      if (!safeRelativePath(recording.file)) problems.push(`${label}: file must be a relative path without ..`);
      else if (!AUDIO_EXTENSIONS.has(extname(recording.file))) problems.push(`${label}: file must reference an audio file (${[...AUDIO_EXTENSIONS].join(", ")}); keep the file outside the repository`);
      if (!Number.isFinite(recording.durationSec) || recording.durationSec <= 0) problems.push(`${label}: durationSec must be a positive number`);
      if (typeof recording.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(recording.date)) problems.push(`${label}: date must be YYYY-MM-DD`);
      if (typeof recording.speaker !== "string" || !recording.speaker.trim()) problems.push(`${label}: speaker must be a non-empty string`);
      if (recording.consent !== true) problems.push(`${label}: consent must be true before recording or training`);
    });
  }
  const training = project.training;
  if (!training || typeof training !== "object" || Array.isArray(training)) problems.push("training must be an object");
  else {
    if (typeof training.enabled !== "boolean") problems.push("training.enabled must be a boolean");
    if (training.enabled) {
      if (training.consent !== true) problems.push("training.consent must be true when training is enabled");
      if (voice?.mode !== "user-supplied-model") problems.push("voice.mode must be user-supplied-model when training is enabled");
      if (!Array.isArray(training.samples) || training.samples.length === 0) problems.push("training.samples must list at least one recording id when training is enabled");
      else {
        for (const sample of training.samples) {
          if (typeof sample !== "string" || !recordingIds.has(sample)) problems.push(`training.samples references unknown recording "${sample}"`);
        }
      }
      if (!safeRelativePath(training.output_model)) problems.push("training.output_model must be a relative model path when training is enabled; keep model weights outside the repository");
    }
  }
  return problems;
}
