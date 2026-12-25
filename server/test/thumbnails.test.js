import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { eventually, startTestServer } from "./helpers.js";

let server;
before(async () => {
  server = await startTestServer("thumbnails");
});
after(() => server?.stop());

const createImage = (width, height, format = "png") =>
  sharp({ create: { width, height, channels: 3, background: "#27c45e" } })
    .toFormat(format)
    .toBuffer();

const jobsAreDone = () =>
  eventually(
    async () =>
      (
        await server.pool.query(
          "SELECT 1 FROM file_jobs WHERE kind = 'thumbnail'",
        )
      ).rowCount === 0,
  );

const listFiles = async (user) => (await user.get("/api/files")).data.files;

test("pictures get a small thumbnail after the upload", async () => {
  const user = await server.createUser();
  const upload = await user.upload([
    ["photo.jpg", await createImage(1600, 800, "jpeg"), "image/jpeg"],
    ["notes.txt", "hello"],
  ]);
  assert.equal(upload.status, 201);
  assert.equal(upload.data.files[0].thumbnail_url, null);
  await jobsAreDone();

  const [notes, photo] = await listFiles(user);
  assert.equal(notes.thumbnail_url, null);
  assert.equal(photo.is_thumbnail_pending, false);
  assert.equal(photo.thumbnail_key, undefined);
  const response = await fetch(photo.thumbnail_url);
  assert.match(response.headers.get("cache-control"), /max-age=3600/);
  const { width, height, format } = await sharp(
    await response.arrayBuffer(),
  ).metadata();
  assert.deepEqual([width, height, format], [480, 240, "webp"]);

  // The same address every time, so that the browser can use its cache
  assert.equal((await listFiles(user))[1].thumbnail_url, photo.thumbnail_url);
});

test("broken and disguised files are skipped", async () => {
  const user = await server.createUser();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>';
  await user.upload([
    ["broken.png", "not a picture", "image/png"],
    ["disguised.png", svg, "image/png"],
  ]);
  await jobsAreDone();
  const files = await listFiles(user);
  assert.deepEqual(
    files.map((f) => f.thumbnail_url),
    [null, null],
  );
});

test("deleting a picture also deletes its thumbnail", async () => {
  const user = await server.createUser();
  await user.upload([["photo.png", await createImage(50, 50), "image/png"]]);
  await jobsAreDone();
  const [photo] = await listFiles(user);
  assert.equal((await fetch(photo.thumbnail_url)).status, 200);

  await user.delete(`/api/files/${photo.id}`);
  await user.delete("/api/trash/empty");
  await eventually(
    async () => (await fetch(photo.thumbnail_url)).status === 404,
  );
});

test("shared folders show thumbnails, limited links do not", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("Photos");
  const upload = await user.upload(
    [["photo.png", await createImage(50, 50), "image/png"]],
    folder.id,
  );
  await jobsAreDone();
  const share = async (body) => {
    const { data } = await user.post("/api/shares", {
      permission: "download",
      ...body,
    });
    return (
      await server.createClient().get(`/api/shares/access/${data.share.token}`)
    ).data;
  };
  const opened = await share({
    resource_type: "folder",
    resource_id: folder.id,
  });
  assert.equal((await fetch(opened.files[0].thumbnail_url)).status, 200);
  const limited = await share({
    resource_type: "file",
    resource_id: upload.data.files[0].id,
    max_downloads: 1,
  });
  assert.equal(limited.file.thumbnail_url, null);
});
