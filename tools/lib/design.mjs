// Static design lint helpers for HTML and embedded CSS. Zero dependencies.
// This is separate from not-just-x: it checks visual/accessibility habits, not prose style.

const NAMED_COLORS = {
  black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255],
  yellow: [255, 255, 0], orange: [255, 165, 0], purple: [128, 0, 128], gray: [128, 128, 128], grey: [128, 128, 128],
  silver: [192, 192, 192], maroon: [128, 0, 0], olive: [128, 128, 0], lime: [0, 255, 0], aqua: [0, 255, 255],
  teal: [0, 128, 128], navy: [0, 0, 128], fuchsia: [255, 0, 255], transparent: [0, 0, 0, 0],
};

const DEFAULT_FONTS = new Set([
  "serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded",
  "-apple-system", "blinkmacsystemfont", "inter", "roboto", "arial", "helvetica", "helvetica neue", "segoe ui", "san francisco",
  "liberation sans", "liberation serif", "dejavu sans", "noto sans", "noto serif", "times", "times new roman", "georgia", "verdana", "tahoma",
]);

const VOID_ELEMENTS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const DECORATIVE_CLASS = /(?:^|[-_])(?:blob|glow|sparkle|sparkles|orb|confetti|decor|decoration|shape)(?:$|[-_\d])/i;

export function parseColor(value) {
  const text = String(value ?? "").trim().toLowerCase();
  if (!text) return null;
  if (NAMED_COLORS[text]) {
    const [r, g, b, a = 1] = NAMED_COLORS[text];
    return { r, g, b, a };
  }
  const hex = text.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    const raw = hex[1];
    if (![3, 4, 6, 8].includes(raw.length)) return null;
    const parts = raw.length <= 4 ? raw.split("").map((char) => char + char) : raw.match(/../g);
    const [r, g, b, a = "ff"] = parts;
    return { r: parseInt(r, 16), g: parseInt(g, 16), b: parseInt(b, 16), a: parseInt(a, 16) / 255 };
  }
  const rgb = text.match(/^rgba?\((.*)\)$/i);
  if (!rgb) return null;
  const inner = rgb[1].trim();
  let parts;
  if (inner.includes(",")) parts = inner.split(",").map((part) => part.trim());
  else parts = inner.replace(/\//g, " ").split(/\s+/).filter(Boolean);
  if (parts.length < 3) return null;
  const channel = (part) => {
    if (part.endsWith("%")) return Math.round((parseFloat(part) / 100) * 255);
    return Math.round(parseFloat(part));
  };
  const [r, g, b] = parts.slice(0, 3).map(channel);
  const alpha = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
  if ([r, g, b, alpha].some((number) => !Number.isFinite(number))) return null;
  return { r: clamp(r), g: clamp(g), b: clamp(b), a: clamp(alpha, 0, 1) };
}

function clamp(value, min = 0, max = 255) {
  return Math.min(max, Math.max(min, value));
}

function blend(top, bottom) {
  const alpha = top.a + bottom.a * (1 - top.a);
  if (alpha === 0) return { r: 255, g: 255, b: 255, a: 1 };
  return {
    r: Math.round((top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / alpha),
    g: Math.round((top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / alpha),
    b: Math.round((top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / alpha),
    a: alpha,
  };
}

function luminance({ r, g, b }) {
  const channel = (value) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground, background) {
  const fg = typeof foreground === "string" ? parseColor(foreground) : foreground;
  const bg = typeof background === "string" ? parseColor(background) : background;
  if (!fg || !bg) return null;
  const solidBg = bg.a < 1 ? blend(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
  const solidFg = fg.a < 1 ? blend(fg, solidBg) : fg;
  const a = luminance(solidFg);
  const b = luminance(solidBg);
  return { ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), foreground: solidFg, background: solidBg };
}

function parsePx(value) {
  const match = String(value ?? "").trim().toLowerCase().match(/^(-?\d*\.?\d+)(px|rem|em)?$/);
  if (!match) return null;
  const number = parseFloat(match[1]);
  const unit = match[2] ?? "px";
  if (unit === "rem" || unit === "em") return number * 16;
  return number;
}

function extractBalanced(value, openIndex) {
  let depth = 0;
  for (let index = openIndex; index < value.length; index++) {
    if (value[index] === "(") depth++;
    else if (value[index] === ")") {
      depth--;
      if (depth === 0) return index;
    }
  }
  return value.length;
}

export function parseDeclarations(block) {
  const declarations = new Map();
  for (const part of String(block ?? "").split(";")) {
    const colon = part.indexOf(":");
    if (colon < 0) continue;
    const property = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).trim();
    if (property && value) declarations.set(property, value);
  }
  return declarations;
}

function stripComments(css) {
  return String(css).replace(/\/\*[\s\S]*?\*\//g, "");
}

export function extractCssRules(html) {
  const rules = [];
  for (const match of String(html ?? "").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const css = stripComments(match[1]);
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = rule[1].trim().replace(/\s+/g, " ");
      if (!selector || selector.startsWith("@") || /^(?:from|to|\d+%)$/i.test(selector)) continue;
      rules.push({ selector, declarations: parseDeclarations(rule[2]) });
    }
  }
  return rules;
}

function stripNonContent(html) {
  return String(html ?? "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
}

function parseAttributes(raw) {
  const attributes = {};
  for (const match of String(raw ?? "").matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attributes;
}

function elementSelector(tag, attributes) {
  const id = attributes.id ? `#${attributes.id}` : "";
  const classes = (attributes.class ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((name) => `.${name}`).join("");
  return `${tag}${id}${classes}`;
}

function gradientIn(value) {
  return /(?:repeating-)?(?:linear|radial|conic)-gradient\s*\(/i.test(String(value ?? ""));
}

function fontFamilies(value) {
  return String(value ?? "").split(",").map((part) => part.trim().replace(/^["']|["']$/g, "").trim().toLowerCase()).filter(Boolean);
}

function hasDistinctiveFont(value) {
  const text = String(value ?? "");
  if (/\bvar\(/i.test(text)) return true;
  const families = fontFamilies(text);
  return families.some((family) => family && !DEFAULT_FONTS.has(family) && !family.startsWith("ui-"));
}

function gridColumnCount(value) {
  const text = String(value ?? "").trim().toLowerCase();
  if (!text) return 0;
  const repeat = text.match(/^repeat\(\s*(\d+)\s*,/);
  if (repeat) return Number(repeat[1]) >= 3 ? Number(repeat[1]) : 0;
  if (/^repeat\(\s*auto-(?:fit|fill)\b/.test(text)) return 3;
  const tokens = [];
  let current = "";
  let depth = 0;
  for (const char of text) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (/\s/.test(char) && depth === 0) {
      if (current) tokens.push(current);
      current = "";
    } else current += char;
  }
  if (current) tokens.push(current);
  if (tokens.length < 3) return 0;
  const track = /^(?:\d*\.?\d+(?:fr|px|rem|em|%)|minmax\(.+\)|auto)$/i;
  return tokens.every((token) => track.test(token)) && tokens.some((token) => /fr$|^auto$|^minmax/.test(token)) ? tokens.length : 0;
}

function lengthTokens(value) {
  const cleaned = String(value ?? "").replace(/(?:rgba?|hsla?)\([^)]*\)/gi, "");
  return [...cleaned.matchAll(/(-?\d*\.?\d+)(px|rem|em)\b|\b0\b/gi)].map((match) => {
    if (match[0] === "0") return 0;
    const number = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    return unit === "px" ? number : number * 16;
  });
}

function shadowBlur(value) {
  const lengths = lengthTokens(value);
  return lengths.length >= 3 ? lengths[2] : 0;
}

function isInteractiveSelector(selector) {
  const text = String(selector ?? "");
  if (/\b(?:button|input|select|textarea)\b/i.test(text)) return true;
  if (/(?:^|[\s,>+~])a(?:$|[\s,.:#[>+~])/i.test(text)) return true;
  if (/\[role\s*=\s*["']?button/i.test(text)) return true;
  return /(?:^|[^a-z0-9_-])\.(?:btn|button|cta|nav-link|link-button|icon-button)(?![a-z0-9_-])/i.test(text);
}

function contrastFinding(selector, declarations, add) {
  const color = declarations.get("color");
  if (!color) return;
  const backgroundValue = declarations.get("background-color") ?? (declarations.get("background") && !gradientIn(declarations.get("background")) ? declarations.get("background") : null);
  // Only solid background values are checked statically; images and gradients are skipped.
  if (!backgroundValue) return;
  const fg = parseColor(color);
  const bg = parseColor(backgroundValue);
  if (!fg || !bg) return;
  const size = parsePx(declarations.get("font-size"));
  const weightValue = String(declarations.get("font-weight") ?? "").toLowerCase();
  const bold = weightValue === "bold" || weightValue === "bolder" || parseInt(weightValue, 10) >= 700;
  const large = size !== null && (size >= 24 || (size >= 18.66 && bold));
  const required = large ? 3 : 4.5;
  const result = contrastRatio(fg, bg);
  if (!result) return;
  const ratio = Number(result.ratio.toFixed(2));
  if (result.ratio + 0.005 < required) {
    add("design-contrast", "error", selector, "color", `${color} on ${backgroundValue}`, `contrast ${ratio}:1 is below ${required}:1 for ${large ? "large" : "normal"} text`);
  }
}

function lintDeclarations(selector, declarations, add) {
  for (const [property, value] of declarations) {
    if (gradientIn(value)) add("design-gradient", "warn", selector, property, value, "gradient fill; choose a deliberate solid or image treatment instead of a default gradient");
    if (property === "font-family" && !hasDistinctiveFont(value)) add("design-default-font", "warn", selector, property, value, "default font stack; name a deliberate typeface and keep fallbacks");
    if (property === "display" && /^(?:inline-)?grid$/i.test(value)) {
      const columns = declarations.get("grid-template-columns");
      const count = gridColumnCount(columns);
      if (count >= 3) add("design-card-grid", "warn", selector, property, `display:${value}; grid-template-columns:${columns}`, `${count}-column grid; check that this is not a default row of equal cards`);
    }
    if (property === "box-shadow" && shadowBlur(value) >= 32) add("design-decoration", "warn", selector, property, value, "large soft shadow; keep decoration deliberate and minimal");
    if (property === "text-shadow" && shadowBlur(value) >= 8) add("design-decoration", "warn", selector, property, value, "large text shadow; keep decoration deliberate and minimal");
    if ((property === "backdrop-filter" || property === "-webkit-backdrop-filter") && /blur\s*\(/i.test(value)) add("design-decoration", "warn", selector, property, value, "glass blur effect; keep decoration deliberate and minimal");
    if (isInteractiveSelector(selector) && ["width", "min-width", "height", "min-height"].includes(property)) {
      const px = parsePx(value);
      if (px !== null && px < 44) add("design-touch-target", "error", selector, property, value, `interactive target ${property} is ${px}px; minimum is 44px`);
    }
  }
  contrastFinding(selector, declarations, add);
}

function decorativeEmptyElement(tag, attributes, raw) {
  if (VOID_ELEMENTS.has(tag) || /\/>$/.test(raw)) return false;
  const label = `${attributes.class ?? ""} ${attributes.id ?? ""}`.trim();
  return label.length > 0 && DECORATIVE_CLASS.test(label);
}

export function lintDesign(html, { file = "" } = {}) {
  const findings = [];
  const seen = new Set();
  const add = (rule, severity, selector, property, value, message) => {
    const key = [rule, severity, selector, property, value, message].join("|");
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({ rule, severity, selector, property, value: String(value ?? "").slice(0, 160), message });
  };

  for (const { selector, declarations } of extractCssRules(html)) lintDeclarations(selector, declarations, add);

  const content = stripNonContent(html);
  for (const match of content.matchAll(/<([a-zA-Z][\w-]*)(\s[^>]*)?>/g)) {
    const tag = match[1].toLowerCase();
    const attributes = parseAttributes(match[2] ?? "");
    const selector = elementSelector(tag, attributes);
    if (attributes.style) lintDeclarations(selector, parseDeclarations(attributes.style), add);
  }

  for (const match of content.matchAll(/<([a-zA-Z][\w-]*)(\s[^>]*)?>\s*<\/\1\s*>/g)) {
    const tag = match[1].toLowerCase();
    const attributes = parseAttributes(match[2] ?? "");
    if (decorativeEmptyElement(tag, attributes, match[0])) {
      const selector = elementSelector(tag, attributes);
      add("design-decoration", "warn", selector, "element", attributes.class ?? attributes.id ?? "", "empty decorative element; remove it or make it carry content");
    }
  }

  findings.sort((a, b) => ["error", "warn"].indexOf(a.severity) - ["error", "warn"].indexOf(b.severity));
  const errorCount = findings.filter((finding) => finding.severity === "error").length;
  const warningCount = findings.length - errorCount;
  return { file, ok: errorCount === 0, errorCount, warningCount, findings };
}

export function formatDesignFindings(result) {
  const lines = [];
  lines.push(result.file || "design lint");
  if (result.errorCount) lines.push(`errors: ${result.errorCount}${result.warningCount ? `, warnings: ${result.warningCount}` : ""}`);
  else if (result.warningCount) lines.push(`warnings: ${result.warningCount}`);
  else lines.push("design: ok (0 errors, 0 warnings)");
  for (const finding of result.findings) {
    const where = finding.selector ? ` ${finding.selector}` : "";
    const property = finding.property ? ` [${finding.property}: ${finding.value}]` : "";
    lines.push(`  ${finding.severity} ${finding.rule}${where}${property}: ${finding.message}`);
  }
  return lines.join("\n");
}
