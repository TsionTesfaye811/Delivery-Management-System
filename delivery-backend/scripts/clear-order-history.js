/**
 * Deletes all orders (order_items + deliveries cascade), resets order-related AUTO_INCREMENT.
 * Usage: from delivery-backend folder: node scripts/clear-order-history.js
 */
import "dotenv/config";
import db from "../src/config/db.js";

async function main() {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM orders");
    await conn.query("ALTER TABLE orders AUTO_INCREMENT = 1");
    await conn.query("ALTER TABLE order_items AUTO_INCREMENT = 1");
    await conn.query("ALTER TABLE deliveries AUTO_INCREMENT = 1");
    await conn.commit();
    console.log("OK: All order history cleared (orders, order_items, deliveries).");
  } catch (e) {
    await conn.rollback();
    console.error(e);
    process.exitCode = 1;
  } finally {
    conn.release();
    await db.end();
  }
}

main();
