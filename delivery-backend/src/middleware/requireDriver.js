export function requireDriver(req, res, next) {
  if (!req.user?.id) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (req.user?.role !== "driver") {
    return res.status(403).json({ message: "Driver access required" });
  }
  return next();
}

