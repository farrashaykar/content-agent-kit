import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { CHANNELS, CHANNEL_KEYS, FORMATS, FORMAT_KEYS, lintFormat, normalizeHeading, parseSections } from "../tools/lib/formats.mjs";
import { ROOT } from "../tools/lib/workspace.mjs";

const words = (count, word = "evidence") => Array.from({ length: count }, (_, index) => `${word}${index % 7 === 0 ? "." : ""}`).join(" ");
const sections = (pairs) => pairs.map(([heading, body]) => `## ${heading}\n\n${body}`).join("\n\n");

const VALID = {
  caption: "A concrete caption with enough characters to pass the minimum check.",
  thread: `Part one makes a specific point clearly.\n\n---\n\nPart two adds evidence that stands alone.\n\n---\n\nPart three gives the next step.`,
  newsletter: sections([["Subject", "Pump test results for March"], ["Preview", "What we measured and what remains open."], ["Body", words(180)]]),
  article: `# A title that states the finding\n\nOpening paragraph.\n\n## First finding\n\n${words(220)}\n\n## Second finding\n\n${words(220)}`,
  email: `Subject: A clear subject line for the update\n\n${words(40)}`,
  script: sections([["Hook", words(12)], ["Body", words(40)], ["CTA", words(8)]]),
  carousel: `A short first slide with one finding.\n\n---\n\n${words(16)}\n\n---\n\n${words(16)}`,
  report: `# The pump test cut failures from 9 to 2\n\n${sections([["Executive summary", words(30)], ["Findings", words(260)], ["Risks and limits", words(35)], ["Sources", "s1, session log, 7 March 2026."]])}`,
  "pitch-deck": Array.from({ length: 8 }, (_, index) => `## Slide ${index + 1}: Claim ${index + 1} is stated plainly\n\n${words(12)}`).join("\n\n---\n\n"),
  "one-pager": `# Fund the new compressor this quarter\n\n${sections([["Problem", words(40)], ["Proposal", words(60)], ["Evidence", words(40)], ["Next step", words(20)]])}`,
  proposal: `# Install a second packing bench by June\n\n${sections([["Summary", words(30)], ["Need", words(30)], ["Scope", words(140)], ["Timeline", words(25)], ["Budget", words(25)], ["Next step", words(15)]])}`,
  "policy-brief": `# Extend the library pilot for one year\n\n${sections([["Summary", words(30)], ["Problem", words(45)], ["Evidence", words(260)], ["Options", words(50)], ["Recommendation", words(35)], ["Sources", "s1, pilot report, 2026."]])}`,
  "landing-page": `# Book a repair bench this Saturday\n\n${sections([["Problem", words(45)], ["Offer", words(55)], ["Proof", words(45)], ["Objections", words(30)], ["Next step", words(20)]])}`,
  "product-page": `# Repair kit for community halls\n\n${sections([["Overview", words(35)], ["Features", words(55)], ["Proof", words(35)], ["Pricing", words(25)], ["Next step", words(20)]])}`,
  docs: `# Replace a repair stand clamp\n\n${sections([["Overview", words(30)], ["Steps", words(60)], ["Troubleshooting", words(30)], ["Limits", words(25)]])}`,
  "support-reply": `${sections([["Answer", words(20)], ["Reason", words(15)], ["Next step", words(10)]])}`,
};

const ID_VALID = {
  newsletter: sections([["Subjek", "Hasil uji pompa bulan Maret"], ["Pratinjau", "Apa yang diukur dan apa yang belum jelas."], ["Isi", words(180)]]),
  script: sections([["Pembuka", words(12)], ["Isi", words(40)], ["Penutup", words(8)]]),
  report: `# Uji pompa menurunkan kegagalan dari 9 menjadi 2\n\n${sections([["Ringkasan eksekutif", words(30)], ["Temuan", words(260)], ["Risiko dan batas", words(35)], ["Sumber", "s1, catatan sesi, 7 Maret 2026."]])}`,
  "one-pager": `# Setujui pengadaan kompresor kuartal ini\n\n${sections([["Masalah", words(40)], ["Usulan", words(60)], ["Bukti", words(40)], ["Langkah berikutnya", words(20)]])}`,
  proposal: `# Pasang meja pengemasan kedua sebelum Juni\n\n${sections([["Ringkasan", words(30)], ["Kebutuhan", words(30)], ["Lingkup", words(140)], ["Jadwal", words(25)], ["Anggaran", words(25)], ["Langkah berikutnya", words(15)]])}`,
  "policy-brief": `# Perpanjang uji coba perpustakaan selama satu tahun\n\n${sections([["Ringkasan", words(30)], ["Masalah", words(45)], ["Bukti", words(260)], ["Opsi", words(50)], ["Rekomendasi", words(35)], ["Sumber", "s1, laporan uji coba, 2026."]])}`,
  "landing-page": `# Pesan meja perbaikan Sabtu ini\n\n${sections([["Masalah", words(45)], ["Solusi", words(55)], ["Bukti", words(45)], ["Keberatan", words(30)], ["Langkah berikutnya", words(20)]])}`,
  "product-page": `# Kit perbaikan untuk balai warga\n\n${sections([["Ringkasan", words(35)], ["Fitur", words(55)], ["Bukti", words(35)], ["Harga", words(25)], ["Langkah berikutnya", words(20)]])}`,
  docs: `# Ganti penjepit meja perbaikan\n\n${sections([["Ringkasan", words(30)], ["Langkah", words(60)], ["Masalah umum", words(30)], ["Batasan", words(25)]])}`,
  "support-reply": `${sections([["Jawaban", words(20)], ["Alasan", words(15)], ["Langkah berikutnya", words(10)]])}`,
};

test("format and channel contracts load with unique keys", () => {
  assert.equal(FORMAT_KEYS.length, 16);
  assert.equal(CHANNEL_KEYS.length, 11);
  assert.equal(new Set(FORMAT_KEYS).size, FORMAT_KEYS.length);
  assert.equal(new Set(CHANNEL_KEYS).size, CHANNEL_KEYS.length);
  for (const [key, format] of Object.entries(FORMATS)) {
    assert.equal(format.template, `${key}.md`);
    assert.ok(["caption", "parts", "sections", "email", "document"].includes(format.linter), key);
  }
  for (const [key, channel] of Object.entries(CHANNELS)) {
    assert.ok(FORMAT_KEYS.includes(channel.default_format), key);
    for (const format of channel.supports) assert.ok(FORMAT_KEYS.includes(format), `${key}: ${format}`);
  }
});

test("English templates exist for every format and every required section alias set", () => {
  for (const key of FORMAT_KEYS) {
    const file = join(ROOT, "templates", "en", "formats", FORMATS[key].template);
    assert.ok(existsSync(file), key);
    const text = readFileSync(file, "utf8");
    const headings = new Set(parseSections(text).filter((section) => section.level === 2).map((section) => section.normalized));
    for (const spec of FORMATS[key].sections ?? []) assert.ok(spec.aliases.map(normalizeHeading).some((alias) => headings.has(alias)), `${key} template missing ${spec.key}`);
  }
});

test("Indonesian templates exist and cover every required section in Indonesian or accepted aliases", () => {
  for (const key of FORMAT_KEYS) {
    const file = join(ROOT, "templates", "id", "formats", FORMATS[key].template);
    assert.ok(existsSync(file), key);
    const text = readFileSync(file, "utf8");
    assert.ok(text.trim().length > 20, key);
    const headings = new Set(parseSections(text).filter((section) => section.level === 2).map((section) => section.normalized));
    for (const spec of FORMATS[key].sections ?? []) assert.ok(spec.aliases.map(normalizeHeading).some((alias) => headings.has(alias)), `${key} ID template missing ${spec.key}`);
  }
});

for (const [format, sample] of Object.entries(VALID)) test(`valid English ${format} sample passes`, () => {
  const result = lintFormat(format, sample);
  assert.deepEqual(result.errors, [], `${format}: ${JSON.stringify(result.errors)}`);
  assert.equal(result.ok, true);
});

for (const [format, sample] of Object.entries(ID_VALID)) test(`valid Indonesian ${format} headings pass`, () => {
  const result = lintFormat(format, sample);
  assert.deepEqual(result.errors, [], `${format}: ${JSON.stringify(result.errors)}`);
  assert.equal(result.ok, true);
});

test("caption rejects Markdown headings, too many hashtags, and empty text", () => {
  assert.ok(lintFormat("caption", "# Headline\n\nThis is not a plain caption.").errors.some((error) => error.code === "caption_has_markdown_heading"));
  assert.ok(lintFormat("caption", "A caption with too many tags. #one #two #three #four").errors.some((error) => error.code === "caption_hashtags"));
  assert.equal(lintFormat("caption", "").ok, false);
  assert.ok(lintFormat("caption", "Short").errors.some((error) => error.code === "caption_too_short"));
});

test("parts formats enforce part counts, character limits, headings, and slide word limits", () => {
  assert.ok(lintFormat("thread", "Only one part here.").errors.some((error) => error.code === "parts_count"));
  assert.ok(lintFormat("thread", `First part.\n\n---\n\n${"x".repeat(281)}`).errors.some((error) => error.code === "part_too_long"));
  assert.ok(lintFormat("thread", "First.\n\n---\n\n\n---\n\nThird.").errors.some((error) => error.code === "part_empty"));
  assert.ok(lintFormat("carousel", "One slide.\n\n---\n\nTwo slides.").errors.some((error) => error.code === "parts_count"));
  assert.ok(lintFormat("carousel", `${"a".repeat(201)}\n\n---\n\nSecond\n\n---\n\nThird`).errors.some((error) => error.code === "first_part_too_long"));
  assert.ok(lintFormat("pitch-deck", Array.from({ length: 8 }, () => "No heading here\n\nsome words follow").join("\n---\n")).errors.some((error) => error.code === "part_heading_missing"));
  const tooWordy = Array.from({ length: 8 }, (_, index) => `## Slide ${index + 1}: Claim\n\n${words(85)}`).join("\n---\n");
  assert.ok(lintFormat("pitch-deck", tooWordy).errors.some((error) => error.code === "part_too_wordy"));
});

test("sections formats enforce missing sections and limits", () => {
  assert.ok(lintFormat("newsletter", sections([["Preview", "A preview that is long enough."], ["Body", words(160)]])).errors.some((error) => error.code === "missing_subject"));
  assert.ok(lintFormat("newsletter", sections([["Subject", "x".repeat(71)], ["Preview", "A preview that is long enough."], ["Body", words(160)]])).errors.some((error) => error.code === "subject_too_long"));
  assert.ok(lintFormat("script", sections([["Hook", words(12)], ["Body", words(40)]])).errors.some((error) => error.code === "missing_cta"));
  assert.ok(lintFormat("script", sections([["Hook", words(50)], ["Body", words(40)], ["CTA", words(8)]])).errors.some((error) => error.code === "hook_too_long"));
  assert.ok(lintFormat("script", sections([["Hook", words(12)], ["Body", words(40)], ["CTA", words(8)]])).ok);
});

test("document formats enforce H1, word range, required sections, and section minimums", () => {
  assert.ok(lintFormat("article", "# Title\n\nToo short.\n\n## One\n\nText.\n\n## Two\n\nText.").errors.some((error) => error.code === "document_words"));
  assert.ok(lintFormat("article", "No title.\n\n## One\n\nText.\n\n## Two\n\nText.").errors.some((error) => error.code === "document_h1_missing"));
  const validArticle = VALID.article;
  assert.equal(lintFormat("article", validArticle.replace("## Second finding", "# Second title")).errors.some((error) => error.code === "document_h1_count"), true);
  assert.ok(lintFormat("report", `# Title\n\n${sections([["Executive summary", words(30)], ["Findings", words(260)], ["Sources", "s1."]])}`).errors.some((error) => error.code === "missing_risks"));
  assert.ok(lintFormat("one-pager", `# Title\n\n${sections([["Problem", words(40)], ["Proposal", words(60)], ["Next step", words(20)]])}`).errors.some((error) => error.code === "missing_evidence"));
  assert.ok(lintFormat("proposal", `# Title\n\n${sections([["Summary", words(30)], ["Need", words(30)], ["Scope", words(140)], ["Timeline", words(25)], ["Next step", words(15)]])}`).errors.some((error) => error.code === "missing_budget"));
  assert.ok(lintFormat("policy-brief", `# Title\n\n${sections([["Summary", words(30)], ["Problem", words(45)], ["Evidence", words(260)], ["Recommendation", words(35)], ["Sources", "s1."]])}`).errors.some((error) => error.code === "missing_options"));
});

test("email enforces subject line and body limits", () => {
  assert.ok(lintFormat("email", `Hello there,\n\n${words(40)}`).errors.some((error) => error.code === "email_subject_missing"));
  assert.ok(lintFormat("email", `Subject: Short\n\n# Heading\n\n${words(40)}`).errors.some((error) => error.code === "email_markdown_heading"));
  assert.ok(lintFormat("email", `Subjek: Subjek bahasa Indonesia yang jelas\n\n${words(40)}`).ok);
  assert.ok(lintFormat("email", "Subject: Tiny\n\nToo short.").errors.some((error) => error.code === "email_body_words"));
});

test("unknown format and channel names fail with a helpful message", () => {
  assert.throws(() => lintFormat("poem", "text"), /Unknown format/);
  assert.throws(() => lintFormat("caption", "A caption long enough to pass the check.", { channel: "nowhere" }), /Unknown channel/);
});
