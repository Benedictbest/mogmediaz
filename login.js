const crypto = require("node:crypto");
const { env, safeEqual, makeToken, setCookie, json } = require("../../lib/auth-security");

// Best-effort per-instance throttling. For strict distributed limits, add a shared KV store.
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;
function getClientKey(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || String(req.headers["x-real-ip"] || "unknown");
}
function reject(res, status, message) { return json(res, status, { authenticated: false, message }); }
module.exports = function handler(req, res) {
  if (req.method !== "POST") return reject(res, 405, "Method not allowed.");
  const key = getClientKey(req);
  const now = Date.now();
  const current = attempts.get(key);
  if (current && current.resetAt > now && current.count >= MAX_ATTEMPTS) {
    return reject(res, 429, "Too many login attempts. Wait 15 minutes and try again.");
  }
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (email.length > 254 || password.length > 256) return reject(res, 400, "Invalid login details.");

    const expectedEmail = env("OWNER_EMAIL").trim().toLowerCase();
    const expectedPassword = env("OWNER_PASSWORD");
    if (expectedPassword.length < 16) throw new Error("OWNER_PASSWORD must contain at least 16 characters.");
    const emailOk = safeEqual(email, expectedEmail);
    const passwordOk = safeEqual(password, expectedPassword);
    if (!emailOk || !passwordOk) {
      const next = current && current.resetAt > now ? current : { count: 0, resetAt: now + WINDOW_MS };
      next.count += 1;
      attempts.set(key, next);
      // Periodically clear expired entries so the function instance does not grow indefinitely.
      for (const [entryKey, entry] of attempts) if (entry.resetAt <= now) attempts.delete(entryKey);
      return reject(res, 401, "The email or password is incorrect.");
    }

    attempts.delete(key);
    const session = makeToken({ email: expectedEmail, exp: now + 8 * 60 * 60 * 1000 }, env("OWNER_SESSION_SECRET"));
    setCookie(res, "mog_owner_session", session, 8 * 60 * 60);
    return json(res, 200, { authenticated: true });
  } catch (error) {
    console.error("MOG admin password login configuration error:", error.message);
    return reject(res, 500, "Admin login is not configured correctly. Check the Vercel environment variables.");
  }
};
