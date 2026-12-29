// Neutral voiceover tag schema and converters. Zero dependencies, no bundled voices or models.
// Neutral tags: [pause 0.5s], [emphasis]...[/emphasis], [spell]...[/spell], [lang id]...[/lang], [slow]...[/slow], [fast]...[/fast].

const INLINE_TAGS = new Set(["emphasis", "spell", "lang", "slow", "fast"]);
const LANG_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

function escapeXmlText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeXmlAttr(value) {
  return escapeXmlText(value).replace(/"/g, "&quot;");
}

function parsePauseMs(args, raw) {
  const match = String(args ?? "").trim().match(/^(\d+(?:\.\d+)?)\s*(ms|s)$/i);
  if (!match) throw new Error(`Invalid pause ${raw}; use [pause 0.5s] or [pause 500ms].`);
  const amount = Number(match[1]);
  const ms = Math.round(amount * (match[2].toLowerCase() === "s" ? 1000 : 1));
  if (ms < 50 || ms > 30000) throw new Error(`Pause ${raw} is outside the 50ms to 30000ms range.`);
  return ms;
}

function positionOf(source, index) {
  const before = source.slice(0, index);
  const line = before.split("\n").length;
  const column = index - before.lastIndexOf("\n");
  return `${line}:${column}`;
}

export function parseVoiceScript(text) {
  const source = String(text ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const root = { type: "root", children: [] };
  const stack = [root];
  const pushText = (value) => { if (value) stack[stack.length - 1].children.push({ type: "text", value }); };
  const tagPattern = /\[(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^\]]*)\]/g;
  let last = 0;
  for (let match = tagPattern.exec(source); match; match = tagPattern.exec(source)) {
    pushText(source.slice(last, match.index));
    last = tagPattern.lastIndex;
    const closing = match[1] === "/";
    const tag = match[2].toLowerCase();
    const args = match[3].trim();
    const where = positionOf(source, match.index);
    if (tag === "pause") {
      if (closing) throw new Error(`Closing [pause] is not valid at ${where}.`);
      stack[stack.length - 1].children.push({ type: "pause", ms: parsePauseMs(args, match[0]), raw: match[0] });
      continue;
    }
    if (!INLINE_TAGS.has(tag)) throw new Error(`Unsupported voice tag ${match[0]} at ${where}.`);
    if (closing) {
      if (args) throw new Error(`Closing tag [/${tag}] does not take arguments at ${where}.`);
      const top = stack[stack.length - 1];
      if (stack.length === 1 || top.tag !== tag) throw new Error(`Mismatched closing tag [/${tag}] at ${where}.`);
      stack.pop();
      continue;
    }
    if (tag === "lang") {
      if (!LANG_PATTERN.test(args)) throw new Error(`Invalid language code in ${match[0]} at ${where}; use a tag like [lang id] or [lang en-US].`);
    } else if (args) throw new Error(`Tag [${tag}] does not take arguments at ${where}.`);
    const node = { type: "inline", tag, children: [], ...(tag === "lang" ? { lang: args } : {}) };
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  }
  pushText(source.slice(last));
  if (stack.length > 1) throw new Error(`Unclosed voice tag [${stack[stack.length - 1].tag}].`);
  return root;
}

function textStats(ast) {
  const stats = { words: 0, characters: 0, pauses: 0, pauseMs: 0, inlineTags: { emphasis: 0, spell: 0, lang: 0, slow: 0, fast: 0 } };
  let wordText = "";
  const visit = (nodes) => {
    for (const node of nodes) {
      if (node.type === "text") {
        stats.characters += node.value.length;
        wordText += node.value;
      } else if (node.type === "pause") {
        stats.pauses += 1;
        stats.pauseMs += node.ms;
        wordText += " ";
      } else if (node.type === "inline") {
        stats.inlineTags[node.tag] += 1;
        visit(node.children);
      }
    }
  };
  visit(ast.children);
  stats.words = wordText.trim() ? wordText.trim().split(/\s+/).filter(Boolean).length : 0;
  return stats;
}

function renderSsml(nodes) {
  return nodes.map((node) => {
    if (node.type === "text") return escapeXmlText(node.value);
    if (node.type === "pause") return `<break time="${node.ms}ms"/>`;
    const inner = renderSsml(node.children);
    if (node.tag === "emphasis") return `<emphasis level="moderate">${inner}</emphasis>`;
    if (node.tag === "spell") return `<say-as interpret-as="characters">${inner}</say-as>`;
    if (node.tag === "lang") return `<lang xml:lang="${escapeXmlAttr(node.lang)}">${inner}</lang>`;
    if (node.tag === "slow") return `<prosody rate="slow">${inner}</prosody>`;
    if (node.tag === "fast") return `<prosody rate="fast">${inner}</prosody>`;
    return inner;
  }).join("");
}

function secondsLabel(ms) {
  return `${(ms / 1000).toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}s`;
}

function renderElevenlabs(nodes, ignored) {
  return nodes.map((node) => {
    if (node.type === "text") return node.value;
    if (node.type === "pause") return `<break time="${secondsLabel(node.ms)}" />`;
    ignored.add(node.tag);
    return renderElevenlabs(node.children, ignored);
  }).join("");
}

function renderPlain(nodes, ignored, breaks) {
  return nodes.map((node) => {
    if (node.type === "text") return node.value;
    if (node.type === "pause") return breaks ? "\n" : "";
    ignored.add(node.tag);
    return renderPlain(node.children, ignored, breaks);
  }).join("");
}

const ENGINE_LABELS = { ssml: "Generic SSML", azure: "Azure Speech SSML", elevenlabs: "ElevenLabs text with break tags", openai: "OpenAI TTS plain text" };

export function convertVoiceScript(text, engine = "ssml", { voice, locale = "en-US" } = {}) {
  const name = String(engine ?? "").toLowerCase();
  if (!ENGINE_LABELS[name]) throw new Error(`Unknown TTS engine "${engine}". Choose one of: ${Object.keys(ENGINE_LABELS).join(", ")}.`);
  const ast = parseVoiceScript(text);
  const stats = textStats(ast);
  const warnings = [];
  let output;
  let usedVoice = null;
  let usedLocale = null;
  if (name === "ssml") {
    output = `<speak>${renderSsml(ast.children)}</speak>`;
  } else if (name === "azure") {
    if (typeof voice !== "string" || !voice.trim()) throw new Error("Azure conversion requires --voice <name> (a voice from your own Azure Speech account).");
    if (!LANG_PATTERN.test(String(locale ?? ""))) throw new Error(`Invalid --locale "${locale}"; use a tag like en-US or id-ID.`);
    usedVoice = voice.trim();
    usedLocale = locale;
    output = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${escapeXmlAttr(usedLocale)}"><voice name="${escapeXmlAttr(usedVoice)}">${renderSsml(ast.children)}</voice></speak>`;
  } else if (name === "elevenlabs") {
    const ignored = new Set();
    output = renderElevenlabs(ast.children, ignored);
    if (ignored.size) warnings.push(`ElevenLabs output unwraps inline tags: ${[...ignored].sort().join(", ")}. Check delivery and pacing in your own model.`);
    if (stats.pauses) warnings.push("Break tag support depends on the ElevenLabs model and voice settings; check the rendered audio.");
  } else {
    const ignored = new Set();
    output = renderPlain(ast.children, ignored, true);
    if (ignored.size) warnings.push(`OpenAI TTS reads plain text; inline tags were unwrapped: ${[...ignored].sort().join(", ")}.`);
    if (stats.pauses) warnings.push("OpenAI TTS has no pause tag; pauses were converted to line breaks.");
  }
  return { ok: true, engine: name, engineLabel: ENGINE_LABELS[name], output, ...(usedVoice ? { voice: usedVoice, locale: usedLocale } : {}), warnings, stats };
}

export function voiceEngines() {
  return Object.entries(ENGINE_LABELS).map(([id, label]) => ({ id, label }));
}
