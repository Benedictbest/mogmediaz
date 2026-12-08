const { json, isOwnerSession } = require("../../lib/auth-security");
module.exports = function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { authenticated: false, message: "Method not allowed." });
  try { return json(res, 200, { authenticated: isOwnerSession(req) }); }
  catch (error) { console.error("MOG session check failed:", error.message); return json(res, 200, { authenticated: false }); }
};
