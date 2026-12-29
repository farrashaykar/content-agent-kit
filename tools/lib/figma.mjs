// Figma frame spec validation and Plugin API script generation. Zero dependencies, no network.
// The generated script is meant for the official Figma MCP `use_figma` tool (after `create_new_file`)
// or another trusted Plugin API runner inside the user's own Figma account.

export const FIGMA_SPEC_SCHEMA = 1;
const TEXT_ALIGN = new Set(["LEFT", "CENTER", "RIGHT", "JUSTIFIED"]);

function parseHex(value) {
  const match = String(value ?? "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;
  const raw = match[1].length === 3 ? match[1].split("").map((char) => char + char).join("") : match[1];
  return `#${raw.toLowerCase()}`;
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function hexToRgb(hex) {
  const normalized = parseHex(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16) / 255,
    g: parseInt(normalized.slice(3, 5), 16) / 255,
    b: parseInt(normalized.slice(5, 7), 16) / 255,
  };
}

export function validateFrameSpec(spec) {
  const problems = [];
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return ["spec must be a JSON object"];
  if (spec.schema !== FIGMA_SPEC_SCHEMA) problems.push(`schema must be ${FIGMA_SPEC_SCHEMA}`);
  if (spec.name !== undefined && (typeof spec.name !== "string" || !spec.name.trim())) problems.push("name must be a non-empty string when present");
  if (!Array.isArray(spec.frames) || spec.frames.length === 0) return [...problems, "frames must be a non-empty array"];
  const frameNames = new Set();
  spec.frames.forEach((frame, frameIndex) => {
    const label = frame?.name ? `frame "${frame.name}"` : `frame #${frameIndex + 1}`;
    if (!frame || typeof frame !== "object" || Array.isArray(frame)) { problems.push(`${label} must be an object`); return; }
    if (typeof frame.name !== "string" || !frame.name.trim()) problems.push(`${label}: name must be a non-empty string`);
    else if (frameNames.has(frame.name.trim())) problems.push(`${label}: duplicate frame name`);
    else frameNames.add(frame.name.trim());
    for (const field of ["width", "height"]) {
      if (!isFiniteNumber(frame[field]) || frame[field] <= 0) problems.push(`${label}: ${field} must be a positive number`);
    }
    for (const field of ["x", "y"]) if (frame[field] !== undefined && !isFiniteNumber(frame[field])) problems.push(`${label}: ${field} must be a number`);
    if (frame.background !== undefined && !parseHex(frame.background)) problems.push(`${label}: background must be a #rgb or #rrggbb color`);
    if (!Array.isArray(frame.layers)) { problems.push(`${label}: layers must be an array`); return; }
    frame.layers.forEach((layer, layerIndex) => {
      const layerLabel = `${label} layer #${layerIndex + 1}`;
      if (!layer || typeof layer !== "object" || Array.isArray(layer)) { problems.push(`${layerLabel} must be an object`); return; }
      if (layer.name !== undefined && (typeof layer.name !== "string" || !layer.name.trim())) problems.push(`${layerLabel}: name must be a non-empty string when present`);
      if (!["text", "rect"].includes(layer.type)) { problems.push(`${layerLabel}: type must be text or rect`); return; }
      for (const field of ["x", "y"]) if (!isFiniteNumber(layer[field])) problems.push(`${layerLabel}: ${field} must be a number`);
      if (!isFiniteNumber(layer.width) || layer.width <= 0) problems.push(`${layerLabel}: width must be a positive number`);
      if (layer.type === "rect") {
        if (!isFiniteNumber(layer.height) || layer.height <= 0) problems.push(`${layerLabel}: height must be a positive number`);
        if (!parseHex(layer.fill)) problems.push(`${layerLabel}: fill must be a #rgb or #rrggbb color`);
        if (layer.radius !== undefined && (!isFiniteNumber(layer.radius) || layer.radius < 0)) problems.push(`${layerLabel}: radius must be a non-negative number`);
        if (layer.opacity !== undefined && (!isFiniteNumber(layer.opacity) || layer.opacity < 0 || layer.opacity > 1)) problems.push(`${layerLabel}: opacity must be between 0 and 1`);
      } else {
        if (typeof layer.text !== "string" || !layer.text.trim()) problems.push(`${layerLabel}: text must be a non-empty string`);
        if (layer.fontFamily !== undefined && (typeof layer.fontFamily !== "string" || !layer.fontFamily.trim())) problems.push(`${layerLabel}: fontFamily must be a non-empty string`);
        if (layer.fontStyle !== undefined && (typeof layer.fontStyle !== "string" || !layer.fontStyle.trim())) problems.push(`${layerLabel}: fontStyle must be a non-empty string`);
        if (layer.fontSize !== undefined && (!isFiniteNumber(layer.fontSize) || layer.fontSize <= 0)) problems.push(`${layerLabel}: fontSize must be a positive number`);
        if (layer.lineHeight !== undefined && (!isFiniteNumber(layer.lineHeight) || layer.lineHeight <= 0)) problems.push(`${layerLabel}: lineHeight must be a positive number`);
        if (layer.letterSpacing !== undefined && !isFiniteNumber(layer.letterSpacing)) problems.push(`${layerLabel}: letterSpacing must be a number`);
        if (layer.color !== undefined && !parseHex(layer.color)) problems.push(`${layerLabel}: color must be a #rgb or #rrggbb color`);
        if (layer.align !== undefined && !TEXT_ALIGN.has(String(layer.align).toUpperCase())) problems.push(`${layerLabel}: align must be LEFT, CENTER, RIGHT, or JUSTIFIED`);
      }
    });
  });
  return problems;
}

export function normalizeFrameSpec(spec) {
  let nextX = 0;
  const frames = spec.frames.map((frame, frameIndex) => {
    const width = frame.width;
    const height = frame.height;
    const x = frame.x ?? nextX;
    const y = frame.y ?? 0;
    nextX = x + width + 120;
    return {
      name: frame.name.trim(),
      width,
      height,
      x,
      y,
      background: parseHex(frame.background ?? "#ffffff"),
      layers: frame.layers.map((layer, layerIndex) => {
        if (layer.type === "rect") {
          return {
            type: "rect",
            name: (layer.name ?? `Rectangle ${layerIndex + 1}`).trim(),
            x: layer.x,
            y: layer.y,
            width: layer.width,
            height: layer.height,
            fill: parseHex(layer.fill),
            radius: layer.radius ?? 0,
            opacity: layer.opacity ?? 1,
          };
        }
        return {
          type: "text",
          name: (layer.name ?? `Text ${layerIndex + 1}`).trim(),
          x: layer.x,
          y: layer.y,
          width: layer.width,
          text: layer.text,
          fontFamily: (layer.fontFamily ?? "Inter").trim(),
          fontStyle: (layer.fontStyle ?? "Regular").trim(),
          fontSize: layer.fontSize ?? 24,
          lineHeight: layer.lineHeight ?? 1.3,
          letterSpacing: layer.letterSpacing ?? 0,
          align: String(layer.align ?? "LEFT").toUpperCase(),
          color: parseHex(layer.color ?? "#111111"),
        };
      }),
    };
  });
  return { schema: FIGMA_SPEC_SCHEMA, name: (spec.name ?? "content-agent-kit frames").trim(), frames };
}

export function figmaFontList(spec) {
  const normalized = normalizeFrameSpec(spec);
  const fonts = new Map();
  for (const frame of normalized.frames) {
    for (const layer of frame.layers) {
      if (layer.type !== "text") continue;
      const key = `${layer.fontFamily}|${layer.fontStyle}`;
      if (!fonts.has(key)) fonts.set(key, { family: layer.fontFamily, style: layer.fontStyle });
    }
  }
  return [...fonts.values()];
}

export function buildFigmaScript(spec) {
  const problems = validateFrameSpec(spec);
  if (problems.length) throw new Error(`Invalid Figma frame spec: ${problems.join("; ")}`);
  const normalized = normalizeFrameSpec(spec);
  const fonts = figmaFontList(normalized);
  const framesJson = JSON.stringify(normalized.frames);
  const pageNameJson = JSON.stringify(normalized.name);
  // The generated code has no imports and no network calls. It uses only the Figma Plugin API.
  const script = `(async () => {
  const frames = ${framesJson};
  const pageName = ${pageNameJson};
  const page = figma.currentPage;
  page.name = pageName;
  const notes = [];
  const fontCache = new Map();
  async function loadFont(family, style) {
    const key = family + "|" + style;
    if (fontCache.has(key)) return fontCache.get(key);
    try {
      await figma.loadFontAsync({ family, style });
      const font = { family, style };
      fontCache.set(key, font);
      return font;
    } catch (error) {
      const fallbackStyle = /bold/i.test(style) ? "Bold" : "Regular";
      const fallback = { family: "Inter", style: fallbackStyle };
      await figma.loadFontAsync(fallback);
      notes.push("Font " + family + " " + style + " unavailable; used Inter " + fallbackStyle);
      fontCache.set(key, fallback);
      return fallback;
    }
  }
  function paint(hex, opacity) {
    return {
      type: "SOLID",
      color: {
        r: parseInt(hex.slice(1, 3), 16) / 255,
        g: parseInt(hex.slice(3, 5), 16) / 255,
        b: parseInt(hex.slice(5, 7), 16) / 255
      },
      opacity: opacity === undefined ? 1 : opacity
    };
  }
  const created = [];
  for (const spec of frames) {
    const frame = figma.createFrame();
    frame.name = spec.name;
    frame.resize(spec.width, spec.height);
    frame.x = spec.x;
    frame.y = spec.y;
    frame.fills = [paint(spec.background, 1)];
    frame.clipsContent = true;
    page.appendChild(frame);
    for (const layer of spec.layers) {
      if (layer.type === "text") {
        const node = figma.createText();
        frame.appendChild(node);
        node.name = layer.name;
        const font = await loadFont(layer.fontFamily, layer.fontStyle);
        node.fontName = font;
        node.fontSize = layer.fontSize;
        node.textAutoResize = "HEIGHT";
        node.resize(layer.width, 10);
        node.characters = layer.text;
        node.lineHeight = { unit: "PERCENT", value: layer.lineHeight * 100 };
        if (layer.letterSpacing) node.letterSpacing = { unit: "PIXELS", value: layer.letterSpacing };
        node.textAlignHorizontal = layer.align;
        node.fills = [paint(layer.color, 1)];
        node.x = layer.x;
        node.y = layer.y;
      } else {
        const node = figma.createRectangle();
        frame.appendChild(node);
        node.name = layer.name;
        node.resize(layer.width, layer.height);
        node.x = layer.x;
        node.y = layer.y;
        node.fills = [paint(layer.fill, layer.opacity)];
        node.cornerRadius = layer.radius;
      }
    }
    created.push({ id: frame.id, name: frame.name });
  }
  return { frames: created, notes };
})()`;
  return { ok: true, name: normalized.name, frameCount: normalized.frames.length, fonts, script };
}
