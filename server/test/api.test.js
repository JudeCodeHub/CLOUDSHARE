import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { eventually, startTestServer } from "./helpers.js";

let server;
before(async () => {
  server = await startTestServer("api");
});
after(() => server?.stop());

const MISSING_ID = "00000000-0000-4000-8000-000000000000";

test("register, log out and log in", async () => {
  const user = server.createClient();
  assert.equal((await user.get("/api/auth/me")).status, 401);

  const details = {
    name: " Ada ",
    email: "Ada@Example.com",
    password: "password1",
  };
  const registered = await user.post("/api/auth/register", details);
  assert.equal(registered.status, 201);
  assert.match(registered.setCookie, /HttpOnly; SameSite=Lax/);
  const { created_at, id, ...profile } = registered.data.user;
  assert.deepEqual(profile, {
    name: "Ada",
    email: "Ada@Example.com",
    has_password: true,
    has_google: false,
    plan: "free",
    plan_period: null,
    plan_renews_at: null,
    plan_cancels: false,
    has_billing: false,
    avatar_url: null,
    storage_limit: 1073741824,
    storage_used: 0,
  });

  const oldCookie = user.getCookie();
  await user.post("/api/auth/logout");
  user.setCookie(oldCookie);
  assert.equal((await user.get("/api/auth/me")).status, 401);

  const login = { email: "ada@example.com", password: "password1" };
  assert.equal((await user.post("/api/auth/login", login)).status, 200);
  assert.equal((await user.get("/api/auth/me")).data.user.id, id);

  const again = await user.post("/api/auth/register", {
    ...details,
    email: "ADA@example.com",
  });
  assert.equal(again.status, 409);
});

test("invalid registration and login are rejected", async () => {
  const user = server.createClient();
  const valid = { name: "Bo", email: "bo@example.com", password: "password1" };
  const register = (changes) =>
    user.post("/api/auth/register", { ...valid, ...changes });
  assert.deepEqual((await register({ password: "short" })).data, {
    error: "Password must be at least 8 characters",
  });
  assert.equal((await register({ email: "nope" })).status, 400);
  assert.equal((await register({ name: " " })).status, 400);

  const login = await user.post("/api/auth/login", valid);
  assert.equal(login.status, 401);
  assert.deepEqual(login.data, { error: "Incorrect email or password" });
});

test("repeated wrong passwords are blocked", async () => {
  const { email } = await server.createUser();
  const attacker = server.createClient();
  const guess = () =>
    attacker.post("/api/auth/login", { email, password: "wrong" });
  for (let i = 0; i < 5; i++) assert.equal((await guess()).status, 401);
  assert.equal((await guess()).status, 429);
});

test("changing the password logs out other devices", async () => {
  const user = await server.createUser();
  const otherDevice = server.createClient();
  const login = (password) =>
    otherDevice.post("/api/auth/login", { email: user.email, password });
  assert.equal((await login("correct-password")).status, 200);

  const change = (current_password, new_password) =>
    user.post("/api/auth/password", { current_password, new_password });
  assert.equal((await change("wrong", "new-password")).status, 400);
  assert.equal((await change("correct-password", "short")).status, 400);
  assert.equal((await change("correct-password", "new-password")).status, 200);

  assert.equal((await user.get("/api/auth/me")).status, 200);
  assert.equal((await otherDevice.get("/api/auth/me")).status, 401);
  assert.equal((await login("correct-password")).status, 401);
  assert.equal((await login("new-password")).status, 200);
});

test("an expired session is rejected", async () => {
  const user = await server.createUser();
  await server.pool.query(
    "UPDATE sessions SET expires_at = now() WHERE user_id = $1",
    [user.id],
  );
  assert.equal((await user.get("/api/folders")).status, 401);
});

test("folders: choose and change the icon and color", async () => {
  const user = await server.createUser();
  const plain = await user.createFolder("Plain");
  assert.deepEqual([plain.icon, plain.color], ["Folder", "green"]);

  const { data } = await user.post("/api/folders", {
    name: "Music",
    icon: "Music",
    color: "violet",
  });
  const rename = async (body) =>
    (await user.patch(`/api/folders/${data.folder.id}/rename`, body)).data
      .folder;
  const renamed = await rename({ name: "Songs" });
  assert.deepEqual([renamed.icon, renamed.color], ["Music", "violet"]);
  const changed = await rename({ name: "Songs", icon: "Star", color: "red" });
  assert.deepEqual([changed.icon, changed.color], ["Star", "red"]);

  for (const look of [{ icon: "<svg>" }, { color: "url(x)" }]) {
    const res = await user.post("/api/folders", { name: "Bad", ...look });
    assert.equal(res.status, 400);
  }
});

test("folders: the list says how many items are inside", async () => {
  const user = await server.createUser();
  const work = await user.createFolder("Work");
  await user.createFolder("Old", work.id);
  const count = async () =>
    (await user.get("/api/folders?parent_id=null")).data.folders[0].item_count;
  assert.equal(await count(), 1);

  const { data } = await user.get(`/api/folders?parent_id=${work.id}`);
  await user.post("/api/items/trash", {
    folder_ids: [data.folders[0].id],
    file_ids: [],
  });
  assert.equal(await count(), 0);
});

test("files: the list can be asked for in pages", async () => {
  const user = await server.createUser();
  await user.upload(["a.txt", "b.txt", "c.txt"].map((name) => [name, "x"]));
  const page = (query) => user.names(`/api/files?${query}`, "files");

  assert.deepEqual(await page("limit=2"), ["a.txt", "b.txt"]);
  assert.deepEqual(await page("limit=2&offset=2"), ["c.txt"]);
  assert.equal((await page("")).length, 3);
  assert.equal((await user.get("/api/files?limit=0")).status, 400);
  assert.equal((await user.get("/api/files?offset=-1")).status, 400);
});

test("folders: create, open, rename, move and search", async () => {
  const user = await server.createUser();
  const a = await user.createFolder("Alpha");
  const b = await user.createFolder("Beta", a.id);
  const c = await user.createFolder("100%_done", b.id);

  assert.deepEqual(await user.names("/api/folders?parent_id=null", "folders"), [
    "Alpha",
  ]);
  assert.equal((await user.get("/api/folders")).data.folders.length, 3);
  assert.deepEqual(await user.names("/api/folders?search=%25_D", "folders"), [
    "100%_done",
  ]);
  assert.deepEqual(await user.names("/api/folders?sort=name_desc", "folders"), [
    "Beta",
    "Alpha",
    "100%_done",
  ]);
  assert.equal((await user.get("/api/folders?sort=name;drop")).status, 400);

  const opened = await user.get(`/api/folders/${c.id}`);
  assert.deepEqual(opened.data.breadcrumbs, [
    { id: a.id, name: "Alpha" },
    { id: b.id, name: "Beta" },
  ]);

  const renamed = await user.patch(`/api/folders/${a.id}/rename`, {
    name: "  Work ",
  });
  assert.equal(renamed.data.folder.name, "Work");
  assert.equal(
    (await user.patch(`/api/folders/${a.id}/rename`, { name: " " })).status,
    400,
  );

  for (const target_parent of [a.id, c.id]) {
    const res = await user.patch(`/api/folders/${a.id}/move`, {
      target_parent,
    });
    assert.equal(res.status, 400);
  }
  await user.patch(`/api/folders/${c.id}/move`, { target_parent: null });
  assert.deepEqual(
    (await user.get(`/api/folders/${c.id}`)).data.breadcrumbs,
    [],
  );
});

test("two folders can't be moved into each other at the same time", async () => {
  const user = await server.createUser();
  const [a, b] = [await user.createFolder("A"), await user.createFolder("B")];
  const results = await Promise.all([
    user.patch(`/api/folders/${a.id}/move`, { target_parent: b.id }),
    user.patch(`/api/folders/${b.id}/move`, { target_parent: a.id }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
});

test("files: upload, list, download, rename and move", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("Docs");
  // Larger than one 5 MB part, to cover multipart uploads
  const big = Buffer.alloc(6 * 1024 * 1024, "x");
  const uploaded = await user.upload(
    [
      ["résumé 日本.txt", "hello"],
      ["big.png", big, "image/png"],
      ["empty.txt", ""],
    ],
    folder.id,
  );
  assert.equal(uploaded.status, 201);
  const [text, image] = uploaded.data.files;
  assert.equal(text.name, "résumé 日本.txt");
  assert.equal(text.folder_id, folder.id);
  assert.equal("s3_key" in text, false);

  const listUrl = `/api/files?folder_id=${folder.id}`;
  assert.deepEqual(await user.names(`${listUrl}&sort=size_desc`, "files"), [
    "big.png",
    "résumé 日本.txt",
    "empty.txt",
  ]);
  assert.deepEqual(await user.names("/api/files?folder_id=null", "files"), []);
  assert.deepEqual(await user.names("/api/files?search=BIG", "files"), [
    "big.png",
  ]);
  assert.equal(
    (await user.get("/api/auth/me")).data.user.storage_used,
    big.length + 5,
  );

  const textUrls = (await user.get(`/api/files/${text.id}/preview`)).data;
  assert.equal(textUrls.preview_url, null);
  const download = await fetch(textUrls.download_url);
  assert.equal(await download.text(), "hello");
  assert.equal(
    download.headers.get("content-disposition"),
    `attachment; filename*=UTF-8''${encodeURIComponent(text.name)}`,
  );
  const imageUrls = (await user.get(`/api/files/${image.id}/preview`)).data;
  const preview = await fetch(imageUrls.preview_url);
  assert.equal(preview.headers.get("content-type"), "image/png");
  assert.match(preview.headers.get("content-disposition"), /^inline/);
  assert.ok(big.equals(Buffer.from(await preview.arrayBuffer())));

  await user.patch(`/api/files/${text.id}/rename`, { name: "cv.txt" });
  await user.patch(`/api/files/${text.id}/move`, { target_folder: null });
  assert.deepEqual(await user.names("/api/files?folder_id=null", "files"), [
    "cv.txt",
  ]);
});

test("rejected uploads leave nothing behind", async () => {
  const user = await server.createUser();
  const tooBig = Buffer.alloc(9 * 1024 * 1024);
  assert.equal(
    (
      await user.upload([
        ["ok.txt", "ok"],
        ["big.bin", tooBig],
      ])
    ).status,
    413,
  );
  assert.equal((await user.upload([["a.txt", "a"]], MISSING_ID)).status, 404);
  assert.equal((await user.upload([])).status, 400);

  await server.pool.query("UPDATE users SET storage_limit = 10 WHERE id = $1", [
    user.id,
  ]);
  assert.equal((await user.upload([["a.txt", "x".repeat(11)]])).status, 413);
  // Each fits alone, but not both
  const results = await Promise.all([
    user.upload([["a.txt", "x".repeat(6)]]),
    user.upload([["b.txt", "x".repeat(6)]]),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 413]);
  assert.equal((await user.get("/api/files")).data.files.length, 1);
  await eventually(async () => {
    const { rowCount } = await server.pool.query(
      "SELECT 1 FROM deleted_objects",
    );
    return rowCount === 0;
  });
});

test("trash: a folder takes its contents along and brings them back", async () => {
  const user = await server.createUser();
  const outer = await user.createFolder("Outer");
  const inner = await user.createFolder("Inner", outer.id);
  const { data } = await user.upload(
    [
      ["early.txt", "1"],
      ["late.txt", "2"],
    ],
    inner.id,
  );
  const early = data.files[0];

  await user.delete(`/api/files/${early.id}`);
  await user.delete(`/api/folders/${outer.id}`);
  assert.equal((await user.get(`/api/folders/${inner.id}`)).status, 404);
  assert.deepEqual(await user.names("/api/files", "files"), []);
  assert.deepEqual(await user.names("/api/trash", "folders"), ["Outer"]);
  assert.deepEqual(await user.names("/api/trash", "files"), ["early.txt"]);
  assert.equal(await user.createFolder("New", inner.id), undefined);

  // Its folder is in trash, so it goes to My Drive
  const restored = await user.post(`/api/files/${early.id}/restore`);
  assert.equal(restored.data.file.folder_id, null);
  await user.delete(`/api/files/${early.id}`);

  await user.post(`/api/folders/${outer.id}/restore`);
  assert.deepEqual(
    await user.names(`/api/files?folder_id=${inner.id}`, "files"),
    ["late.txt"],
  );
  assert.deepEqual(await user.names("/api/trash", "files"), ["early.txt"]);
});

test("permanent deletes free up space and remove the stored files", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("Old");
  const { data } = await user.upload([["in.txt", "12345"]], folder.id);
  const { download_url } = (
    await user.get(`/api/files/${data.files[0].id}/preview`)
  ).data;

  assert.equal(
    (await user.delete(`/api/folders/${folder.id}/permanent`)).status,
    404,
  );
  await user.delete(`/api/folders/${folder.id}`);
  assert.equal((await user.get("/api/auth/me")).data.user.storage_used, 5);
  assert.equal(
    (await user.delete(`/api/folders/${folder.id}/permanent`)).status,
    200,
  );
  assert.equal((await user.get("/api/auth/me")).data.user.storage_used, 0);
  await eventually(async () => (await fetch(download_url)).status === 404);

  const kept = (
    await user.upload([
      ["keep.txt", "1"],
      ["gone.txt", "2"],
    ])
  ).data.files;
  await user.delete(`/api/files/${kept[1].id}`);
  await user.delete("/api/trash/empty");
  assert.deepEqual((await user.get("/api/trash")).data, {
    folders: [],
    files: [],
  });
  assert.deepEqual(await user.names("/api/files", "files"), ["keep.txt"]);
});

test("share links: create, open, trash and revoke", async () => {
  const user = await server.createUser();
  const visitor = server.createClient();
  const folder = await user.createFolder("Shared");
  const inner = await user.createFolder("Inner", folder.id);
  await user.upload(
    [
      ["pic.png", "png", "image/png"],
      ["page.html", "<b>", "text/html"],
    ],
    inner.id,
  );

  const body = {
    resource_type: "folder",
    resource_id: folder.id,
    permission: "view",
  };
  const created = await user.post("/api/shares", body);
  assert.equal(created.status, 201);
  const { share } = created.data;
  const repeated = await user.post("/api/shares", {
    ...body,
    permission: "download",
  });
  assert.equal(repeated.data.is_existing, true);
  assert.equal(repeated.data.share.id, share.id);
  assert.equal(repeated.data.share.permission, "view");

  const url = `/api/shares/access/${share.token}`;
  const { data } = await visitor.get(url);
  assert.equal(
    data.owner.name,
    (await user.get("/api/auth/me")).data.user.name,
  );
  assert.deepEqual(
    data.files.map((f) => f.name),
    ["page.html", "pic.png"],
  );
  const viewOnly = await visitor.post(`${url}/download`, {
    file_id: data.files[0].id,
  });
  assert.equal(viewOnly.status, 403);
  assert.equal(data.files[0].preview_url, null);
  assert.equal(await (await fetch(data.files[1].preview_url)).text(), "png");
  assert.doesNotMatch(
    JSON.stringify(data.files.map(({ preview_url, ...f }) => f)),
    /s3_key|owner_id/,
  );

  const [listed] = (await user.get("/api/shares")).data.shares;
  assert.equal(listed.access_count, 1);
  assert.deepEqual(listed.resource, {
    id: folder.id,
    name: "Shared",
    mime_type: null,
    size: null,
    icon: "Folder",
    color: "green",
  });

  await user.delete(`/api/folders/${folder.id}`);
  assert.equal((await visitor.get(url)).status, 404);
  assert.deepEqual((await user.get("/api/shares")).data.shares, []);
  await user.post(`/api/folders/${folder.id}/restore`);
  assert.equal((await visitor.get(url)).status, 200);
  await user.delete(`/api/shares/${share.id}`);
  assert.equal((await visitor.get(url)).status, 404);
});

test("share links expire", async () => {
  const user = await server.createUser();
  const [file] = (await user.upload([["a.txt", "a"]])).data.files;
  const body = {
    resource_type: "file",
    resource_id: file.id,
    permission: "download",
  };
  const past = new Date(Date.now() - 1000).toISOString();
  assert.equal(
    (await user.post("/api/shares", { ...body, expires_at: past })).status,
    400,
  );

  const soon = new Date(Date.now() + 60_000).toISOString();
  const { share } = (
    await user.post("/api/shares", { ...body, expires_at: soon })
  ).data;
  const url = `/api/shares/access/${share.token}`;
  const opened = await server.createClient().get(url);
  assert.equal(opened.data.downloads_left, null);
  const download = await server
    .createClient()
    .post(`${url}/download`, { file_id: file.id });
  assert.equal(await (await fetch(download.data.download_url)).text(), "a");
  await server.pool.query(
    "UPDATE shares SET expires_at = now() WHERE id = $1",
    [share.id],
  );
  assert.equal((await server.createClient().get(url)).status, 404);
});

test("share links with a password", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("Private plans");
  const [file] = (await user.upload([["plan.txt", "p"]], folder.id)).data.files;
  const body = {
    resource_type: "folder",
    resource_id: folder.id,
    permission: "download",
  };
  assert.equal(
    (await user.post("/api/shares", { ...body, password: "abc" })).status,
    400,
  );
  const { share } = (
    await user.post("/api/shares", { ...body, password: "open sesame" })
  ).data;
  assert.equal(share.has_password, true);
  assert.equal("password_hash" in share, false);

  const visitor = server.createClient();
  const url = `/api/shares/access/${share.token}`;
  const unlock = (password) => visitor.post(`${url}/unlock`, { password });
  const download = () => visitor.post(`${url}/download`, { file_id: file.id });

  // Locked: no name, no download, no counted view
  assert.deepEqual((await visitor.get(url)).data, { requires_password: true });
  assert.equal((await download()).status, 403);
  assert.equal((await unlock("wrong")).status, 403);
  assert.equal((await user.get("/api/shares")).data.shares[0].access_count, 0);

  const unlocked = await unlock("open sesame");
  assert.match(unlocked.setCookie, new RegExp(`Path=${url};.*HttpOnly`));
  assert.equal((await visitor.get(url)).data.folder.name, "Private plans");
  assert.equal((await download()).status, 200);

  // A forged or extended cookie does not work
  const cookie = visitor.getCookie();
  const [, signature] = cookie.split(".");
  visitor.setCookie(`cloudshare_unlock=${Date.now() + 9e9}.${signature}`);
  assert.deepEqual((await visitor.get(url)).data, { requires_password: true });
  visitor.setCookie(cookie);

  // Editing keeps the password unless a new one is sent, which ends the unlock
  const edit = (changes) =>
    user.patch(`/api/shares/${share.id}`, {
      permission: "download",
      ...changes,
    });
  assert.equal((await edit({})).data.share.token, share.token);
  assert.equal((await visitor.get(url)).data.resource_type, "folder");
  await edit({ password: "new secret" });
  assert.deepEqual((await visitor.get(url)).data, { requires_password: true });
  assert.equal((await edit({ password: null })).data.share.has_password, false);
  assert.equal((await visitor.get(url)).data.resource_type, "folder");
});

test("guessing the password of a share link is blocked", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("F");
  const { share } = (
    await user.post("/api/shares", {
      resource_type: "folder",
      resource_id: folder.id,
      permission: "view",
      password: "secret",
    })
  ).data;
  const visitor = server.createClient();
  const guess = (password) =>
    visitor.post(`/api/shares/access/${share.token}/unlock`, { password });
  for (let i = 0; i < 5; i++) assert.equal((await guess("nope")).status, 403);
  assert.equal((await guess("secret")).status, 429);
});

test("download limits are exact", async () => {
  const user = await server.createUser();
  const [file] = (await user.upload([["pic.png", "x", "image/png"]])).data
    .files;
  const body = {
    resource_type: "file",
    resource_id: file.id,
    permission: "download",
  };
  const { share } = (
    await user.post("/api/shares", { ...body, max_downloads: 3 })
  ).data;
  const url = `/api/shares/access/${share.token}`;
  const visitor = server.createClient();

  const opened = (await visitor.get(url)).data;
  assert.equal(opened.downloads_left, 3);
  assert.equal(opened.file.preview_url, null);

  const download = () =>
    server.createClient().post(`${url}/download`, { file_id: file.id });
  const results = await Promise.all(Array.from({ length: 12 }, download));
  assert.equal(results.filter((r) => r.status === 200).length, 3);
  assert.equal(results.filter((r) => r.status === 410).length, 9);
  assert.deepEqual((await visitor.get(url)).data, {
    error: "This link has reached its download limit",
  });

  // Raising the limit keeps the count
  const edit = (changes) =>
    user.patch(`/api/shares/${share.id}`, {
      permission: "download",
      ...changes,
    });
  assert.equal((await edit({ max_downloads: 5 })).data.share.download_count, 3);
  assert.equal((await visitor.get(url)).data.downloads_left, 2);

  // Limits make no sense for folders or view-only links
  assert.equal(
    (await edit({ permission: "view", max_downloads: 5 })).status,
    400,
  );
  assert.equal((await edit({ max_downloads: 0 })).status, 400);
  const folder = await user.createFolder("F");
  const folderShare = {
    ...body,
    resource_type: "folder",
    resource_id: folder.id,
  };
  assert.equal(
    (await user.post("/api/shares", { ...folderShare, max_downloads: 1 }))
      .status,
    400,
  );
});

test("a shared folder only gives out its own files", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("Shared");
  const [secret] = (await user.upload([["secret.txt", "s"]])).data.files;
  const { share } = (
    await user.post("/api/shares", {
      resource_type: "folder",
      resource_id: folder.id,
      permission: "download",
    })
  ).data;
  const res = await server
    .createClient()
    .post(`/api/shares/access/${share.token}/download`, { file_id: secret.id });
  assert.equal(res.status, 404);
});

test("users can't reach each other's items", async () => {
  const owner = await server.createUser();
  const other = await server.createUser();
  const folder = await owner.createFolder("Private");
  const trashed = await owner.createFolder("Trashed");
  await owner.delete(`/api/folders/${trashed.id}`);
  const [file] = (await owner.upload([["secret.txt", "s"]], folder.id)).data
    .files;
  const share = (
    await owner.post("/api/shares", {
      resource_type: "file",
      resource_id: file.id,
      permission: "view",
    })
  ).data.share;
  const own = await other.createFolder("Own");
  const [ownFile] = (await other.upload([["own.txt", "o"]])).data.files;

  const attempts = [
    other.get(`/api/folders/${folder.id}`),
    other.patch(`/api/folders/${folder.id}/rename`, { name: "x" }),
    other.patch(`/api/folders/${folder.id}/move`, { target_parent: own.id }),
    other.patch(`/api/folders/${own.id}/move`, { target_parent: folder.id }),
    other.post("/api/folders", { name: "x", parent_id: folder.id }),
    other.delete(`/api/folders/${folder.id}`),
    other.post(`/api/folders/${trashed.id}/restore`),
    other.delete(`/api/folders/${trashed.id}/permanent`),
    other.get(`/api/files/${file.id}/preview`),
    other.patch(`/api/files/${file.id}/rename`, { name: "x" }),
    other.patch(`/api/files/${file.id}/move`, { target_folder: own.id }),
    other.patch(`/api/files/${ownFile.id}/move`, { target_folder: folder.id }),
    other.delete(`/api/files/${file.id}`),
    other.upload([["x.txt", "x"]], folder.id),
    other.post("/api/shares", {
      resource_type: "file",
      resource_id: file.id,
      permission: "view",
    }),
    other.delete(`/api/shares/${share.id}`),
    other.patch(`/api/shares/${share.id}`, { permission: "view" }),
  ];
  assert.deepEqual(
    (await Promise.all(attempts)).map((r) => r.status),
    attempts.map(() => 404),
  );
  assert.deepEqual(
    await other.names(`/api/files?folder_id=${folder.id}`, "files"),
    [],
  );
  assert.deepEqual(await owner.names("/api/files", "files"), ["secret.txt"]);
});

test("bad requests get a JSON error", async () => {
  const res = await fetch(`${server.baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{broken",
  });
  assert.equal(res.status, 400);
  assert.equal(typeof (await res.json()).error, "string");
  const user = await server.createUser();
  assert.equal((await user.get("/api/nope")).status, 404);
  assert.equal((await user.get("/api/folders/not-an-id")).status, 400);
  assert.equal((await server.createClient().get("/api/health")).status, 200);
});
