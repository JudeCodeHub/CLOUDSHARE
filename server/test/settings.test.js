import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { describeDevice } from "../src/lib/device.js";
import { eventually, startTestServer } from "./helpers.js";

let server;
before(async () => {
  server = await startTestServer("settings");
});
after(() => server?.stop());

const login = async (user, password = "correct-password") => {
  const client = server.createClient();
  const { status } = await client.post("/api/auth/login", {
    email: user.email,
    password,
  });
  return { client, status };
};
const getSessions = async (user) =>
  (await user.get("/api/auth/sessions")).data.sessions;

test("the name can be changed", async () => {
  const user = await server.createUser();
  const saved = await user.patch("/api/auth/profile", { name: "  Nila  " });
  assert.equal(saved.data.user.name, "Nila");
  assert.equal((await user.get("/api/auth/me")).data.user.name, "Nila");
  assert.equal(
    (await user.patch("/api/auth/profile", { name: " " })).status,
    400,
  );
  const stranger = server.createClient();
  assert.equal(
    (await stranger.patch("/api/auth/profile", { name: "Nila" })).status,
    401,
  );
});

test("devices are listed, and can be logged out", async () => {
  const user = await server.createUser();
  const [second, third] = [await login(user), await login(user)];
  const sessions = await getSessions(user);
  assert.deepEqual(
    sessions.map((session) => session.is_current),
    [true, false, false],
  );
  // The secret parts stay on the server
  assert.deepEqual(Object.keys(sessions[0]).sort(), [
    "created_at",
    "device",
    "id",
    "is_current",
    "is_mobile",
  ]);

  const other = await server.createUser();
  const remove = (client, id) => client.delete(`/api/auth/sessions/${id}`);
  assert.equal((await remove(other, sessions[1].id)).status, 404);
  assert.equal((await remove(user, sessions[0].id)).status, 404);
  assert.equal((await remove(user, sessions[1].id)).status, 200);
  // The newest login comes first
  assert.equal((await third.client.get("/api/auth/me")).status, 401);
  assert.equal((await second.client.get("/api/auth/me")).status, 200);

  assert.equal((await user.delete("/api/auth/sessions")).status, 200);
  assert.equal((await second.client.get("/api/auth/me")).status, 401);
  assert.equal((await getSessions(user)).length, 1);
  assert.equal((await getSessions(other)).length, 1);
});

test("devices get a readable name", () => {
  const chrome = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0";
  const names = {
    [`Mozilla/5.0 (X11; Linux x86_64) ${chrome} Safari/537.36`]:
      "Chrome on Linux",
    [`Mozilla/5.0 (Windows NT 10.0) ${chrome} Safari/537.36 Edg/140.0.0.0`]:
      "Edge on Windows",
    [`Mozilla/5.0 (Linux; Android 15) ${chrome} Mobile Safari/537.36`]:
      "Chrome on Android",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1":
      "Safari on iPhone",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 15.0; rv:140.0) Gecko/20100101 Firefox/140.0":
      "Firefox on Mac",
    "CloudShare/1.0 (Android)": "CloudShare app on Android",
  };
  for (const [userAgent, name] of Object.entries(names)) {
    assert.equal(describeDevice(userAgent), name);
  }
  assert.equal(describeDevice("curl/8.0"), null);
  assert.equal(describeDevice(null), null);
});

test("used storage is split by kind of file", async () => {
  const user = await server.createUser();
  const { data } = await user.upload([
    ["a.txt", "12345"],
    ["b.pdf", "123", "application/pdf"],
    ["c.mp4", "1234", "video/mp4"],
    ["d.zip", "12", "application/zip"],
  ]);
  await user.delete(`/api/files/${data.files[0].id}`);

  const storage = (await user.get("/api/auth/storage")).data;
  assert.deepEqual(storage, {
    kinds: [
      { kind: "images", size: 0, file_count: 0 },
      { kind: "videos", size: 4, file_count: 1 },
      { kind: "documents", size: 8, file_count: 2 },
      { kind: "other", size: 2, file_count: 1 },
    ],
    trashed_size: 5,
  });
  const { storage_used } = (await user.get("/api/auth/me")).data.user;
  assert.equal(storage_used, 14);
});

test("usage counts today's questions and the open requests", async () => {
  const user = await server.createUser();
  const getCounts = async () => {
    const { data } = await user.get("/api/auth/usage");
    const { limits, ...counts } = data;
    return counts;
  };
  const { limits } = (await user.get("/api/auth/usage")).data;
  assert.equal(limits.file_requests, 2);
  // The tests run with a lower cap than the free plan's 100 MB
  assert.equal(limits.file_size_mb, 8);
  assert.deepEqual(await getCounts(), {
    ai_requests_today: 0,
    open_file_requests: 0,
  });

  const folder = await user.createFolder("Work");
  const create = (title) =>
    user.post("/api/requests", { title, folder_id: folder.id });
  await create("Open");
  const { data } = await create("Closed");
  await user.patch(`/api/requests/${data.request.id}`, { is_closed: true });
  await server.pool.query(
    `INSERT INTO ai_requests (user_id, day, count)
     VALUES ($1, current_date, 1), ($1, current_date - 2, 5)`,
    [user.id],
  );
  assert.deepEqual(await getCounts(), {
    ai_requests_today: 1,
    open_file_requests: 1,
  });
});

test("a deleted account takes everything with it", async () => {
  const user = await server.createUser();
  const other = await server.createUser();
  await other.upload([["keep.txt", "keep"]]);
  const folder = await user.createFolder("Photos");
  const { data } = await user.upload([["a.txt", "hello"]], folder.id);
  await user.post("/api/shares", { folder_id: folder.id, permission: "view" });
  await user.post("/api/requests", { title: "Work", folder_id: folder.id });
  const form = new FormData();
  const picture = await sharp({
    create: { width: 9, height: 9, channels: 3, background: "#27c45e" },
  })
    .png()
    .toBuffer();
  form.append("avatar", new File([picture], "me.png"));
  const { avatar_url } = (await user.post("/api/auth/avatar", form)).data.user;
  const preview = await user.get(`/api/files/${data.files[0].id}/preview`);
  const { download_url } = preview.data;
  assert.equal((await fetch(download_url)).status, 200);
  assert.equal((await fetch(avatar_url)).status, 200);

  const remove = (body) => user.post("/api/auth/delete-account", body);
  assert.equal((await remove({})).status, 400);
  assert.equal((await remove({ password: "wrong" })).status, 400);
  assert.equal((await remove({ email: user.email })).status, 400);
  assert.equal((await user.get("/api/auth/me")).status, 200);

  assert.equal((await remove({ password: "correct-password" })).status, 200);
  assert.equal((await user.get("/api/auth/me")).status, 401);
  assert.equal((await login(user)).status, 401);
  await eventually(async () => (await fetch(download_url)).status === 404);
  await eventually(async () => (await fetch(avatar_url)).status === 404);
  for (const table of ["files", "folders", "shares", "file_requests"]) {
    const { rowCount } = await server.pool.query(
      `SELECT 1 FROM ${table} WHERE owner_id = $1`,
      [user.id],
    );
    assert.equal(rowCount, 0, table);
  }
  assert.deepEqual(await other.names("/api/files?folder_id=null", "files"), [
    "keep.txt",
  ]);
});

test("people without a password confirm with their email", async () => {
  const user = await server.createUser();
  await server.pool.query(
    "UPDATE users SET password_hash = NULL, google_id = 'g1' WHERE id = $1",
    [user.id],
  );
  const { has_google } = (await user.get("/api/auth/me")).data.user;
  assert.equal(has_google, true);
  const remove = (email) => user.post("/api/auth/delete-account", { email });
  assert.equal((await remove("else@example.com")).status, 400);
  assert.equal((await remove(user.email.toUpperCase())).status, 200);
});
