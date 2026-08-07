import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import db from "./config/db.js";
import authRouter from "./routes/auth.js";
import productsRouter from "./routes/products.js";
import venuesRouter from "./routes/venues.js";
import ordersRouter from "./routes/orders.js";
import driverRouter from "./routes/driver.js";
import adminRouter from "./routes/admin.js";

const app = express();

const allowedOrigins = (process.env.CLIENT_WEB_ORIGINS || process.env.CLIENT_WEB_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// middleware
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow non-browser clients (no Origin header) like node/curl
      if (!origin) return cb(null, true);

      // If no allowedOrigins configured, allow all (dev fallback)
      if (allowedOrigins.length === 0) return cb(null, true);

      const ok = allowedOrigins.includes(origin);
      return cb(ok ? null : new Error("Not allowed by CORS"), ok);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// test route
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

app.use("/api/auth", authRouter);
app.use("/api/products", productsRouter);
app.use("/api/venues", venuesRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/driver", driverRouter);
app.use("/api/admin", adminRouter);

const PORT = Number(process.env.PORT || 5000);

async function ensureEnum(typeName, valuesSql) {
  await db.query(`
    DO $$ BEGIN
      CREATE TYPE ${typeName} AS ENUM (${valuesSql});
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
  `);
}

async function ensureUpdatedAtTrigger(table) {
  await db.query(`
    CREATE OR REPLACE FUNCTION set_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = CURRENT_TIMESTAMP;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);
  await db.query(`DROP TRIGGER IF EXISTS trg_${table}_updated_at ON ${table}`);
  await db.query(`
    CREATE TRIGGER trg_${table}_updated_at
      BEFORE UPDATE ON ${table}
      FOR EACH ROW EXECUTE PROCEDURE set_updated_at()
  `);
}

async function columnExists(table, col) {
  const [rows] = await db.query(
    `SELECT COUNT(*)::int AS c
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = ? AND column_name = ?`,
    [table, col]
  );
  return Number(rows?.[0]?.c || 0) > 0;
}

async function ensureCol(table, col, ddl) {
  if (!(await columnExists(table, col))) {
    await db.query(ddl);
  }
}

app.listen(PORT, async () => {
  try {
    const conn = await db.getConnection();
    await conn.ping();
    conn.release();
    console.log("PostgreSQL connected ✅");

    await ensureEnum("user_role", "'customer', 'driver', 'admin'");
    await ensureEnum("venue_kind", "'restaurant','hotel','cafe','bakery','other'");
    await ensureEnum("checkout_source", "'cart','direct'");
    await ensureEnum(
      "order_status",
      "'pending', 'accepted', 'preparing', 'delivering', 'completed', 'cancelled'"
    );
    await ensureEnum("delivery_status", "'assigned', 'picked_up', 'in_transit', 'delivered'");
    await ensureEnum("issue_status", "'open','resolved'");

    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role user_role NOT NULL DEFAULT 'customer',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_users_email UNIQUE (email)
      )
    `);
    await ensureUpdatedAtTrigger("users");

    await db.query(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash CHAR(64) NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        used_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_password_resets_token UNIQUE (token_hash)
      )
    `);
    await db.query(`CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id)`);

    await db.query(`
      CREATE TABLE IF NOT EXISTS venues (
        id SERIAL PRIMARY KEY,
        slug VARCHAR(80) NOT NULL,
        name VARCHAR(255) NOT NULL,
        kind venue_kind NOT NULL DEFAULT 'restaurant',
        description TEXT,
        image_url VARCHAR(500),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_venues_slug UNIQUE (slug)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL DEFAULT 'Other',
        tags JSONB,
        price DECIMAL(10, 2) NOT NULL,
        description TEXT,
        image_url VARCHAR(500),
        venue_id INTEGER NULL REFERENCES venues(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        total_price DECIMAL(10, 2) NOT NULL,
        address TEXT NOT NULL,
        full_name VARCHAR(255),
        phone VARCHAR(50),
        notes TEXT,
        checkout_source checkout_source NOT NULL DEFAULT 'cart',
        status order_status NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        unit_price DECIMAL(10, 2),
        product_name VARCHAR(255),
        image_url VARCHAR(500)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS deliveries (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        driver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status delivery_status NOT NULL DEFAULT 'assigned',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_deliveries_order_id UNIQUE (order_id)
      )
    `);
    await ensureUpdatedAtTrigger("deliveries");

    // Deduplicate delivery rows before unique constraint (legacy DBs).
    try {
      await db.query(`
        DELETE FROM deliveries a
        USING deliveries b
        WHERE a.order_id = b.order_id AND a.id > b.id
      `);
    } catch {
      /* ignore */
    }
    try {
      await db.query(`
        ALTER TABLE deliveries ADD CONSTRAINT uq_deliveries_order_id UNIQUE (order_id)
      `);
    } catch {
      /* already exists */
    }

    await db.query(`
      CREATE TABLE IF NOT EXISTS driver_order_list_hides (
        id SERIAL PRIMARY KEY,
        driver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_driver_hide_order UNIQUE (driver_id, order_id)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS driver_delivery_issues (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        driver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        message TEXT,
        status issue_status NOT NULL DEFAULT 'open',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await ensureUpdatedAtTrigger("driver_delivery_issues");

    await ensureCol("orders", "full_name", "ALTER TABLE orders ADD COLUMN full_name VARCHAR(255)");
    await ensureCol("orders", "phone", "ALTER TABLE orders ADD COLUMN phone VARCHAR(50)");
    await ensureCol("orders", "notes", "ALTER TABLE orders ADD COLUMN notes TEXT");
    await ensureCol(
      "orders",
      "checkout_source",
      "ALTER TABLE orders ADD COLUMN checkout_source checkout_source NOT NULL DEFAULT 'cart'"
    );
    await ensureCol("order_items", "unit_price", "ALTER TABLE order_items ADD COLUMN unit_price DECIMAL(10, 2)");
    await ensureCol("order_items", "product_name", "ALTER TABLE order_items ADD COLUMN product_name VARCHAR(255)");
    await ensureCol("order_items", "image_url", "ALTER TABLE order_items ADD COLUMN image_url VARCHAR(500)");
    await ensureCol(
      "products",
      "category",
      "ALTER TABLE products ADD COLUMN category VARCHAR(100) NOT NULL DEFAULT 'Other'"
    );
    await ensureCol("products", "tags", "ALTER TABLE products ADD COLUMN tags JSONB");
    await ensureCol("products", "image_url", "ALTER TABLE products ADD COLUMN image_url VARCHAR(500)");
    await ensureCol("products", "venue_id", "ALTER TABLE products ADD COLUMN venue_id INTEGER NULL");
    try {
      await db.query(`
        ALTER TABLE products
        ADD CONSTRAINT fk_products_venue
        FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE SET NULL
      `);
    } catch {
      /* may already exist */
    }

    const desiredVenues = [
      {
        slug: "bella-grill",
        name: "Bella Grill",
        kind: "restaurant",
        description: "Casual dining — burgers, pizza, and shareable plates.",
        image_url:
          "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      },
      {
        slug: "habesha-table",
        name: "Habesha Table",
        kind: "restaurant",
        description: "Authentic Ethiopian flavors and traditional injera meals.",
        image_url:
          "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
      },
      {
        slug: "grand-addis",
        name: "Grand Addis Hotel Dining",
        kind: "hotel",
        description: "Hotel restaurant — refined mains, desserts, and chef specials.",
        image_url:
          "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
      },
      {
        slug: "sunrise-cafe",
        name: "Sunrise Café",
        kind: "cafe",
        description: "Coffee, fresh juice, and morning bites in a relaxed setting.",
        image_url:
          "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80",
      },
    ];

    for (const v of desiredVenues) {
      await db.query(
        `INSERT INTO venues (slug, name, kind, description, image_url)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           kind = EXCLUDED.kind,
           description = EXCLUDED.description,
           image_url = EXCLUDED.image_url`,
        [v.slug, v.name, v.kind, v.description, v.image_url]
      );
    }

    const [venueRows] = await db.query("SELECT id, slug FROM venues");
    const slugToVenueId = Object.fromEntries(venueRows.map((row) => [row.slug, row.id]));

    const desiredProducts = [
      {
        name: "Burger",
        venueSlug: "bella-grill",
        category: "Fast Food",
        tags: ["lunch", "dinner", "popular", "hot"],
        price: 480,
        description: "Juicy grilled burger with crisp lettuce, tomato, and house sauce.",
        image_url:
          "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Pizza",
        venueSlug: "bella-grill",
        category: "Fast Food",
        tags: ["lunch", "dinner", "best-seller"],
        price: 950,
        description: "Classic cheese pizza with rich tomato sauce and a crispy crust.",
        image_url:
          "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Pasta",
        venueSlug: "bella-grill",
        category: "Italian",
        tags: ["lunch", "dinner"],
        price: 650,
        description: "Creamy pasta tossed with herbs and parmesan.",
        image_url:
          "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Juice",
        venueSlug: "sunrise-cafe",
        category: "Drinks",
        tags: ["fresh", "snack"],
        price: 220,
        description: "Fresh seasonal juice served chilled.",
        image_url:
          "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Shiro",
        venueSlug: "habesha-table",
        category: "Ethiopian",
        tags: ["lunch", "dinner", "spicy", "vegetarian"],
        price: 420,
        description: "Traditional Ethiopian shiro wot, rich, smooth, and spicy.",
        image_url:
          "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Injera meal",
        venueSlug: "habesha-table",
        category: "Ethiopian",
        tags: ["lunch", "dinner", "combo"],
        price: 780,
        description: "Soft injera served with a mix of flavorful stews and sides.",
        image_url:
          "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Breakfast Sandwich",
        venueSlug: "sunrise-cafe",
        category: "Breakfast",
        tags: ["breakfast", "quick"],
        price: 320,
        description: "Toasted sandwich with egg and cheese—perfect to start the day.",
        image_url:
          "https://images.unsplash.com/photo-1550317138-10000687a72b?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Eggs Plate",
        venueSlug: "sunrise-cafe",
        category: "Breakfast",
        tags: ["breakfast"],
        price: 280,
        description: "Eggs served with bread and fresh sides.",
        image_url:
          "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Lunch Combo",
        venueSlug: "bella-grill",
        category: "Lunch",
        tags: ["lunch", "combo"],
        price: 700,
        description: "A quick meal combo with a main dish and a drink.",
        image_url:
          "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Family Dinner Platter",
        venueSlug: "grand-addis",
        category: "Dinner",
        tags: ["dinner", "family", "combo"],
        price: 1600,
        description: "A larger platter made for sharing with family.",
        image_url:
          "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Chocolate Cake",
        venueSlug: "grand-addis",
        category: "Desserts",
        tags: ["dessert"],
        price: 260,
        description: "Rich chocolate cake slice.",
        image_url:
          "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Ice Cream",
        venueSlug: "grand-addis",
        category: "Desserts",
        tags: ["dessert", "seasonal"],
        price: 220,
        description: "Creamy ice cream scoop (flavor varies).",
        image_url:
          "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Macchiato",
        venueSlug: "sunrise-cafe",
        category: "Coffee & Tea",
        tags: ["coffee", "breakfast"],
        price: 150,
        description: "Ethiopian-style macchiato.",
        image_url:
          "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Tea",
        venueSlug: "sunrise-cafe",
        category: "Coffee & Tea",
        tags: ["tea", "breakfast"],
        price: 120,
        description: "Hot tea—simple and comforting.",
        image_url:
          "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "French Fries",
        venueSlug: "bella-grill",
        category: "Snacks",
        tags: ["snack", "popular"],
        price: 240,
        description: "Crispy fries with a pinch of salt.",
        image_url:
          "https://images.unsplash.com/photo-1571091718767-18b5b1457add?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Vegan Bowl",
        venueSlug: "grand-addis",
        category: "Vegetarian / Vegan",
        tags: ["vegan", "healthy", "lunch"],
        price: 620,
        description: "Plant-based bowl with fresh vegetables and grains.",
        image_url:
          "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=1200&q=80",
      },
      {
        name: "Seasonal Special",
        venueSlug: "grand-addis",
        category: "Seasonal / Specials",
        tags: ["seasonal", "special"],
        price: 540,
        description: "Limited-time special—ask what's available today.",
        image_url:
          "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1200&q=80",
      },
    ];

    for (const p of desiredProducts) {
      const venueId = slugToVenueId[p.venueSlug] ?? null;
      const [existing] = await db.query("SELECT id FROM products WHERE name = ? LIMIT 1", [p.name]);
      if (existing.length === 0) {
        await db.query(
          `INSERT INTO products (name, category, tags, price, description, image_url, venue_id)
           VALUES (?, ?, CAST(? AS jsonb), ?, ?, ?, ?)`,
          [p.name, p.category, JSON.stringify(p.tags), p.price, p.description, p.image_url, venueId]
        );
      } else {
        await db.query(
          `UPDATE products
           SET category = ?, tags = CAST(? AS jsonb), price = ?, description = ?, image_url = ?, venue_id = ?
           WHERE name = ?`,
          [p.category, JSON.stringify(p.tags), p.price, p.description, p.image_url, venueId, p.name]
        );
      }
    }

    console.log("Products ensured ✅");
  } catch (err) {
    console.log("DB connection failed:", err);
  }

  console.log(`Server running on port ${PORT}`);
});
