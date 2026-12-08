const { env, json, isOwnerSession } = require("../lib/auth-security");

const MAX_FILE_BYTES = 3 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 1 * 1024 * 1024;
function parseJson(text) {
  try { return JSON.parse(text); } catch (_) { return null; }
}
function clean(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}
function validHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch (_) { return ""; }
}
async function callAppsScript(payload) {
  const endpoint = env("MOG_PROJECTS_WEB_APP_URL");
  const response = await fetch(endpoint, {
    method: payload ? "POST" : "GET",
    redirect: "follow",
    headers: payload ? { "Content-Type": "text/plain;charset=utf-8" } : undefined,
    body: payload ? JSON.stringify({ ...payload, token: env("MOG_PROJECTS_WRITE_TOKEN") }) : undefined
  });
  const raw = await response.text();
  const result = parseJson(raw);
  if (!response.ok || !result || result.ok === false) {
    const message = result && result.message ? result.message : "The Google Sheets publishing service did not return a valid response.";
    throw new Error(message);
  }
  return result;
}

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    try {
      const result = await callAppsScript(null);
      const projects = Array.isArray(result) ? result : (Array.isArray(result.projects) ? result.projects : []);
      return json(res, 200, { projects });
    } catch (error) {
      console.error("MOG public projects could not be loaded:", error.message);
      return json(res, 502, { message: "Published projects are temporarily unavailable." });
    }
  }

  if (req.method !== "POST") return json(res, 405, { message: "Method not allowed." });
  try {
    if (!isOwnerSession(req)) return json(res, 401, { message: "Your administrator session has expired. Please sign in again." });

    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (body.action === "delete") {
      const id = clean(body.id, 100);
      if (!id) return json(res, 400, { message: "A project ID is required." });
      const result = await callAppsScript({ action: "delete", id });
      if (!result.deleted) throw new Error("The project could not be deleted.");
      return json(res, 200, { deleted: true, id });
    }
    const title = clean(body.title, 90);
    const category = clean(body.category, 40);
    const description = clean(body.description, 280);
    const date = clean(body.date, 20);
    const externalUrl = body.externalUrl ? validHttps(clean(body.externalUrl, 2000)) : "";
    const fileData = typeof body.fileData === "string" ? body.fileData : "";
    const fileName = clean(body.fileName, 120);
    const mimeType = clean(body.mimeType, 100);
    const thumbnailData = typeof body.thumbnailData === "string" ? body.thumbnailData : "";
    const thumbnailName = clean(body.thumbnailName, 120);
    const thumbnailMimeType = clean(body.thumbnailMimeType, 100);

    if (thumbnailData) {
      const thumbnailMatch = thumbnailData.match(/^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!thumbnailMatch) return json(res, 400, { message: "Thumbnail must be a JPG, PNG, GIF or WebP image." });
      if (Math.floor(thumbnailMatch[2].length * 3 / 4) > MAX_THUMBNAIL_BYTES) return json(res, 413, { message: "Thumbnail images must be 1 MB or smaller." });
    }

    if (!title || !category) return json(res, 400, { message: "Enter a project title and category." });
    if (body.externalUrl && !externalUrl) return json(res, 400, { message: "Enter a valid HTTPS project link." });
    if (externalUrl && fileData) return json(res, 400, { message: "Publish a file or an external link, not both at once." });
    if (!externalUrl && !fileData) return json(res, 400, { message: "Choose a media file or provide an external video link." });

    let mediaData = "";
    if (fileData) {
      const match = fileData.match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) return json(res, 400, { message: "The selected file could not be read. Please choose it again." });
      mediaData = match[2];
      const estimatedBytes = Math.floor(mediaData.length * 3 / 4);
      if (estimatedBytes > MAX_FILE_BYTES) return json(res, 413, { message: "Files must be 3 MB or smaller. For larger videos, paste a YouTube, Instagram, TikTok or Google Drive link." });
      if (!/^image\/(jpeg|png|gif|webp)|^video\/(mp4|webm|quicktime)$/.test(mimeType || match[1])) {
        return json(res, 400, { message: "This file type is not supported. Use JPG, PNG, GIF, WebP, MP4, WebM or MOV." });
      }
    }

    const result = await callAppsScript({
      action: "publish",
      title,
      category,
      description,
      date,
      externalUrl,
      fileData,
      fileName,
      mimeType,
      thumbnailData,
      thumbnailName,
      thumbnailMimeType
    });
    if (!result.project) throw new Error("The publishing service did not confirm the saved project.");
    return json(res, 200, { published: true, project: result.project });
  } catch (error) {
    console.error("MOG project publishing failed:", error.message);
    const message = /Missing required environment variable/.test(error.message)
      ? "Project publishing is not configured yet. Check the Vercel project environment variables."
      : (error.message || "The project could not be published.");
    return json(res, 502, { message });
  }
};

module.exports.config = { api: { bodyParser: { sizeLimit: "5.8mb" } } };
