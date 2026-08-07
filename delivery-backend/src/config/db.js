import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

/**
 * mysql2-compatible thin wrapper over node-postgres.
 * - `?` placeholders → `$1, $2, …`
 * - `query()` returns `[rows]` for SELECT (and `[ResultHeader]` for writes)
 * - INSERT without RETURNING automatically appends `RETURNING id` for insertId
 */
function toPgParams(sql) {
  let i = 0;
  return String(sql).replace(/\?/g, () => `$${++i}`);
}

function isSelectLike(sql) {
  const s = String(sql).trim().toLowerCase();
  return (
    s.startsWith("select") ||
    s.startsWith("with") ||
    s.startsWith("show") ||
    s.startsWith("explain")
  );
}

function isInsert(sql) {
  return /^\s*insert\s+into/i.test(String(sql));
}

async function runQuery(client, sql, params = []) {
  let text = toPgParams(sql);
  const inserting = isInsert(text);
  if (inserting && !/\breturning\b/i.test(text)) {
    text = `${text.replace(/;?\s*$/, "")} RETURNING id`;
  }

  const result = await client.query(text, params);

  if (isSelectLike(sql)) {
    return [result.rows, result];
  }

  if (inserting) {
    return [
      {
        insertId: result.rows[0]?.id ?? null,
        affectedRows: result.rowCount ?? 0,
      },
      result,
    ];
  }

  return [
    {
      insertId: 0,
      affectedRows: result.rowCount ?? 0,
    },
    result,
  ];
}

function wrapClient(client) {
  return {
    query: (sql, params) => runQuery(client, sql, params),
    beginTransaction: () => client.query("BEGIN"),
    commit: () => client.query("COMMIT"),
    rollback: () => client.query("ROLLBACK"),
    release: () => client.release(),
    ping: async () => {
      await client.query("SELECT 1");
    },
  };
}

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
});

const db = {
  query: (sql, params) => runQuery(pool, sql, params),
  getConnection: async () => wrapClient(await pool.connect()),
  end: () => pool.end(),
  pool,
};

export default db;
