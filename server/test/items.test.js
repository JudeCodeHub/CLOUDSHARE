import { io as connect } from "socket.io-client";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { eventually, startTestServer } from "./helpers.js";

let server;
let directory;
before(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "cloudshare-zip-"));
  server = await startTestServer("items");
});
after(async () => {
  await rm(directory, { recursive: true, force: true });
  await server?.stop();
});

const uploadTo = async (user, folder, ...names) => {
  const files = names.map((name) => [name, `content of ${name}`]);
  return (await user.upload(files, folder?.id)).data.files;
};
const select = (folders, files) => ({
  folder_ids: folders.map((item) => item.id),
  file_ids: files.map((item) => item.id),
});
const names = (user, folderId = "null") =>
  Promise.all([
    user.names(`/api/folders?parent_id=${folderId}`, "folders"),
    user.names(`/api/files?folder_id=${folderId}`, "files"),
  ]);

// Outer/Inner/deep.txt, Outer/top.txt and loose.txt
const createItems = async () => {
  const user = await server.createUser();
  const outer = await user.createFolder("Outer");
  const inner = await user.createFolder("Inner", outer.id);
  const [top] = await uploadTo(user, outer, "top.txt");
  const [deep] = await uploadTo(user, inner, "deep.txt");
  const [loose] = await uploadTo(user, null, "loose.txt");
  return { user, outer, inner, top, deep, loose };
};

const download = (user, items) =>
  fetch(`${server.baseUrl}/api/items/zip`, {
    method: "POST",
    headers: { cookie: user.getCookie(), "x-forwarded-for": "10.9.9.9" },
    body: new URLSearchParams({ items: JSON.stringify(items) }),
  });

const downloadByAddress = (user, items) => {
  const query = new URLSearchParams({ items: JSON.stringify(items) });
  return fetch(`${server.baseUrl}/api/items/zip?${query}`, {
    headers: { cookie: user.getCookie(), "x-forwarded-for": "10.9.9.9" },
  });
};

// Opens the ZIP with another program, which also checks that it isn't damaged
const readZip = async (response) => {
  assert.equal(response.status, 200);
  const content = Buffer.from(await response.arrayBuffer());
  assert.equal(Number(response.headers.get("content-length")), content.length);
  const file = path.join(directory, "test.zip");
  await writeFile(file, content);
  const script = `import json, sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
assert z.testzip() is None
print(json.dumps({n: z.read(n).decode() for n in z.namelist()}))`;
  const { stdout } = await promisify(execFile)("python3", ["-c", script, file]);
  return JSON.parse(stdout);
};

test("selected items go to trash and come back together", async () => {
  const { user, outer, inner, deep, loose } = await createItems();
  const [early] = await uploadTo(user, outer, "early.txt");
  await user.delete(`/api/files/${early.id}`);

  // Inner and deep.txt are also part of Outer, as in search results
  const items = select([inner, outer], [deep, loose]);
  assert.equal((await user.post("/api/items/trash", items)).status, 200);
  assert.deepEqual(await names(user), [[], []]);
  assert.deepEqual(await user.names("/api/trash", "folders"), ["Outer"]);

  assert.equal((await user.post("/api/items/restore", items)).status, 200);
  assert.deepEqual(await names(user), [["Outer"], ["loose.txt"]]);
  assert.deepEqual(await names(user, outer.id), [["Inner"], ["top.txt"]]);
  assert.deepEqual(await names(user, inner.id), [[], ["deep.txt"]]);
  // It was deleted before, so it stays in trash
  assert.deepEqual(await user.names("/api/trash", "files"), ["early.txt"]);
});

test("restored items go to My Drive if their folder is in trash", async () => {
  const { user, outer, inner, top } = await createItems();
  await user.post("/api/items/trash", select([inner], [top]));
  await user.delete(`/api/folders/${outer.id}`);
  await user.post("/api/items/restore", select([inner], [top]));
  assert.deepEqual(await names(user), [["Inner"], ["loose.txt", "top.txt"]]);
  assert.deepEqual(await names(user, inner.id), [[], ["deep.txt"]]);
});

test("selected items can be moved, but not into themselves", async () => {
  const { user, outer, inner, loose } = await createItems();
  const target = await user.createFolder("Target");
  const move = (items, target_folder) =>
    user.post("/api/items/move", { items, target_folder });

  const items = select([outer], [loose]);
  assert.equal((await move(items, inner.id)).status, 400);
  assert.equal((await move(items, outer.id)).status, 400);
  assert.equal((await move(items, target.id)).status, 200);
  assert.deepEqual(await names(user), [["Target"], []]);
  assert.deepEqual(await names(user, target.id), [["Outer"], ["loose.txt"]]);
});

test("a change is announced to its owner only", async () => {
  const listen = async (user) => {
    const socket = connect(server.baseUrl, {
      path: "/api/socket.io",
      transports: ["websocket"],
      extraHeaders: { cookie: user.getCookie() },
    });
    const heard = [];
    socket.on("changed", () => heard.push("changed"));
    await new Promise((resolve) => socket.on("connect", resolve));
    return { socket, heard };
  };
  const owner = await server.createUser();
  const mine = await listen(owner);
  const theirs = await listen(await server.createUser());

  await owner.get("/api/folders");
  await owner.createFolder("New");
  await eventually(() => mine.heard.length > 0);
  assert.equal(mine.heard.length, 1);
  assert.equal(theirs.heard.length, 0);
  mine.socket.close();
  theirs.socket.close();
});

test("a ZIP can also be downloaded from an address", async () => {
  const { user, loose } = await createItems();
  const items = select([], [loose]);
  assert.deepEqual(await readZip(await downloadByAddress(user, items)), {
    "loose.txt": "content of loose.txt",
  });
});

test("a ZIP has the selected files in their folders", async () => {
  const { user, outer, inner, deep, loose } = await createItems();
  await user.createFolder("Empty", outer.id);
  await uploadTo(user, outer, "top.txt", "a:b.txt", "ගොනුව.txt");
  const [gone] = await uploadTo(user, outer, "gone.txt");
  await user.delete(`/api/files/${gone.id}`);

  const items = select([outer, inner], [deep, loose]);
  const check = await user.post("/api/items/zip/check", items);
  assert.equal(check.data.file_count, 6);
  assert.equal(check.data.name, "CloudShare files.zip");
  assert.deepEqual(await readZip(await download(user, items)), {
    "Outer/": "",
    "Outer/Empty/": "",
    "Outer/Inner/": "",
    "Outer/Inner/deep.txt": "content of deep.txt",
    "Outer/a_b.txt": "content of a:b.txt",
    "Outer/top.txt": "content of top.txt",
    "Outer/top (1).txt": "content of top.txt",
    "Outer/ගොනුව.txt": "content of ගොනුව.txt",
    "loose.txt": "content of loose.txt",
  });

  const one = await download(user, select([inner], []));
  assert.match(one.headers.get("content-disposition"), /Inner\.zip/);
  assert.deepEqual(Object.keys(await readZip(one)), [
    "Inner/",
    "Inner/deep.txt",
  ]);
});

test("names can't leave the folder of the ZIP", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("..");
  await uploadTo(user, folder, "a.txt");
  const [file] = await uploadTo(user, null, "b.txt");
  await user.patch(`/api/files/${file.id}/rename`, { name: "../../b.txt" });
  const zip = await readZip(await download(user, select([folder], [file])));
  assert.deepEqual(Object.keys(zip).sort(), [".._.._b.txt", "_/", "_/a.txt"]);
});

test("a ZIP that is too big is refused", async () => {
  const { user, loose } = await createItems();
  await server.pool.query("UPDATE files SET size = $2 WHERE id = $1", [
    loose.id,
    1024 ** 3 + 1,
  ]);
  const items = select([], [loose]);
  assert.equal((await user.post("/api/items/zip/check", items)).status, 413);
  assert.equal((await download(user, items)).status, 413);
});

test("nobody can use items of someone else", async () => {
  const { user, outer, loose } = await createItems();
  const stranger = await server.createUser();
  const items = select([outer], [loose]);
  const move = { items, target_folder: null };
  for (const [url, body] of [
    ["trash", items],
    ["move", move],
    ["zip/check", items],
  ]) {
    assert.equal((await stranger.post(`/api/items/${url}`, body)).status, 404);
  }
  assert.equal((await download(stranger, items)).status, 404);
  await user.post("/api/items/trash", items);
  assert.equal((await stranger.post("/api/items/restore", items)).status, 404);
  assert.deepEqual(await names(user), [[], []]);

  assert.equal((await download(server.createClient(), items)).status, 401);
  assert.equal((await user.post("/api/items/trash", {})).status, 400);
});

test("permanently deletes only selected items that are in trash", async () => {
  const { user, outer, top, loose } = await createItems();
  const [kept] = await uploadTo(user, null, "kept.txt");
  const items = select([outer], [loose]);
  const remove = (client, body) => client.post("/api/items/delete", body);
  assert.equal((await remove(user, items)).status, 404);

  await user.post("/api/items/trash", select([outer], [loose, kept]));
  const stranger = await server.createUser();
  assert.equal((await remove(stranger, items)).status, 404);
  assert.equal((await remove(user, items)).status, 200);

  const { data } = await user.get("/api/trash");
  assert.deepEqual(data.folders, []);
  assert.deepEqual(
    data.files.map((file) => file.name),
    ["kept.txt"],
  );
  // What was inside the folder is gone too
  const { rows } = await server.pool.query(
    "SELECT 1 FROM files WHERE id = $1",
    [top.id],
  );
  assert.equal(rows.length, 0);
});
