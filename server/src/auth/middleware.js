const { verifyAccessToken } = require("./jwt");

function getTokenFromRequest(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice("Bearer ".length);
  if (req.cookies && req.cookies.access_token) return req.cookies.access_token;
  return null;
}

function requireAuth(req, res, next) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return res.status(401).json({ message: "Unauthorized" });
    const payload = verifyAccessToken(token);
    req.auth = payload;
    return next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
}

function requireAdmin(req, res, next) {
  return requireAuth(req, res, () => {
    if (req.auth?.role !== "admin") return res.status(403).json({ message: "Forbidden" });
    return next();
  });
}

function requireExaminer(req, res, next) {
  return requireAuth(req, res, () => {
    if (req.auth?.role !== "examiner" && req.auth?.role !== "admin") {
      return res.status(403).json({ message: "Forbidden" });
    }
    return next();
  });
}

module.exports = { requireAuth, requireAdmin, requireExaminer };


