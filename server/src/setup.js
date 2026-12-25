import { migrate } from "./db/migrate.js";
import { pool } from "./db/pool.js";
import { ensureBucket } from "./storage/s3.js";

// Prepares the database and the storage bucket. Safe to run more than once.
try {
  const applied = await migrate();
  console.log(
    applied.length > 0
      ? `Applied migrations: ${applied.join(", ")}`
      : "Database is up to date",
  );
  await ensureBucket();
  console.log("Storage bucket is ready");
} catch (error) {
  console.error("Setup failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
