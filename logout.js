const { clearCookie, json } = require("../../lib/auth-security");
module.exports = function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { message: "Method not allowed." });
  clearCookie(res, "mog_owner_session");
  return json(res, 200, { authenticated: false });
};
