import express from "express";
import db from "../config/db.js";

const router = express.Router();

function normalizeTags(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapProductWithVenue(r) {
  const venue =
    r.venue_id != null && r.venue_name
      ? {
          id: r.venue_id,
          slug: r.venue_slug,
          name: r.venue_name,
          kind: r.venue_kind,
          image_url: r.venue_image_url,
        }
      : null;
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    tags: normalizeTags(r.tags),
    price: r.price,
    description: r.description,
    image_url: r.image_url,
    created_at: r.created_at,
    venue_id: r.venue_id,
    venue,
  };
}

router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.name, p.category, p.tags, p.price, p.description, p.image_url, p.created_at, p.venue_id,
              v.slug AS venue_slug, v.name AS venue_name, v.kind AS venue_kind, v.image_url AS venue_image_url
       FROM products p
       LEFT JOIN venues v ON v.id = p.venue_id
       ORDER BY p.id DESC`
    );
    const products = rows.map(mapProductWithVenue);
    return res.json({ products });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const [rows] = await db.query(
      `SELECT p.id, p.name, p.category, p.tags, p.price, p.description, p.image_url, p.created_at, p.venue_id,
              v.slug AS venue_slug, v.name AS venue_name, v.kind AS venue_kind, v.description AS venue_description, v.image_url AS venue_image_url
       FROM products p
       LEFT JOIN venues v ON v.id = p.venue_id
       WHERE p.id = ? LIMIT 1`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    const r = rows[0];
    const product = mapProductWithVenue(r);
    if (product.venue && r.venue_description) {
      product.venue.description = r.venue_description;
    }
    return res.json({ product });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;

