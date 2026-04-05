import express from "express";
import db from "../config/db.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireDriver } from "../middleware/requireDriver.js";

const router = express.Router();

const DELIVERY_STATUS = new Set(["assigned", "picked_up", "in_transit", "delivered"]);

function mapDeliveryStatusToOrderStatus(deliveryStatus) {
  if (deliveryStatus === "delivered") return "completed";
  if (deliveryStatus === "in_transit" || deliveryStatus === "picked_up") return "delivering";
  if (deliveryStatus === "assigned") return "accepted";
  return null;
}

// GET /api/driver/orders/available
// Only orders an admin has assigned to this driver (deliveries row with driver_id = me).
// New customer orders stay admin-only until assigned — there is no self-serve "claim" pool.
// Completed / cancelled are excluded; finished work appears under GET /deliveries.
router.get("/orders/available", requireAuth, requireDriver, async (req, res) => {
  const driverId = req.user.id;
  try {
    const [rows] = await db.query(
      `SELECT
          o.id,
          o.status,
          o.total_price,
          o.address,
          o.full_name AS customer_name,
          o.created_at,
          d.status AS delivery_status,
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
          ) AS items_summary,
          COALESCE((
            SELECT v.name
            FROM order_items oi2
            INNER JOIN products p2 ON p2.id = oi2.product_id
            LEFT JOIN venues v ON v.id = p2.venue_id
            WHERE oi2.order_id = o.id
            ORDER BY oi2.id ASC
            LIMIT 1
          ), 'Venue') AS pickup_name
        FROM orders o
        INNER JOIN deliveries d ON d.order_id = o.id AND d.driver_id = ?
        WHERE o.status NOT IN ('completed', 'cancelled')
          AND NOT EXISTS (
            SELECT 1 FROM driver_order_list_hides h
            WHERE h.order_id = o.id AND h.driver_id = ?
          )
        ORDER BY o.created_at ASC, o.id ASC`,
      [driverId, driverId]
    );

    const orders = rows.map((r) => ({
      id: r.id,
      status: r.status,
      deliveryStatus: r.delivery_status || null,
      total: Number(r.total_price),
      dropoff: r.address,
      pickup: r.pickup_name || "Venue",
      customerName: r.customer_name || null,
      itemsCount: Number(r.items_count || 0),
      itemsSummary: r.items_summary || null,
      createdAt: r.created_at,
      canAccept: false,
    }));

    return res.json({ orders });
  } catch (err) {
    console.error("driver orders/available", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// POST /api/driver/orders/:id/accept — disabled: admins assign drivers from the admin panel.
router.post("/orders/:id/accept", requireAuth, requireDriver, async (req, res) => {
  return res.status(403).json({
    message:
      "Orders are assigned by an administrator. You will see new work here only after an admin assigns you.",
  });
});

// PATCH /api/driver/orders/:id/order-status
// Kitchen / workflow step: set order to "preparing" (delivery row stays assigned; not mapped from delivery ENUM).
router.patch("/orders/:id/order-status", requireAuth, requireDriver, async (req, res) => {
  const driverId = req.user.id;
  const orderId = Number(req.params.id);
  const orderStatus = String(req.body?.orderStatus || "").trim().toLowerCase();
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }
  if (orderStatus !== "preparing") {
    return res.status(400).json({ message: "Only orderStatus=preparing is supported here" });
  }

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [dRows] = await conn.query(
      "SELECT id FROM deliveries WHERE order_id = ? AND driver_id = ? LIMIT 1 FOR UPDATE",
      [orderId, driverId]
    );
    if (dRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Delivery not found for this driver" });
    }

    const [oRows] = await conn.query(
      "SELECT id, status FROM orders WHERE id = ? LIMIT 1 FOR UPDATE",
      [orderId]
    );
    if (oRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Order not found" });
    }
    const cur = oRows[0].status;
    if (cur === "cancelled" || cur === "completed") {
      await conn.rollback();
      return res.status(409).json({ message: "Order cannot move to preparing" });
    }
    if (cur !== "accepted" && cur !== "preparing") {
      await conn.rollback();
      return res.status(409).json({ message: "Order must be accepted or preparing first" });
    }

    await conn.query("UPDATE orders SET status = 'preparing' WHERE id = ?", [orderId]);
    await conn.commit();
    return res.json({ order: { id: orderId, status: "preparing" } });
  } catch (err) {
    try {
      if (conn) await conn.rollback();
    } catch {}
    return res.status(500).json({ message: "Server error" });
  } finally {
    if (conn) conn.release();
  }
});

// POST /api/driver/orders/:id/hide-from-list — remove order from this driver's lists (not a customer delete)
router.post("/orders/:id/hide-from-list", requireAuth, requireDriver, async (req, res) => {
  const driverId = req.user.id;
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }

  try {
    const [oRows] = await db.query("SELECT id FROM orders WHERE id = ? LIMIT 1", [orderId]);
    if (oRows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    const [dRows] = await db.query(
      "SELECT id FROM deliveries WHERE order_id = ? AND driver_id = ? LIMIT 1",
      [orderId, driverId]
    );
    if (dRows.length === 0) {
      return res.status(403).json({ message: "You can only hide orders assigned to you by an administrator" });
    }

    await db.query(
      "INSERT INTO driver_order_list_hides (driver_id, order_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE order_id = order_id",
      [driverId, orderId]
    );
    return res.json({ ok: true });
  } catch (err) {
    console.error("driver hide-from-list", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// POST /api/driver/orders/:id/report-issue — admin only; does not notify customer
router.post("/orders/:id/report-issue", requireAuth, requireDriver, async (req, res) => {
  const driverId = req.user.id;
  const orderId = Number(req.params.id);
  const message = String(req.body?.message || "").trim().slice(0, 4000);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }

  try {
    const [dRows] = await db.query(
      "SELECT id FROM deliveries WHERE order_id = ? AND driver_id = ? LIMIT 1",
      [orderId, driverId]
    );
    if (dRows.length === 0) {
      return res.status(404).json({ message: "Delivery not found for this driver" });
    }

    const [oRows] = await db.query("SELECT status FROM orders WHERE id = ? LIMIT 1", [orderId]);
    if (oRows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    const st = oRows[0].status;
    if (st === "cancelled" || st === "completed") {
      return res.status(409).json({ message: "Cannot report an issue on a completed or cancelled order" });
    }

    const [ins] = await db.query(
      "INSERT INTO driver_delivery_issues (order_id, driver_id, message) VALUES (?, ?, ?)",
      [orderId, driverId, message || null]
    );
    return res.status(201).json({
      issue: { id: ins.insertId, order_id: orderId, driver_id: driverId, message: message || null },
    });
  } catch (err) {
    console.error("driver report-issue", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/driver/orders/:id (driver view, includes delivery + items)
router.get("/orders/:id", requireAuth, requireDriver, async (req, res) => {
  const driverId = req.user.id;
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }

  try {
    const [dRows] = await db.query(
      "SELECT id, order_id, driver_id, status, updated_at FROM deliveries WHERE order_id = ? AND driver_id = ? LIMIT 1",
      [orderId, driverId]
    );
    if (dRows.length === 0) {
      return res.status(404).json({ message: "Delivery not found for this driver" });
    }

    const [oRows] = await db.query(
      `SELECT id, status, total_price, address, full_name, phone, notes, created_at
       FROM orders WHERE id = ? LIMIT 1`,
      [orderId]
    );
    if (oRows.length === 0) return res.status(404).json({ message: "Order not found" });

    const [items] = await db.query(
      `SELECT product_id, quantity, unit_price, product_name, image_url
       FROM order_items WHERE order_id = ? ORDER BY id ASC`,
      [orderId]
    );

    return res.json({
      order: oRows[0],
      delivery: dRows[0],
      items,
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/driver/orders/:id/delivery-status
router.patch("/orders/:id/delivery-status", requireAuth, requireDriver, async (req, res) => {
  const driverId = req.user.id;
  const orderId = Number(req.params.id);
  const status = String(req.body?.status || "").trim();
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order id" });
  }
  if (!DELIVERY_STATUS.has(status)) {
    return res.status(400).json({ message: "Invalid delivery status" });
  }

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [dRows] = await conn.query(
      "SELECT id, status FROM deliveries WHERE order_id = ? AND driver_id = ? LIMIT 1 FOR UPDATE",
      [orderId, driverId]
    );
    if (dRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Delivery not found for this driver" });
    }

    await conn.query("UPDATE deliveries SET status = ? WHERE order_id = ? AND driver_id = ?", [
      status,
      orderId,
      driverId,
    ]);

    const nextOrderStatus = mapDeliveryStatusToOrderStatus(status);
    if (nextOrderStatus) {
      await conn.query("UPDATE orders SET status = ? WHERE id = ?", [nextOrderStatus, orderId]);
    }

    await conn.commit();
    return res.json({ delivery: { order_id: orderId, driver_id: driverId, status }, orderStatus: nextOrderStatus });
  } catch (err) {
    try {
      if (conn) await conn.rollback();
    } catch {}
    return res.status(500).json({ message: "Server error" });
  } finally {
    if (conn) conn.release();
  }
});

// GET /api/driver/deliveries (My deliveries — history only)
// Only completed orders / delivered delivery rows. Active work stays on /orders/available.
router.get("/deliveries", requireAuth, requireDriver, async (req, res) => {
  const driverId = req.user.id;
  try {
    const [rows] = await db.query(
      `SELECT d.id AS delivery_id, d.order_id, d.status AS delivery_status, d.updated_at,
              o.status AS order_status, o.total_price, o.address, o.full_name AS customer_name, o.created_at,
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
       FROM deliveries d
       INNER JOIN orders o ON o.id = d.order_id
       WHERE d.driver_id = ?
         AND o.status != 'cancelled'
         AND (o.status = 'completed' OR d.status = 'delivered')
         AND NOT EXISTS (
           SELECT 1 FROM driver_order_list_hides h
           WHERE h.order_id = o.id AND h.driver_id = ?
         )
       ORDER BY d.updated_at DESC, d.id DESC`,
      [driverId, driverId]
    );
    const deliveries = rows.map((r) => ({
      deliveryId: r.delivery_id,
      orderId: r.order_id,
      deliveryStatus: r.delivery_status,
      orderStatus: r.order_status,
      updatedAt: r.updated_at,
      totalPrice: Number(r.total_price),
      address: r.address,
      customerName: r.customer_name || null,
      createdAt: r.created_at,
      itemsCount: Number(r.items_count || 0),
      itemsSummary: r.items_summary || null,
    }));
    return res.json({ deliveries });
  } catch (err) {
    console.error("driver deliveries", err);
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;

