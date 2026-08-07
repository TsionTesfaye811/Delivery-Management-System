/**
 * Deletes all orders (order_items + deliveries cascade) and resets related sequences.
 * Usage: from delivery-backend folder: npm run clear-orders
 */
import "dotenv/config";
import db from "../src/config/db.js";

async function main() {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM orders");
    await conn.query("ALTER SEQUENCE IF EXISTS orders_id_seq RESTART WITH 1");
    await conn.query("ALTER SEQUENCE IF EXISTS order_items_id_seq RESTART WITH 1");
    await conn.query("ALTER SEQUENCE IF EXISTS deliveries_id_seq RESTART WITH 1");
    await conn.query("ALTER SEQUENCE IF EXISTS driver_order_list_hides_id_seq RESTART WITH 1");
    await conn.query("ALTER SEQUENCE IF EXISTS driver_delivery_issues_id_seq RESTART WITH 1");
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
