import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../config/db.js";
import {
  createResetToken,
  hashToken,
  normalizeEmail,
  validateEmail,
  validateName,
  validatePassword,
} from "../lib/validation.js";

const router = express.Router();

function signToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error("Missing JWT_SECRET in environment");
  }

  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function shouldReturnResetToken() {
  // Without SMTP configured, return the token so local/dev reset still works.
  if (process.env.SMTP_HOST) return false;
  if (process.env.PASSWORD_RESET_RETURN_TOKEN === "0") return false;
  return true;
}

router.post("/register", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");
    // Public self-signup is customer-only. Drivers/admins are created by an admin.
    const role = "customer";

    const nameErr = validateName(name);
    if (nameErr) return res.status(400).json({ message: nameErr });
    const emailErr = validateEmail(email);
    if (emailErr) return res.status(400).json({ message: emailErr });
    const passwordErr = validatePassword(password);
    if (passwordErr) return res.status(400).json({ message: passwordErr });

    const [existing] = await db.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
      [name, email, password_hash, role]
    );

    const user = { id: result.insertId, name, email, role };
    const token = signToken(user);

    return res.status(201).json({ user, token });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
});

router.post("/login", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");

    const emailErr = validateEmail(email);
    if (emailErr) return res.status(400).json({ message: emailErr });
    if (!password) return res.status(400).json({ message: "Password is required." });

    const [rows] = await db.query(
      "SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const row = rows[0];
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = { id: row.id, name: row.name, email: row.email, role: row.role };
    const token = signToken(user);

    return res.json({ user, token });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
});

/**
 * Request a password reset.
 * Always returns a generic success message (no email enumeration).
 * When SMTP is not configured, also returns resetToken so the UI can complete the flow locally.
 */
router.post("/forgot-password", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const emailErr = validateEmail(email);
    if (emailErr) return res.status(400).json({ message: emailErr });

    const generic = {
      message: "If that email is registered, you can continue and set a new password.",
    };

    const [rows] = await db.query("SELECT id, email FROM users WHERE email = ? LIMIT 1", [email]);
    if (rows.length === 0) {
      return res.json(generic);
    }

    const user = rows[0];
    const rawToken = createResetToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.query("DELETE FROM password_resets WHERE user_id = ?", [user.id]);
    await db.query(
      "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
      [user.id, tokenHash, expiresAt]
    );

    const webOrigin = (process.env.CLIENT_WEB_ORIGIN || "http://localhost:5173").replace(/\/$/, "");
    const resetUrl = `${webOrigin}/reset-password?token=${encodeURIComponent(rawToken)}`;
    console.log(`[password-reset] ${user.email} → ${resetUrl}`);

    if (shouldReturnResetToken()) {
      return res.json({
        ...generic,
        resetToken: rawToken,
        resetUrl,
        delivery: "link",
      });
    }

    // Placeholder for future SMTP: token is stored; do not return it.
    return res.json({ ...generic, delivery: "email" });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const rawToken = String(req.body?.token || "").trim();
    const password = String(req.body?.password || "");

    if (!rawToken || rawToken.length < 32) {
      return res.status(400).json({ message: "Reset link is invalid or incomplete." });
    }
    const passwordErr = validatePassword(password);
    if (passwordErr) return res.status(400).json({ message: passwordErr });

    const tokenHash = hashToken(rawToken);
    const [rows] = await db.query(
      `SELECT id, user_id, expires_at, used_at
       FROM password_resets
       WHERE token_hash = ?
       LIMIT 1`,
      [tokenHash]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: "Reset link is invalid or has already been used." });
    }

    const row = rows[0];
    if (row.used_at) {
      return res.status(400).json({ message: "Reset link has already been used." });
    }
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ message: "Reset link has expired. Request a new one." });
    }

    const password_hash = await bcrypt.hash(password, 10);
    await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, row.user_id]);
    await db.query("UPDATE password_resets SET used_at = CURRENT_TIMESTAMP WHERE id = ?", [row.id]);
    await db.query("DELETE FROM password_resets WHERE user_id = ? AND id <> ?", [row.user_id, row.id]);

    return res.json({ message: "Password updated. You can sign in with your new password." });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
});

export default router;
