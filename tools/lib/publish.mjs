// Draft-only publishing interfaces and per-post approval gate. Zero dependencies, no network.
// This module builds local draft payloads. It never authenticates, sends, schedules, or calls a platform API.
import { createHash } from "node:crypto";

export const PUBLISH_PLATFORMS = ["buffer", "newsletter", "cms", "youtube"];
const ACTIONS = ["draft", "schedule"];
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const SHA256 = /^[a-f0-9]{64}$/i;

function safeRelativePath(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  const text = value.trim();
  if (text.includes("\0") || text.includes("://") || text.startsWith("/") || /^[A-Za-z]:[\\/]/.test(text) || text.startsWith("\\\\")) return false;
  return !text.split(/[\\/]+/).some((part) => part === ".." || part === "");
}

function validIso(value) {
  return typeof value === "string" && ISO_DATETIME.test(value) && Number.isFinite(Date.parse(value));
}

export function contentSha256(text) {
  return createHash("sha256").update(String(text ?? ""), "utf8").digest("hex");
}

function validPostId(value) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value);
}

function platformMetadataProblems(post) {
  const problems = [];
  const metadata = post.metadata;
  if (post.platform === "buffer") {
    if (metadata !== undefined && (typeof metadata !== "object" || metadata === null || Array.isArray(metadata))) problems.push("metadata must be an object when present");
  } else if (post.platform === "newsletter") {
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) problems.push("newsletter posts need metadata with subject");
    else if (typeof metadata.subject !== "string" || !metadata.subject.trim()) problems.push("newsletter metadata.subject must be a non-empty string");
  } else if (post.platform === "cms") {
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) problems.push("CMS posts need metadata with title");
    else {
      if (typeof metadata.title !== "string" || !metadata.title.trim()) problems.push("CMS metadata.title must be a non-empty string");
      if (metadata.format !== undefined && typeof metadata.format !== "string") problems.push("CMS metadata.format must be a string when present");
    }
  } else if (post.platform === "youtube") {
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) problems.push("YouTube posts need metadata with title");
    else {
      if (typeof metadata.title !== "string" || !metadata.title.trim()) problems.push("YouTube metadata.title must be a non-empty string");
      if (metadata.tags !== undefined && (!Array.isArray(metadata.tags) || metadata.tags.some((tag) => typeof tag !== "string"))) problems.push("YouTube metadata.tags must be an array of strings when present");
    }
  }
  return problems;
}

export function validatePublishPlan(plan, { content = {} } = {}) {
  const problems = [];
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) return ["publish plan must be a JSON object"];
  if (plan.schema !== 1) problems.push("schema must be 1");
  if (!Array.isArray(plan.posts) || plan.posts.length === 0) return [...problems, "posts must be a non-empty array"];
  const ids = new Set();
  plan.posts.forEach((post, index) => {
    const label = post?.id ? `post ${post.id}` : `post #${index + 1}`;
    if (!post || typeof post !== "object" || Array.isArray(post)) { problems.push(`${label} must be an object`); return; }
    if (!validPostId(post.id)) problems.push(`${label}: id must use letters, digits, dots, underscores, or hyphens`);
    else if (ids.has(post.id)) problems.push(`${label}: duplicate id`);
    else ids.add(post.id);
    if (!PUBLISH_PLATFORMS.includes(post.platform)) problems.push(`${label}: platform must be one of: ${PUBLISH_PLATFORMS.join(", ")}`);
    if (!ACTIONS.includes(post.action)) problems.push(`${label}: action must be draft or schedule`);
    if (!safeRelativePath(post.contentFile)) problems.push(`${label}: contentFile must be a relative path without ..`);
    for (const problem of platformMetadataProblems(post)) problems.push(`${label}: ${problem}`);
    const text = Object.prototype.hasOwnProperty.call(content, post.id) ? content[post.id] : undefined;
    if (safeRelativePath(post.contentFile) && typeof text !== "string") problems.push(`${label}: content file could not be read: ${post.contentFile}`);
    if (post.action === "schedule") {
      if (!validIso(post.scheduledAt)) problems.push(`${label}: scheduledAt must be an ISO datetime with timezone, such as 2026-12-30T09:00:00Z`);
      const approval = post.approval;
      if (!approval || typeof approval !== "object" || Array.isArray(approval)) {
        problems.push(`${label}: scheduling is blocked without explicit per-post approval`);
      } else {
        if (typeof approval.approved_by !== "string" || !approval.approved_by.trim()) problems.push(`${label}: approval.approved_by must name the human approver`);
        if (!validIso(approval.approved_at)) problems.push(`${label}: approval.approved_at must be an ISO datetime`);
        if (typeof approval.content_sha256 !== "string" || !SHA256.test(approval.content_sha256)) {
          problems.push(`${label}: approval.content_sha256 must be a SHA-256 hash of the exact content`);
        } else if (typeof text === "string" && approval.content_sha256.toLowerCase() !== contentSha256(text)) {
          problems.push(`${label}: approval hash does not match the current content; review the exact text again`);
        }
      }
    }
  });
  return problems;
}

export function approvePost(plan, { postId, by, at = new Date().toISOString(), content } = {}) {
  if (!plan || typeof plan !== "object" || !Array.isArray(plan.posts)) throw new Error("Invalid publish plan.");
  if (typeof by !== "string" || !by.trim()) throw new Error("Approval requires --by <human approver>.");
  if (!validIso(at)) throw new Error("Approval time must be an ISO datetime with timezone.");
  if (typeof content !== "string") throw new Error("Approval requires the exact content text.");
  const index = plan.posts.findIndex((post) => post?.id === postId);
  if (index < 0) throw new Error(`Unknown post id: ${postId}`);
  const approval = { approved_by: by.trim(), approved_at: at, content_sha256: contentSha256(content) };
  const posts = plan.posts.map((post, postIndex) => (postIndex === index ? { ...post, approval } : post));
  return { schema: plan.schema, ...(plan.name !== undefined ? { name: plan.name } : {}), posts };
}

export function buildDraftPayload(post, content, { scheduled = false } = {}) {
  const base = {
    post_id: post.id,
    platform: post.platform,
    action: post.action,
    status: "draft",
    delivery: "local_payload_only",
    content_sha256: contentSha256(content),
    source_file: post.contentFile,
    scheduled_at: scheduled ? post.scheduledAt : null,
    approval: scheduled ? post.approval : null,
  };
  const metadata = post.metadata ?? {};
  if (post.platform === "buffer") return { ...base, text: content, ...(metadata.channel ? { channel: metadata.channel } : {}) };
  if (post.platform === "newsletter") return { ...base, subject: metadata.subject, preview: metadata.preview ?? null, body: content };
  if (post.platform === "cms") return { ...base, title: metadata.title, format: metadata.format ?? "markdown", body: content };
  return { ...base, title: metadata.title, description: content, tags: metadata.tags ?? [], privacy_status: "private" };
}

export function buildDraftPayloads(plan, { content = {} } = {}) {
  const problems = validatePublishPlan(plan, { content });
  if (problems.length) throw new Error(`Publish plan is blocked: ${problems.join("; ")}`);
  return plan.posts.map((post) => buildDraftPayload(post, content[post.id], { scheduled: post.action === "schedule" }));
}
