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

app.listen(PORT, async () => {
  try {
    const conn = await db.getConnection();
    await conn.ping();
    conn.release();
    console.log("MySQL connected ✅");

    await db.query(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        token_hash CHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        used_at DATETIME NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_password_resets_token (token_hash),
        KEY idx_password_resets_user (user_id),
        CONSTRAINT fk_password_resets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Ensure products table exists and has image_url column.
    await db.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL DEFAULT 'Other',
        tags JSON,
        price DECIMAL(10, 2) NOT NULL,
        description TEXT,
        image_url VARCHAR(500),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Ensure orders + order_items exist (for tracking).
    await db.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        total_price DECIMAL(10, 2) NOT NULL,
        address TEXT NOT NULL,
        full_name VARCHAR(255),
        phone VARCHAR(50),
        notes TEXT,
        checkout_source ENUM('cart','direct') NOT NULL DEFAULT 'cart',
        status ENUM('pending', 'accepted', 'preparing', 'delivering', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        order_id INT UNSIGNED NOT NULL,
        product_id INT UNSIGNED NOT NULL,
        quantity INT UNSIGNED NOT NULL,
        unit_price DECIMAL(10, 2),
        product_name VARCHAR(255),
        image_url VARCHAR(500),
        CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Ensure deliveries exist (driver module).
    await db.query(`
      CREATE TABLE IF NOT EXISTS deliveries (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        order_id INT UNSIGNED NOT NULL,
        driver_id INT UNSIGNED NOT NULL,
        status ENUM('assigned', 'picked_up', 'in_transit', 'delivered') NOT NULL DEFAULT 'assigned',
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_deliveries_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_deliveries_driver FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // One delivery row per order (avoids duplicate driver/customer views).
    try {
      await db.query(`
        DELETE d1 FROM deliveries d1
        INNER JOIN deliveries d2 ON d1.order_id = d2.order_id AND d1.id > d2.id
      `);
    } catch {
      /* ignore */
    }
    try {
      await db.query(`ALTER TABLE deliveries ADD UNIQUE KEY uq_deliveries_order_id (order_id)`);
    } catch {
      /* already exists */
    }

    await db.query(`
      CREATE TABLE IF NOT EXISTS driver_order_list_hides (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        driver_id INT UNSIGNED NOT NULL,
        order_id INT UNSIGNED NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_driver_hide_order (driver_id, order_id),
        CONSTRAINT fk_driver_hide_driver FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_driver_hide_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS driver_delivery_issues (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        order_id INT UNSIGNED NOT NULL,
        driver_id INT UNSIGNED NOT NULL,
        message TEXT,
        status ENUM('open','resolved') NOT NULL DEFAULT 'open',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_issue_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_issue_driver FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Ensure newer columns exist (in case schema was created earlier).
    const ensureCol = async (table, col, ddl) => {
      const [rows] = await db.query(
        "SELECT COUNT(*) AS c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?",
        [process.env.DB_NAME, table, col]
      );
      const exists = Number(rows?.[0]?.c || 0) > 0;
      if (!exists) await db.query(ddl);
    };

    await ensureCol("orders", "full_name", "ALTER TABLE orders ADD COLUMN full_name VARCHAR(255)");
    await ensureCol("orders", "phone", "ALTER TABLE orders ADD COLUMN phone VARCHAR(50)");
    await ensureCol("orders", "notes", "ALTER TABLE orders ADD COLUMN notes TEXT");
    await ensureCol(
      "orders",
      "checkout_source",
      "ALTER TABLE orders ADD COLUMN checkout_source ENUM('cart','direct') NOT NULL DEFAULT 'cart'"
    );
    await ensureCol("order_items", "unit_price", "ALTER TABLE order_items ADD COLUMN unit_price DECIMAL(10, 2)");
    await ensureCol("order_items", "product_name", "ALTER TABLE order_items ADD COLUMN product_name VARCHAR(255)");
    await ensureCol("order_items", "image_url", "ALTER TABLE order_items ADD COLUMN image_url VARCHAR(500)");

    // Ensure products has category column
    const [catColRows] = await db.query(
      "SELECT COUNT(*) AS c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products' AND COLUMN_NAME = 'category'",
      [process.env.DB_NAME]
    );
    const hasCategory = Number(catColRows?.[0]?.c || 0) > 0;
    if (!hasCategory) {
      await db.query(
        "ALTER TABLE products ADD COLUMN category VARCHAR(100) NOT NULL DEFAULT 'Other'"
      );
    }

    // Ensure products has tags column
    const [tagsColRows] = await db.query(
      "SELECT COUNT(*) AS c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products' AND COLUMN_NAME = 'tags'",
      [process.env.DB_NAME]
    );
    const hasTags = Number(tagsColRows?.[0]?.c || 0) > 0;
    if (!hasTags) {
      await db.query("ALTER TABLE products ADD COLUMN tags JSON");
    }

    const [colRows] = await db.query(
      "SELECT COUNT(*) AS c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products' AND COLUMN_NAME = 'image_url'",
      [process.env.DB_NAME]
    );
    const hasImageUrl = Number(colRows?.[0]?.c || 0) > 0;
    if (!hasImageUrl) {
      await db.query("ALTER TABLE products ADD COLUMN image_url VARCHAR(500)");
    }

    await db.query(`
      CREATE TABLE IF NOT EXISTS venues (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(80) NOT NULL,
        name VARCHAR(255) NOT NULL,
        kind ENUM('restaurant','hotel','cafe','bakery','other') NOT NULL DEFAULT 'restaurant',
        description TEXT,
        image_url VARCHAR(500),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_venues_slug (slug)
      ) ENGINE=InnoDB;
    `);

    const [venueIdColRows] = await db.query(
      "SELECT COUNT(*) AS c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products' AND COLUMN_NAME = 'venue_id'",
      [process.env.DB_NAME]
    );
    const hasVenueId = Number(venueIdColRows?.[0]?.c || 0) > 0;
    if (!hasVenueId) {
      await db.query("ALTER TABLE products ADD COLUMN venue_id INT UNSIGNED NULL");
      try {
        await db.query(
          "ALTER TABLE products ADD CONSTRAINT fk_products_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE SET NULL"
        );
      } catch {
        /* constraint may already exist */
      }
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
        `INSERT INTO venues (slug, name, kind, description, image_url) VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), kind = VALUES(kind), description = VALUES(description), image_url = VALUES(image_url)`,
        [v.slug, v.name, v.kind, v.description, v.image_url]
      );
    }

    const [venueRows] = await db.query("SELECT id, slug FROM venues");
    const slugToVenueId = Object.fromEntries(venueRows.map((row) => [row.slug, row.id]));

    // Seed foods if empty (Option A: images as URLs). Each item belongs to a local venue (restaurant / hotel / café).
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
      const [existing] = await db.query(
        "SELECT id FROM products WHERE name = ? LIMIT 1",
        [p.name]
      );
      if (existing.length === 0) {
        await db.query(
          "INSERT INTO products (name, category, tags, price, description, image_url, venue_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [
            p.name,
            p.category,
            JSON.stringify(p.tags),
            p.price,
            p.description,
            p.image_url,
            venueId,
          ]
        );
      } else {
        await db.query(
          "UPDATE products SET category = ?, tags = ?, price = ?, description = ?, image_url = ?, venue_id = ? WHERE name = ?",
          [
            p.category,
            JSON.stringify(p.tags),
            p.price,
            p.description,
            p.image_url,
            venueId,
            p.name,
          ]
        );
      }
    }

    console.log("Products ensured ✅");
  } catch (err) {
    console.log("DB connection failed:", err);
  }

  console.log(`Server running on port ${PORT}`);
});