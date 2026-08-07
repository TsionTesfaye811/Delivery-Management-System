/**
 * Seed default admin + driver accounts for a fresh PostgreSQL database.
 * Usage: npm run seed-staff
 *
 * Public register only creates customers. Use this once after DB setup,
 * then create more drivers from the Admin → Users page.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import db from "../src/config/db.js";

const STAFF = [
  {
    name: "Admin User",
    email: "admin@speedydelivery.com",
    password: "Admin123!",
    role: "admin",
  },
  {
    name: "Demo Driver",
    email: "driver@speedydelivery.com",
    password: "Driver123!",
    role: "driver",
  },
];

async function upsertUser({ name, email, password, role }) {
  const password_hash = await bcrypt.hash(password, 10);
  const [existing] = await db.query("SELECT id, role FROM users WHERE email = ? LIMIT 1", [email]);

  if (existing.length > 0) {
    await db.query(
      "UPDATE users SET name = ?, password_hash = ?, role = ? WHERE email = ?",
      [name, password_hash, role, email]
    );
    return { email, role, password, action: "updated" };
  }

  await db.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [name, email, password_hash, role]
  );
  return { email, role, password, action: "created" };
}

async function main() {
  try {
    const conn = await db.getConnection();
    await conn.ping();
    conn.release();
  } catch (e) {
    console.error("Cannot connect to PostgreSQL. Check .env DB_* settings.");
    console.error(e.message || e);
    process.exit(1);
  }

  console.log("Seeding staff accounts…\n");
  for (const u of STAFF) {
    const result = await upsertUser(u);
    console.log(`  [${result.action}] ${result.role.padEnd(7)}  ${result.email}  /  ${result.password}`);
  }
  console.log("\nDone.");
  console.log("Web login: http://localhost:5173/login  (use Admin or Driver role if the form asks)");
  console.log("Mobile: sign in with the driver email above for the driver app.");
  await db.end();
}

main().catch(async (e) => {
  console.error(e);
  await db.end().catch(() => {});
  process.exit(1);
});
