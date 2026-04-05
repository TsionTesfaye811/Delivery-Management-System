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

function mapProductRow(r) {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    tags: normalizeTags(r.tags),
    price: Number(r.price),
    description: r.description,
    image_url: r.image_url,
    created_at: r.created_at,
    venue_id: r.venue_id,
  };
}

/** GET /api/venues — list venues (lightweight) */
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, slug, name, kind, description, image_url FROM venues ORDER BY id ASC"
    );
    return res.json({ venues: rows });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/venues/menu — venues with categories[] and products[] nested
 * Must be registered before /:id
 */
router.get("/menu", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.name, p.category, p.tags, p.price, p.description, p.image_url, p.created_at, p.venue_id,
              v.slug AS venue_slug, v.name AS venue_name, v.kind AS venue_kind, v.description AS venue_description, v.image_url AS venue_image_url
       FROM products p
       INNER JOIN venues v ON v.id = p.venue_id
       ORDER BY v.id ASC, p.category ASC, p.id ASC`
    );

    const byVenue = new Map();
    for (const r of rows) {
      const vid = r.venue_id;
      if (!byVenue.has(vid)) {
        byVenue.set(vid, {
          id: vid,
          slug: r.venue_slug,
          name: r.venue_name,
          kind: r.venue_kind,
          description: r.venue_description,
          image_url: r.venue_image_url,
          categories: [],
        });
      }
      const venue = byVenue.get(vid);
      let catGroup = venue.categories.find((c) => c.category === r.category);
      if (!catGroup) {
        catGroup = { category: r.category, products: [] };
        venue.categories.push(catGroup);
      }
      catGroup.products.push(mapProductRow(r));
    }

    return res.json({ venues: Array.from(byVenue.values()) });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

/** GET /api/venues/:slug — single venue with nested menu */
router.get("/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").trim();
    if (!slug) {
      return res.status(400).json({ message: "Invalid slug" });
    }

    const [vRows] = await db.query(
      "SELECT id, slug, name, kind, description, image_url FROM venues WHERE slug = ? LIMIT 1",
      [slug]
    );
    if (vRows.length === 0) {
      return res.status(404).json({ message: "Venue not found" });
    }
    const v = vRows[0];

    const [rows] = await db.query(
      `SELECT p.id, p.name, p.category, p.tags, p.price, p.description, p.image_url, p.created_at, p.venue_id
       FROM products p WHERE p.venue_id = ? ORDER BY p.category ASC, p.id ASC`,
      [v.id]
    );

    const categories = [];
    const byCat = new Map();
    for (const r of rows) {
      if (!byCat.has(r.category)) {
        const group = { category: r.category, products: [] };
        byCat.set(r.category, group);
        categories.push(group);
      }
      byCat.get(r.category).products.push(mapProductRow(r));
    }

    return res.json({
      venue: {
        id: v.id,
        slug: v.slug,
        name: v.name,
        kind: v.kind,
        description: v.description,
        image_url: v.image_url,
        categories,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;
