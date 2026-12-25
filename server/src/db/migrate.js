import { readdir, readFile } from "node:fs/promises";
import { withTransaction } from "./pool.js";

const directory = new URL("./migrations/", import.meta.url);

// Applies new SQL files in one transaction, so a failure changes nothing
export const migrate = () =>
  withTransaction(async (client) => {
    // Makes a second process wait instead of running the same migration
    await client.query("SELECT pg_advisory_xact_lock(727274)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const { rows } = await client.query("SELECT name FROM schema_migrations");
    const applied = new Set(rows.map((row) => row.name));

    const files = (await readdir(directory)).filter((f) => f.endsWith(".sql"));
    const pending = files.sort().filter((name) => !applied.has(name));
    for (const name of pending) {
      await client.query(await readFile(new URL(name, directory), "utf8"));
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
        name,
      ]);
    }
    return pending;
  });
