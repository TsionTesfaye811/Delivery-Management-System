import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import bcrypt from "bcryptjs";
import db from "../config/db.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { normalizeEmail, validateEmail, validateName, validatePassword } from "../lib/validation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, "../../uploads");

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
    } catch {
      /* ignore */
    }
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safe = ext && /^\.(jpe?g|png|gif|webp|avif)$/i.test(ext) ? ext : ".jpg";
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 12)}${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(jpeg|png|gif|webp|avif)$/i.test(file.mimetype);
    if (ok) cb(null, true);
    else cb(new Error("Only JPEG, PNG, GIF, WebP, or AVIF images are allowed"));
  },
});

const router = express.Router();
const ORDER_STATUSES = new Set(["pending", "accepted", "preparing", "delivering", "completed", "cancelled"]);
const USER_ROLES = new Set(["customer", "driver", "admin"]);
/** Roles an admin may create via the staff invite form (not public self-signup). */
const STAFF_CREATE_ROLES = new Set(["driver", "admin"]);
const VENUE_KINDS = new Set(["restaurant", "hotel", "cafe", "bakery", "other"]);

function slugifyVenueName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function normalizeTags(body) {
  const t = body?.tags;
  if (Array.isArray(t)) return JSON.stringify(t);
  if (typeof t === "string") {
    try {
      const p = JSON.parse(t);
      return JSON.stringify(Array.isArray(p) ? p : []);
    } catch {
      return JSON.stringify([]);
    }
  }
  return JSON.stringify([]);
}

// POST /api/admin/upload — multipart field name: "image"
router.post("/upload", requireAuth, requireAdmin, (req, res) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || "Upload failed" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided" });
    }
    const image_url = `/uploads/${req.file.filename}`;
    return res.json({ image_url });
  });
});

// GET /api/admin/stats
router.get("/stats", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [[counts]] = await db.query(
      `SELECT
          (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS customers,
          (SELECT COUNT(*)::int FROM users WHERE role = 'driver') AS drivers,
          (SELECT COUNT(*)::int FROM users WHERE role = 'admin') AS admins,
          (SELECT COUNT(*)::int FROM products) AS products,
          (SELECT COUNT(*)::int FROM orders) AS orders,
          (SELECT COUNT(*)::int FROM orders WHERE status NOT IN ('completed', 'cancelled')) AS orders_active,
          (SELECT COUNT(*)::int FROM driver_delivery_issues WHERE status = 'open') AS issues_open,
          (SELECT COUNT(*)::int FROM orders o
             WHERE o.status = 'pending'
             AND NOT EXISTS (SELECT 1 FROM deliveries d WHERE d.order_id = o.id)) AS orders_awaiting_assignment`
    );
    return res.json({ stats: counts });
  } catch (err) {
    console.error("admin stats", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/venues — list places with product counts
router.get("/venues", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT v.id, v.slug, v.name, v.kind, v.description, v.image_url, v.created_at,
              (SELECT COUNT(*)::int FROM products p WHERE p.venue_id = v.id) AS product_count
       FROM venues v
       ORDER BY v.name ASC, v.id ASC`
    );
    const venues = rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      kind: r.kind,
      description: r.description,
      image_url: r.image_url,
      created_at: r.created_at,
      product_count: Number(r.product_count || 0),
    }));
    return res.json({ venues });
  } catch (err) {
    console.error("admin venues list", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// POST /api/admin/venues
router.post("/venues", requireAuth, requireAdmin, async (req, res) => {
  const name = String(req.body?.name || "").trim();
  let slug = String(req.body?.slug || "").trim().toLowerCase();
  const kind = String(req.body?.kind || "restaurant").trim().toLowerCase();
  const description = req.body?.description != null ? String(req.body.description) : null;
  const image_url = req.body?.image_url != null ? String(req.body.image_url).trim() : null;

  if (!name) {
    return res.status(400).json({ message: "name is required" });
  }
  if (!VENUE_KINDS.has(kind)) {
    return res.status(400).json({ message: "Invalid place type" });
  }
  if (!slug) {
    slug = slugifyVenueName(name);
  }
  if (!slug) {
    return res.status(400).json({ message: "Could not derive a URL slug from the name; enter a slug manually" });
  }

  try {
    const [dup] = await db.query("SELECT id FROM venues WHERE slug = ? LIMIT 1", [slug]);
    if (dup.length > 0) {
      return res.status(409).json({ message: "A place with this URL slug already exists" });
    }

    const [ins] = await db.query(
      "INSERT INTO venues (slug, name, kind, description, image_url) VALUES (?, ?, ?, ?, ?)",
      [slug, name, kind, description || null, image_url || null]
    );
    const [rows] = await db.query(
      `SELECT v.id, v.slug, v.name, v.kind, v.description, v.image_url, v.created_at,
              (SELECT COUNT(*)::int FROM products p WHERE p.venue_id = v.id) AS product_count
       FROM venues v WHERE v.id = ? LIMIT 1`,
      [ins.insertId]
    );
    const r = rows[0];
    return res.status(201).json({
      venue: {
        id: r.id,
        slug: r.slug,
        name: r.name,
        kind: r.kind,
        description: r.description,
        image_url: r.image_url,
        created_at: r.created_at,
        product_count: Number(r.product_count || 0),
      },
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Slug already in use" });
    }
    console.error("admin create venue", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/venues/:id
router.patch("/venues/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid venue id" });
  }

  const name = req.body?.name != null ? String(req.body.name).trim() : null;
  let slug = req.body?.slug !== undefined ? String(req.body.slug || "").trim().toLowerCase() : undefined;
  const kind = req.body?.kind != null ? String(req.body.kind).trim().toLowerCase() : null;
  const description = req.body?.description !== undefined ? String(req.body.description || "") : undefined;
  const image_url = req.body?.image_url !== undefined ? String(req.body.image_url || "").trim() : undefined;

  try {
    const [existing] = await db.query("SELECT id, slug FROM venues WHERE id = ? LIMIT 1", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Venue not found" });
    }

    const updates = [];
    const params = [];
    if (name != null) {
      if (!name) return res.status(400).json({ message: "name cannot be empty" });
      updates.push("name = ?");
      params.push(name);
    }
    if (slug !== undefined) {
      if (!slug) return res.status(400).json({ message: "slug cannot be empty" });
      const [dup] = await db.query("SELECT id FROM venues WHERE slug = ? AND id <> ? LIMIT 1", [slug, id]);
      if (dup.length > 0) {
        return res.status(409).json({ message: "Another place already uses this URL slug" });
      }
      updates.push("slug = ?");
      params.push(slug);
    }
    if (kind != null) {
      if (!VENUE_KINDS.has(kind)) return res.status(400).json({ message: "Invalid place type" });
      updates.push("kind = ?");
      params.push(kind);
    }
    if (description !== undefined) {
      updates.push("description = ?");
      params.push(description || null);
    }
    if (image_url !== undefined) {
      updates.push("image_url = ?");
      params.push(image_url || null);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }
    params.push(id);
    await db.query(`UPDATE venues SET ${updates.join(", ")} WHERE id = ?`, params);

    const [rows] = await db.query(
      `SELECT v.id, v.slug, v.name, v.kind, v.description, v.image_url, v.created_at,
              (SELECT COUNT(*)::int FROM products p WHERE p.venue_id = v.id) AS product_count
       FROM venues v WHERE v.id = ? LIMIT 1`,
      [id]
    );
    const r = rows[0];
    return res.json({
      venue: {
        id: r.id,
        slug: r.slug,
        name: r.name,
        kind: r.kind,
        description: r.description,
        image_url: r.image_url,
        created_at: r.created_at,
        product_count: Number(r.product_count || 0),
      },
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Slug already in use" });
    }
    console.error("admin patch venue", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/admin/venues/:id
router.delete("/venues/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid venue id" });
  }
  try {
    const [[c]] = await db.query("SELECT COUNT(*)::int AS n FROM products WHERE venue_id = ?", [id]);
    if (Number(c?.n || 0) > 0) {
      return res.status(409).json({
        message: "Cannot delete a place that still has dishes. Remove or move products first.",
      });
    }
    const [r] = await db.query("DELETE FROM venues WHERE id = ?", [id]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Venue not found" });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error("admin delete venue", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/drivers — for assign dropdown
router.get("/drivers", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, name, email, created_at FROM users WHERE role = 'driver' ORDER BY name ASC, id ASC"
    );
    return res.json({ drivers: rows });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/users
router.get("/users", requireAuth, requireAdmin, async (req, res) => {
  const roleFilter = String(req.query.role || "").trim().toLowerCase();
  try {
    let sql =
      "SELECT id, name, email, role, created_at FROM users WHERE 1=1";
    const params = [];
    if (roleFilter && USER_ROLES.has(roleFilter)) {
      sql += " AND role = ?";
      params.push(roleFilter);
    }
    sql += " ORDER BY id DESC";
    const [rows] = await db.query(sql, params);
    return res.json({ users: rows });
  } catch (err) {
    console.error("admin users", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * POST /api/admin/users
 * Create a driver or admin account (professional staff onboarding).
 */
router.post("/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");
    const role = String(req.body?.role || "").trim().toLowerCase();

    const nameErr = validateName(name);
    if (nameErr) return res.status(400).json({ message: nameErr });
    const emailErr = validateEmail(email);
    if (emailErr) return res.status(400).json({ message: emailErr });
    const passwordErr = validatePassword(password);
    if (passwordErr) return res.status(400).json({ message: passwordErr });
    if (!STAFF_CREATE_ROLES.has(role)) {
      return res.status(400).json({ message: "Role must be driver or admin." });
    }

    const [existing] = await db.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
      [name, email, password_hash, role]
    );

    const [rows] = await db.query(
      "SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
      [result.insertId]
    );

    return res.status(201).json({ user: rows[0] });
  } catch (err) {
    console.error("admin create user", err);
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
});

// PATCH /api/admin/users/:id
router.patch("/users/:id", requireAuth, requireAdmin, async (req, res) => {
  const adminId = req.user.id;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  const name = req.body?.name != null ? String(req.body.name).trim() : null;
  const role = req.body?.role != null ? String(req.body.role).trim().toLowerCase() : null;

  if (name === "" && role != null && !USER_ROLES.has(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  try {
    if (id === adminId && role && role !== "admin") {
      return res.status(409).json({ message: "You cannot remove your own admin role" });
    }

    const updates = [];
    const params = [];
    if (name != null && name !== "") {
      updates.push("name = ?");
      params.push(name);
    }
    if (role != null && USER_ROLES.has(role)) {
      updates.push("role = ?");
      params.push(role);
    }
    if (updates.length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }
    params.push(id);

    const [r] = await db.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    const [rows] = await db.query(
      "SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
      [id]
    );
    return res.json({ user: rows[0] });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/admin/users/:id
router.delete("/users/:id", requireAuth, requireAdmin, async (req, res) => {
  const adminId = req.user.id;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  if (id === adminId) {
    return res.status(409).json({ message: "You cannot delete your own account" });
  }

  try {
    const [[o]] = await db.query("SELECT COUNT(*)::int AS c FROM orders WHERE user_id = ?", [id]);
    if (Number(o?.c || 0) > 0) {
      return res.status(409).json({ message: "Cannot delete user with existing orders" });
    }
    const [[d]] = await db.query("SELECT COUNT(*)::int AS c FROM deliveries WHERE driver_id = ?", [id]);
    if (Number(d?.c || 0) > 0) {
      return res.status(409).json({ message: "Cannot delete user with delivery history; reassign or remove deliveries first" });
    }
    const [r] = await db.query("DELETE FROM users WHERE id = ?", [id]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error("admin delete user", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/products
router.get("/products", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.name, p.category, p.tags, p.price, p.description, p.image_url, p.created_at, p.venue_id,
              v.slug AS venue_slug, v.name AS venue_name
       FROM products p
       LEFT JOIN venues v ON v.id = p.venue_id
       ORDER BY p.id DESC`
    );
    const products = rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      tags: r.tags,
      price: Number(r.price),
      description: r.description,
      image_url: r.image_url,
      created_at: r.created_at,
      venue_id: r.venue_id,
      venue: r.venue_id ? { slug: r.venue_slug, name: r.venue_name } : null,
    }));
    return res.json({ products });
  } catch (err) {
    console.error("admin products list", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// POST /api/admin/products
router.post("/products", requireAuth, requireAdmin, async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const category = String(req.body?.category || "Other").trim() || "Other";
  const price = Number(req.body?.price);
  const description = req.body?.description != null ? String(req.body.description) : null;
  const image_url = req.body?.image_url != null ? String(req.body.image_url).trim() : null;
  const venue_id = req.body?.venue_id != null ? Number(req.body.venue_id) : null;

  if (!name) {
    return res.status(400).json({ message: "name is required" });
  }
  if (!Number.isFinite(price) || price < 0) {
    return res.status(400).json({ message: "Invalid price" });
  }

  if (!Number.isInteger(venue_id) || venue_id <= 0) {
    return res.status(400).json({
      message: "venue_id is required — products must belong to a venue to appear on the customer menu",
    });
  }

  try {
    const [v] = await db.query("SELECT id FROM venues WHERE id = ? LIMIT 1", [venue_id]);
    if (v.length === 0) {
      return res.status(400).json({ message: "Invalid venue_id" });
    }

    const tagsJson = normalizeTags(req.body);
    const [ins] = await db.query(
      `INSERT INTO products (name, category, tags, price, description, image_url, venue_id)
       VALUES (?, ?, CAST(? AS jsonb), ?, ?, ?, ?)`,
      [name, category, tagsJson, price, description || null, image_url || null, venue_id]
    );
    const [rows] = await db.query(
      `SELECT p.id, p.name, p.category, p.tags, p.price, p.description, p.image_url, p.created_at, p.venue_id,
              v.slug AS venue_slug, v.name AS venue_name
       FROM products p
       LEFT JOIN venues v ON v.id = p.venue_id
       WHERE p.id = ? LIMIT 1`,
      [ins.insertId]
    );
    const r = rows[0];
    return res.status(201).json({
      product: {
        id: r.id,
        name: r.name,
        category: r.category,
        tags: r.tags,
        price: Number(r.price),
        description: r.description,
        image_url: r.image_url,
        created_at: r.created_at,
        venue_id: r.venue_id,
        venue: r.venue_id ? { slug: r.venue_slug, name: r.venue_name } : null,
      },
    });
  } catch (err) {
    console.error("admin create product", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/products/:id
router.patch("/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid product id" });
  }

  const name = req.body?.name != null ? String(req.body.name).trim() : null;
  const category = req.body?.category != null ? String(req.body.category).trim() : null;
  const price = req.body?.price != null ? Number(req.body.price) : null;
  const description = req.body?.description !== undefined ? String(req.body.description || "") : undefined;
  const image_url = req.body?.image_url !== undefined ? String(req.body.image_url || "").trim() : undefined;
  const venue_id = req.body?.venue_id !== undefined ? req.body.venue_id : undefined;
  const tags = req.body?.tags !== undefined ? req.body.tags : undefined;

  try {
    const [existing] = await db.query("SELECT id FROM products WHERE id = ? LIMIT 1", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    const updates = [];
    const params = [];
    if (name != null) {
      if (!name) return res.status(400).json({ message: "name cannot be empty" });
      updates.push("name = ?");
      params.push(name);
    }
    if (category != null) {
      updates.push("category = ?");
      params.push(category || "Other");
    }
    if (price != null) {
      if (!Number.isFinite(price) || price < 0) return res.status(400).json({ message: "Invalid price" });
      updates.push("price = ?");
      params.push(price);
    }
    if (description !== undefined) {
      updates.push("description = ?");
      params.push(description || null);
    }
    if (image_url !== undefined) {
      updates.push("image_url = ?");
      params.push(image_url || null);
    }
    if (venue_id !== undefined) {
      const vid = venue_id === null || venue_id === "" ? null : Number(venue_id);
      if (vid == null) {
        return res.status(400).json({
          message: "venue_id cannot be removed — assign a venue so the product stays on the menu",
        });
      }
      if (!Number.isInteger(vid) || vid <= 0) {
        return res.status(400).json({ message: "Invalid venue_id" });
      }
      const [v] = await db.query("SELECT id FROM venues WHERE id = ? LIMIT 1", [vid]);
      if (v.length === 0) return res.status(400).json({ message: "Invalid venue" });
      updates.push("venue_id = ?");
      params.push(vid);
    }
    if (tags !== undefined) {
      updates.push("tags = CAST(? AS jsonb)");
      params.push(normalizeTags({ tags }));
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }
    params.push(id);

    await db.query(`UPDATE products SET ${updates.join(", ")} WHERE id = ?`, params);
    const [rows] = await db.query(
      `SELECT p.id, p.name, p.category, p.tags, p.price, p.description, p.image_url, p.created_at, p.venue_id,
              v.slug AS venue_slug, v.name AS venue_name
       FROM products p
       LEFT JOIN venues v ON v.id = p.venue_id
       WHERE p.id = ? LIMIT 1`,
      [id]
    );
    const r = rows[0];
    return res.json({
      product: {
        id: r.id,
        name: r.name,
        category: r.category,
        tags: r.tags,
        price: Number(r.price),
        description: r.description,
        image_url: r.image_url,
        created_at: r.created_at,
        venue_id: r.venue_id,
        venue: r.venue_id ? { slug: r.venue_slug, name: r.venue_name } : null,
      },
    });
  } catch (err) {
    console.error("admin patch product", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/admin/products/:id
router.delete("/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid product id" });
  }
  try {
    const [[c]] = await db.query("SELECT COUNT(*)::int AS n FROM order_items WHERE product_id = ?", [id]);
    if (Number(c?.n || 0) > 0) {
      return res.status(409).json({ message: "Cannot delete product that appears in past orders" });
    }
    const [r] = await db.query("DELETE FROM products WHERE id = ?", [id]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/orders
router.get("/orders", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT o.id, o.user_id, o.total_price, o.address, o.full_name, o.phone, o.notes, o.status, o.checkout_source, o.created_at,
              u.email AS customer_email, u.name AS customer_account_name,
              d.id AS delivery_id, d.driver_id, d.status AS delivery_status, d.updated_at AS delivery_updated_at,
              dr.name AS driver_name, dr.email AS driver_email,
              (SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id) AS items_count
       FROM orders o
       INNER JOIN users u ON u.id = o.user_id
       LEFT JOIN deliveries d ON d.order_id = o.id
       LEFT JOIN users dr ON dr.id = d.driver_id
       ORDER BY o.created_at DESC, o.id DESC`
    );
    const orders = rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      totalPrice: Number(r.total_price),
      address: r.address,
      fullName: r.full_name,
      phone: r.phone,
      notes: r.notes,
      status: r.status,
      checkoutSource: r.checkout_source,
      createdAt: r.created_at,
      customerEmail: r.customer_email,
      customerAccountName: r.customer_account_name,
      deliveryId: r.delivery_id,
      driverId: r.driver_id,
      deliveryStatus: r.delivery_status,
      deliveryUpdatedAt: r.delivery_updated_at,
      driverName: r.driver_name,
      driverEmail: r.driver_email,
      itemsCount: r.items_count != null ? Number(r.items_count) : 0,
    }));
    return res.json({ orders });
  } catch (err) {
    console.error("admin orders", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/orders/:id — single order with line items (for admin detail)
router.get("/orders/:id", requireAuth, requireAdmin, async (req, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }
  try {
    const [rows] = await db.query(
      `SELECT o.id, o.user_id, o.total_price, o.address, o.full_name, o.phone, o.notes, o.status, o.checkout_source, o.created_at,
              u.email AS customer_email, u.name AS customer_account_name,
              d.id AS delivery_id, d.driver_id, d.status AS delivery_status, d.updated_at AS delivery_updated_at,
              dr.name AS driver_name, dr.email AS driver_email
       FROM orders o
       INNER JOIN users u ON u.id = o.user_id
       LEFT JOIN deliveries d ON d.order_id = o.id
       LEFT JOIN users dr ON dr.id = d.driver_id
       WHERE o.id = ?
       LIMIT 1`,
      [orderId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    const r = rows[0];
    const [itemRows] = await db.query(
      `SELECT id, order_id, product_id, quantity, unit_price, product_name, image_url
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`,
      [orderId]
    );
    const order = {
      id: r.id,
      userId: r.user_id,
      totalPrice: Number(r.total_price),
      address: r.address,
      fullName: r.full_name,
      phone: r.phone,
      notes: r.notes,
      status: r.status,
      checkoutSource: r.checkout_source,
      createdAt: r.created_at,
      customerEmail: r.customer_email,
      customerAccountName: r.customer_account_name,
      deliveryId: r.delivery_id,
      driverId: r.driver_id,
      deliveryStatus: r.delivery_status,
      deliveryUpdatedAt: r.delivery_updated_at,
      driverName: r.driver_name,
      driverEmail: r.driver_email,
    };
    const items = itemRows.map((it) => ({
      id: it.id,
      productId: it.product_id,
      quantity: it.quantity,
      unitPrice: it.unit_price != null ? Number(it.unit_price) : null,
      productName: it.product_name,
      imageUrl: it.image_url,
    }));
    return res.json({ order, items });
  } catch (err) {
    console.error("admin order detail", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/orders/:id
router.patch("/orders/:id", requireAuth, requireAdmin, async (req, res) => {
  const orderId = Number(req.params.id);
  const status = String(req.body?.status || "").trim().toLowerCase();
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }
  if (!ORDER_STATUSES.has(status)) {
    return res.status(400).json({ message: "Invalid order status" });
  }

  try {
    const [r] = await db.query("UPDATE orders SET status = ? WHERE id = ?", [status, orderId]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    const [rows] = await db.query(
      "SELECT id, status, total_price, created_at FROM orders WHERE id = ? LIMIT 1",
      [orderId]
    );
    return res.json({ order: rows[0] });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// POST /api/admin/orders/:id/assign-driver
router.post("/orders/:id/assign-driver", requireAuth, requireAdmin, async (req, res) => {
  const orderId = Number(req.params.id);
  const driverId = Number(req.body?.driverId);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }
  if (!Number.isInteger(driverId) || driverId <= 0) {
    return res.status(400).json({ message: "driverId is required" });
  }

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [uRows] = await conn.query(
      "SELECT id, role FROM users WHERE id = ? LIMIT 1 FOR UPDATE",
      [driverId]
    );
    if (uRows.length === 0 || uRows[0].role !== "driver") {
      await conn.rollback();
      return res.status(400).json({ message: "User is not a driver" });
    }

    const [oRows] = await conn.query(
      "SELECT id, status FROM orders WHERE id = ? LIMIT 1 FOR UPDATE",
      [orderId]
    );
    if (oRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Order not found" });
    }
    const ost = oRows[0].status;
    if (ost === "completed" || ost === "cancelled") {
      await conn.rollback();
      return res.status(409).json({ message: "Cannot assign driver to a completed or cancelled order" });
    }

    const [dRows] = await conn.query(
      "SELECT id, driver_id FROM deliveries WHERE order_id = ? LIMIT 1 FOR UPDATE",
      [orderId]
    );

    if (dRows.length === 0) {
      await conn.query(
        "INSERT INTO deliveries (order_id, driver_id, status) VALUES (?, ?, 'assigned')",
        [orderId, driverId]
      );
    } else {
      await conn.query("UPDATE deliveries SET driver_id = ?, status = 'assigned' WHERE order_id = ?", [
        driverId,
        orderId,
      ]);
    }

    if (ost === "pending") {
      await conn.query("UPDATE orders SET status = 'accepted' WHERE id = ?", [orderId]);
    }

    await conn.commit();
    conn.release();
    conn = null;

    const [out] = await db.query(
      `SELECT o.id, o.status, d.driver_id, d.status AS delivery_status
       FROM orders o
       LEFT JOIN deliveries d ON d.order_id = o.id
       WHERE o.id = ? LIMIT 1`,
      [orderId]
    );
    return res.json({ order: out[0] });
  } catch (err) {
    try {
      if (conn) await conn.rollback();
    } catch {}
    if (conn) conn.release();
    console.error("admin assign driver", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/delivery-issues
router.get("/delivery-issues", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT i.id, i.order_id, i.driver_id, i.message, i.status, i.created_at, i.updated_at,
              o.status AS order_status, o.total_price, o.address, o.full_name AS customer_name,
              d.name AS driver_name, d.email AS driver_email
       FROM driver_delivery_issues i
       INNER JOIN orders o ON o.id = i.order_id
       INNER JOIN users d ON d.id = i.driver_id
       ORDER BY i.status = 'open' DESC, i.created_at DESC`
    );
    return res.json({ issues: rows });
  } catch (err) {
    console.error("admin delivery-issues", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/delivery-issues/:id
router.patch("/delivery-issues/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const nextStatus = String(req.body?.status || "").trim().toLowerCase();
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid issue id" });
  }
  if (nextStatus !== "open" && nextStatus !== "resolved") {
    return res.status(400).json({ message: "status must be open or resolved" });
  }
  try {
    const [r] = await db.query(
      "UPDATE driver_delivery_issues SET status = ? WHERE id = ?",
      [nextStatus, id]
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Issue not found" });
    }
    const [rows] = await db.query(
      "SELECT id, order_id, driver_id, message, status, created_at, updated_at FROM driver_delivery_issues WHERE id = ? LIMIT 1",
      [id]
    );
    return res.json({ issue: rows[0] });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;
