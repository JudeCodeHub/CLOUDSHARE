import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/pool.js";
import { startCleanupJob } from "./jobs/cleanup.js";
import { startFileJobs } from "./jobs/fileJobs.js";

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`CloudShare API is running on http://localhost:${env.PORT}`);
});
// The default of 5 minutes would cut off large uploads on slow connections
server.requestTimeout = 60 * 60 * 1000;

const timers = [startCleanupJob(), startFileJobs()];

const shutDown = () => {
  timers.forEach(clearInterval);
  server.close(() => pool.end());
  // Don't wait forever for connections that stay open
  setTimeout(() => process.exit(0), 10_000).unref();
};
process.once("SIGINT", shutDown);
process.once("SIGTERM", shutDown);
