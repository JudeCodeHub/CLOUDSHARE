import pg from "pg";
import { env } from "../config/env.js";
import { HttpError } from "../lib/errors.js";

// Return BIGINT as a number. File sizes stay far below Number.MAX_SAFE_INTEGER.
pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL });

// An idle connection can drop at any time; the pool replaces it
pool.on("error", (error) => console.error("Database connection lost:", error));

export const query = (text, params) => pool.query(text, params);

export const withTransaction = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    client.release();
    return result;
  } catch (error) {
    // If even the rollback fails, the connection is broken: discard it
    const rollbackError = await client.query("ROLLBACK").then(
      () => undefined,
      (e) => e,
    );
    client.release(rollbackError);
    throw error;
  }
};

// Runs a transaction that is the only one changing this user's drive. That keeps
// the storage limit exact, and stops parallel requests from putting items into a
// folder being deleted or moving two folders into each other.
export const withUserLock = (userId, fn) =>
  withTransaction(async (client) => {
    const { rowCount } = await client.query(
      "SELECT 1 FROM users WHERE id = $1 FOR UPDATE",
      [userId],
    );
    if (rowCount === 0) throw new HttpError(401, "Please log in");
    return fn(client);
  });
