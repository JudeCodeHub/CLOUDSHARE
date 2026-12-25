import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { eventually, startTestServer } from "./helpers.js";

let server;
before(async () => {
  server = await startTestServer("requests");
});
after(() => server?.stop());

const createRequest = async (user, body = {}) => {
  const res = await user.post("/api/requests", { title: "Homework", ...body });
  assert.equal(res.status, 201);
  return res.data.request;
};

// Sends files as a visitor without an account. files: [[name, content, type]]
const send = (request, files, name = "Asha") => {
  const form = new FormData();
  if (name !== null) form.append("name", name);
  for (const [fileName, content, type = "text/plain"] of files) {
    form.append("files", new File([content], fileName, { type }));
  }
  return server
    .createClient()
    .post(`/api/requests/access/${request.token}/upload`, form);
};

const open = (request) =>
  server.createClient().get(`/api/requests/access/${request.token}`);

const storedObjectsAreCleanedUp = () =>
  eventually(
    async () =>
      (await server.pool.query("SELECT 1 FROM deleted_objects")).rowCount === 0,
  );

test("visitors can send files into the request's folder", async () => {
  const owner = await server.createUser();
  const request = await createRequest(owner, {
    title: " Homework ",
    message: "PDF please",
  });
  assert.equal(request.title, "Homework");
  assert.equal(request.status, "open");
  assert.deepEqual(
    await owner.names("/api/folders?parent_id=null", "folders"),
    ["Homework"],
  );

  const page = await open(request);
  const { name } = (await owner.get("/api/auth/me")).data.user;
  assert.deepEqual(page.data, {
    title: "Homework",
    message: "PDF please",
    expires_at: null,
    owner: { name },
    max_files: 20,
    max_file_size: 8 * 1024 * 1024,
  });

  const sent = await send(
    request,
    [
      ["essay.txt", "hello"],
      ["notes.txt", "hi"],
    ],
    " Asha ",
  );
  assert.equal(sent.status, 201);
  // Nothing about the owner's drive comes back
  assert.deepEqual(sent.data, { file_count: 2 });

  const { files } = (
    await owner.get(`/api/files?folder_id=${request.folder_id}`)
  ).data;
  assert.deepEqual(
    files.map((f) => [f.name, f.uploader_name]),
    [
      ["essay.txt", "Asha"],
      ["notes.txt", "Asha"],
    ],
  );
  const { download_url } = (
    await owner.get(`/api/files/${files[0].id}/preview`)
  ).data;
  assert.equal(await (await fetch(download_url)).text(), "hello");

  const [listed] = (await owner.get("/api/requests")).data.requests;
  assert.equal(listed.file_count, 2);
  assert.equal(listed.total_size, 7);
  assert.equal((await owner.get("/api/auth/me")).data.user.storage_used, 7);
});

test("files can go into a folder that is already there", async () => {
  const owner = await server.createUser();
  const parent = await owner.createFolder("School");
  const folder = await owner.createFolder("Essays", parent.id);
  const requests = [
    await createRequest(owner, { title: "Week 1", folder_id: folder.id }),
    await createRequest(owner, { title: "Week 2", folder_id: folder.id }),
  ];
  assert.equal(requests[0].folder_name, "Essays");
  await send(requests[0], [["one.txt", "1"]]);
  await send(requests[1], [["two.txt", "2"]]);
  assert.deepEqual(
    await owner.names(`/api/files?folder_id=${folder.id}`, "files"),
    ["one.txt", "two.txt"],
  );
  // No extra folders were made
  assert.deepEqual(
    await owner.names("/api/folders?parent_id=null", "folders"),
    ["School"],
  );

  const create = (user, folder_id) =>
    user.post("/api/requests", { title: "No", folder_id });
  const stranger = await server.createUser();
  assert.equal((await create(stranger, folder.id)).status, 404);
  await owner.delete(`/api/folders/${folder.id}`);
  assert.equal((await create(owner, folder.id)).status, 404);
});

test("bad uploads are rejected and leave nothing behind", async () => {
  const owner = await server.createUser();
  const request = await createRequest(owner);
  const file = ["a.txt", "a"];
  assert.deepEqual((await send(request, [file], null)).data, {
    error: "Enter your name",
  });
  assert.equal((await send(request, [file], "  ")).status, 400);
  assert.equal((await send(request, [])).status, 400);
  assert.equal((await send(request, Array(21).fill(file))).status, 400);
  const tooBig = await send(request, [
    file,
    ["big.bin", Buffer.alloc(9 * 1024 * 1024)],
  ]);
  assert.deepEqual(
    [tooBig.status, tooBig.data.error],
    [413, "Files can be at most 8 MB"],
  );
  assert.equal((await send({ token: "nope" }, [file])).status, 404);
  assert.deepEqual(await owner.names("/api/files", "files"), []);
  await storedObjectsAreCleanedUp();
});

test("limits hold when many people send at the same moment", async () => {
  const owner = await server.createUser();
  const request = await createRequest(owner);
  await server.pool.query(
    "UPDATE file_requests SET max_total_size = 50 WHERE id = $1",
    [request.id],
  );
  const results = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      send(request, [["a.txt", "x".repeat(10)]], `Person ${i}`),
    ),
  );
  assert.equal(results.filter((r) => r.status === 201).length, 5);
  const rejected = results.filter((r) => r.status === 413);
  assert.equal(rejected.length, 7);
  assert.equal(
    rejected[0].data.error,
    "The owner can't receive more files right now",
  );

  // Deleting a file for good makes room again
  const [file] = (await owner.get("/api/files")).data.files;
  await owner.delete(`/api/files/${file.id}`);
  assert.equal((await send(request, [["b.txt", "x"]])).status, 413);
  await owner.delete("/api/trash/empty");
  assert.equal((await send(request, [["b.txt", "x"]])).status, 201);

  // The owner's own storage limit counts too
  await server.pool.query("UPDATE users SET storage_limit = 41 WHERE id = $1", [
    owner.id,
  ]);
  assert.equal((await send(request, [["c.txt", "x"]])).status, 413);
  await storedObjectsAreCleanedUp();
});

test("closed, expired and trashed requests stop working", async () => {
  const owner = await server.createUser();
  const request = await createRequest(owner);
  const edit = (body) => owner.patch(`/api/requests/${request.id}`, body);
  const file = [["a.txt", "a"]];

  assert.equal((await edit({ is_closed: true })).data.request.status, "closed");
  assert.deepEqual((await open(request)).data, {
    error: "This request is closed",
  });
  assert.equal((await send(request, file)).status, 410);
  assert.equal((await edit({ is_closed: false })).data.request.status, "open");
  assert.equal((await open(request)).status, 200);

  await server.pool.query(
    "UPDATE file_requests SET expires_at = now() WHERE id = $1",
    [request.id],
  );
  assert.equal(
    (await send(request, file)).data.error,
    "The deadline for this request has passed",
  );
  assert.equal((await edit({ expires_at: null })).data.request.status, "open");

  await owner.delete(`/api/folders/${request.folder_id}`);
  assert.equal(
    (await owner.get("/api/requests")).data.requests[0].status,
    "in_trash",
  );
  assert.equal((await send(request, file)).status, 410);
  await owner.post(`/api/folders/${request.folder_id}/restore`);
  assert.equal((await send(request, file)).status, 201);

  // Deleting the request keeps the files
  await owner.delete(`/api/requests/${request.id}`);
  assert.equal((await open(request)).status, 404);
  const [kept] = (await owner.get(`/api/files?folder_id=${request.folder_id}`))
    .data.files;
  assert.equal(kept.uploader_name, "Asha");
});

test("closing a request stops an upload that is still running", async () => {
  const owner = await server.createUser();
  const request = await createRequest(owner);
  const boundary = "test-boundary";
  const part = (headers, content) =>
    `--${boundary}\r\nContent-Disposition: form-data; ${headers}\r\n\r\n${content}`;
  const body = async function* () {
    yield Buffer.from(
      part('name="name"', "Asha\r\n") +
        part('name="files"; filename="a.txt"', "start"),
    );
    await owner.patch(`/api/requests/${request.id}`, { is_closed: true });
    yield Buffer.from(`end\r\n--${boundary}--\r\n`);
  };
  const res = await fetch(
    `${server.baseUrl}/api/requests/access/${request.token}/upload`,
    {
      method: "POST",
      headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
      body: body(),
      duplex: "half",
    },
  );
  assert.equal(res.status, 410);
  assert.deepEqual(await owner.names("/api/files", "files"), []);
});

test("editing a request changes only what is sent", async () => {
  const owner = await server.createUser();
  const soon = new Date(Date.now() + 60_000).toISOString();
  const request = await createRequest(owner, {
    message: "Hi",
    expires_at: soon,
  });
  const edit = (body) => owner.patch(`/api/requests/${request.id}`, body);

  const renamed = (await edit({ title: "Essays" })).data.request;
  assert.deepEqual(
    [renamed.title, renamed.message, renamed.expires_at],
    ["Essays", "Hi", soon],
  );
  assert.equal(renamed.token, request.token);
  assert.equal((await edit({ message: " " })).data.request.message, null);
  assert.equal((await edit({ title: "" })).status, 400);
  assert.equal(
    (await edit({ expires_at: "2020-01-01T00:00:00Z" })).status,
    400,
  );
  assert.equal((await owner.post("/api/requests", {})).status, 400);
});

test("only the owner can manage a request", async () => {
  const owner = await server.createUser();
  const other = await server.createUser();
  const request = await createRequest(owner);
  assert.equal(
    (await other.patch(`/api/requests/${request.id}`, { title: "x" })).status,
    404,
  );
  assert.equal((await other.delete(`/api/requests/${request.id}`)).status, 404);
  assert.deepEqual((await other.get("/api/requests")).data.requests, []);
  assert.equal((await server.createClient().get("/api/requests")).status, 401);
  assert.equal(
    (await owner.get("/api/requests")).data.requests[0].title,
    "Homework",
  );
});
