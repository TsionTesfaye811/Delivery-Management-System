import express from "express";
import db from "../config/db.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validateName, validatePhone, validateRequiredText } from "../lib/validation.js";

const router = express.Router();

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      `SELECT
          o.id,
          o.user_id,
          o.total_price,
          o.address,
          o.full_name,
          o.phone,
          o.notes,
          o.status,
          o.checkout_source,
          o.created_at,
          COALESCE((
            SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id
          ), 0) AS items_count,
          (
            SELECT GROUP_CONCAT(
              CONCAT(COALESCE(oi.product_name, 'Item'), ' × ', oi.quantity)
              ORDER BY oi.id
              SEPARATOR ' · '
            )
            FROM order_items oi
            WHERE oi.order_id = o.id
          ) AS items_summary
       FROM orders o
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC, o.id DESC`,
      [userId]
    );
    return res.json({ orders: rows });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id/status", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid order id" });
    }
    const [rows] = await db.query(
      "SELECT id, status, created_at FROM orders WHERE id = ? AND user_id = ? LIMIT 1",
      [id, userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    return res.json({ order: rows[0] });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// POST /api/orders/:id/cancel — customer can cancel only while still pending (before admin acceptance)
router.post("/:id/cancel", requireAuth, async (req, res) => {
  const userId = req.user.id;
  const role = req.user.role;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }

  try {
    const [rows] = await db.query(
      "SELECT id, user_id, status FROM orders WHERE id = ? LIMIT 1",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    const row = rows[0];
    if (role !== "admin" && Number(row.user_id) !== Number(userId)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (row.status === "cancelled") {
      return res.json({ order: { id, status: "cancelled" } });
    }

    if (row.status !== "pending") {
      return res.status(409).json({
        message:
          "Order can only be cancelled before it is accepted. Once accepted, wait until delivery is completed.",
      });
    }

    await db.query("UPDATE orders SET status = 'cancelled' WHERE id = ?", [id]);
    return res.json({ order: { id, status: "cancelled" } });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/orders/:id — customer removes from history (or pending); admin can delete any non-active order
router.delete("/:id", requireAuth, async (req, res) => {
  const requesterId = req.user.id;
  const role = req.user.role;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }

  const active = new Set(["accepted", "preparing", "delivering"]);

  try {
    const [rows] = await db.query(
      "SELECT id, user_id, status FROM orders WHERE id = ? LIMIT 1",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    const row = rows[0];
    if (role !== "admin" && Number(row.user_id) !== Number(requesterId)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (active.has(row.status)) {
      return res.status(409).json({
        message: "Cannot remove an order that is still being prepared or delivered",
      });
    }

    await db.query("DELETE FROM orders WHERE id = ?", [id]);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }

  try {
    const [oRows] = await db.query(
      `SELECT id, user_id, total_price, address, full_name, phone, notes, status, checkout_source, created_at
       FROM orders
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [id, userId]
    );
    if (oRows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    const order = oRows[0];

    const [iRows] = await db.query(
      `SELECT id, order_id, product_id, quantity, unit_price, product_name, image_url
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`,
      [id]
    );

    return res.json({ order: { ...order, items: iRows } });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const userId = req.user.id;
  const fullName = String(req.body?.fullName || "").trim();
  const phone = String(req.body?.phone || "").trim();
  const address = String(req.body?.address || "").trim();
  const notes = String(req.body?.notes || "").trim();
  const checkoutSource = String(req.body?.checkoutSource || "cart").trim().toLowerCase();
  const items = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!fullName || !phone || !address) {
    return res.status(400).json({ message: "fullName, phone, address are required" });
  }
  const nameErr = validateName(fullName);
  if (nameErr) return res.status(400).json({ message: nameErr });
  const phoneErr = validatePhone(phone);
  if (phoneErr) return res.status(400).json({ message: phoneErr });
  const addressErr = validateRequiredText(address, "Address", { min: 5, max: 500 });
  if (addressErr) return res.status(400).json({ message: addressErr });
  if (String(notes || "").length > 500) {
    return res.status(400).json({ message: "Notes must be 500 characters or less." });
  }
  if (items.length === 0) {
    return res.status(400).json({ message: "items must not be empty" });
  }

  const normalized = items
    .map((it) => ({
      productId: Number(it?.productId),
      quantity: Math.max(1, Number(it?.quantity || 1)),
    }))
    .filter((it) => Number.isInteger(it.productId) && it.productId > 0);

  if (normalized.length === 0) {
    return res.status(400).json({ message: "Invalid items" });
  }

  // de-dup same productId
  const byId = new Map();
  for (const it of normalized) {
    byId.set(it.productId, (byId.get(it.productId) || 0) + it.quantity);
  }
  const productIds = Array.from(byId.keys());

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [pRows] = await conn.query(
      `SELECT id, name, price, image_url
       FROM products
       WHERE id IN (${productIds.map(() => "?").join(",")})`,
      productIds
    );

    if (pRows.length !== productIds.length) {
      await conn.rollback();
      return res.status(400).json({ message: "One or more products not found" });
    }

    const productById = new Map(pRows.map((p) => [Number(p.id), p]));
    const lineItems = productIds.map((pid) => {
      const p = productById.get(pid);
      const qty = byId.get(pid);
      const unitPrice = toNumber(p.price, 0);
      return {
        product_id: pid,
        quantity: qty,
        unit_price: unitPrice,
        product_name: p.name,
        image_url: p.image_url || null,
      };
    });

    const totalPrice = lineItems.reduce(
      (sum, it) => sum + toNumber(it.unit_price) * toNumber(it.quantity),
      0
    );

    // pending + no deliveries row: visible to admin only until POST /api/admin/orders/:id/assign-driver
    const [oRes] = await conn.query(
      `INSERT INTO orders (user_id, total_price, address, full_name, phone, notes, status, checkout_source)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        userId,
        totalPrice,
        address,
        fullName,
        phone,
        notes || null,
        checkoutSource === "direct" ? "direct" : "cart",
      ]
    );
    const orderId = oRes.insertId;

    for (const it of lineItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, product_name, image_url)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, it.product_id, it.quantity, it.unit_price, it.product_name, it.image_url]
      );
    }

    await conn.commit();
    return res.status(201).json({
      order: {
        id: orderId,
        status: "pending",
        total_price: totalPrice,
      },
    });
  } catch (err) {
    try {
      if (conn) await conn.rollback();
    } catch {
      // ignore
    }
    return res.status(500).json({ message: "Server error" });
  } finally {
    if (conn) conn.release();
  }
});

export default router;

