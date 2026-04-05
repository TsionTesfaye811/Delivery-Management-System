import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  try {
    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    if (!token) {
      return res.status(401).json({ message: "Missing Authorization token" });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "Server misconfigured (JWT_SECRET)" });
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const userId = Number(payload?.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({ message: "Invalid token" });
    }
    req.user = { id: userId, role: payload?.role };
    return next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

