import assert from "node:assert/strict";
import pg from "pg";

// The tests use their own database and bucket, never the development ones
const databaseUrl = new URL(
  process.env.TEST_DATABASE_URL ??
    "postgres://cloudshare:cloudshare@localhost:5432/cloudshare_test",
);
if (!/^\/\w+_test$/.test(databaseUrl.pathname)) {
  throw new Error("The test database name must end with _test");
}

Object.assign(process.env, {
  NODE_ENV: "test",
  S3_ENDPOINT: process.env.TEST_S3_ENDPOINT ?? "http://localhost:9000",
  S3_REGION: "us-east-1",
  S3_BUCKET: "cloudshare-test",
  S3_ACCESS_KEY_ID: "cloudshare",
  S3_SECRET_ACCESS_KEY: "cloudshare-secret",
  S3_FORCE_PATH_STYLE: "true",
  MAX_FILE_SIZE_MB: "8",
  AUTH_RATE_LIMIT: "5",
  // Never real services: the tests that need them answer the calls themselves
  RESEND_API_KEY: "test-key",
  CLIENT_URL: "http://localhost:5173",
  GOOGLE_CLIENT_ID: "test-client",
  GOOGLE_CLIENT_SECRET: "test-secret",
  GROQ_API_KEY: "test-key",
  STRIPE_SECRET_KEY: "sk_test_fake",
  STRIPE_WEBHOOK_SECRET: "whsec_test",
  // Lets each test user have its own address, and so its own rate limit
  TRUST_PROXY: "1",
});

export const eventually = async (check) => {
  const deadline = Date.now() + 10_000;
  while (!(await check())) {
    assert.ok(Date.now() < deadline, "Timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
};

const createDatabase = async (databaseName) => {
  const adminUrl = new URL(databaseUrl);
  adminUrl.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: adminUrl.href });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${databaseName} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${databaseName}`);
  await admin.end();
};

// Every suite gets its own database, so test files can run at the same time
export const startTestServer = async (suite) => {
  databaseUrl.pathname = databaseUrl.pathname.replace(
    /_test$/,
    `_${suite}_test`,
  );
  process.env.DATABASE_URL = databaseUrl.href;
  await createDatabase(databaseUrl.pathname.slice(1));
  const { migrate } = await import("../src/db/migrate.js");
  const { ensureBucket } = await import("../src/storage/s3.js");
  const { pool } = await import("../src/db/pool.js");
  const { app } = await import("../src/app.js");
  const { attachSocket } = await import("../src/realtime/socket.js");
  await Promise.all([migrate(), ensureBucket()]);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const io = attachSocket(server);
  const baseUrl = `http://localhost:${server.address().port}`;
  let clients = 0;

  // A browser-like client that remembers its session cookie
  const createClient = () => {
    const address = `10.0.0.${++clients}`;
    let cookie;
    const request = async (method, path, body) => {
      const isForm = body instanceof FormData;
      const res = await fetch(baseUrl + path, {
        method,
        headers: {
          "x-forwarded-for": address,
          ...(cookie && { cookie }),
          ...(body && !isForm && { "content-type": "application/json" }),
        },
        body: isForm ? body : body && JSON.stringify(body),
      });
      const setCookie = res.headers.getSetCookie()[0];
      if (setCookie) cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json(), setCookie };
    };
    const client = {
      get: (path) => request("GET", path),
      post: (path, body) => request("POST", path, body),
      patch: (path, body) => request("PATCH", path, body),
      delete: (path) => request("DELETE", path),
      getCookie: () => cookie,
      setCookie: (value) => (cookie = value),
      createFolder: async (name, parent_id = null) =>
        (await client.post("/api/folders", { name, parent_id })).data.folder,
      // files: [[name, content, type]]
      upload: (files, folderId) => {
        const form = new FormData();
        for (const [name, content, type = "text/plain"] of files) {
          form.append("files", new File([content], name, { type }));
        }
        if (folderId) form.append("folder_id", folderId);
        return client.post("/api/files/upload", form);
      },
      names: async (path, key) =>
        (await client.get(path)).data[key].map((item) => item.name),
    };
    return client;
  };

  let users = 0;
  const createUser = async () => {
    const client = createClient();
    client.email = `user${++users}@example.com`;
    const { data } = await client.post("/api/auth/register", {
      name: `User ${users}`,
      email: client.email,
      password: "correct-password",
    });
    client.id = data.user.id;
    return client;
  };

  const stop = async () => {
    await new Promise((resolve) => io.close(resolve));
    await pool.end();
  };

  return { baseUrl, pool, createClient, createUser, stop };
};
