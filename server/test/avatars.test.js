import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { eventually, startTestServer } from "./helpers.js";

let server;
before(async () => {
  server = await startTestServer("avatars");
});
after(() => server?.stop());

const createImage = (width, height) =>
  sharp({ create: { width, height, channels: 3, background: "#27c45e" } })
    .jpeg()
    .toBuffer();

const uploadAvatar = (client, content) => {
  const form = new FormData();
  if (content) form.append("avatar", new File([content], "me.jpg"));
  return client.post("/api/auth/avatar", form);
};

test("a profile picture can be added, replaced and removed", async () => {
  const user = await server.createUser();
  const first = await uploadAvatar(user, await createImage(900, 400));
  assert.equal(first.status, 200);
  assert.equal(first.data.user.avatar_key, undefined);
  const image = await fetch(first.data.user.avatar_url);
  const { width, height, format } = await sharp(
    await image.arrayBuffer(),
  ).metadata();
  assert.deepEqual([width, height, format], [256, 256, "webp"]);

  const second = await uploadAvatar(user, await createImage(50, 80));
  assert.notEqual(second.data.user.avatar_url, first.data.user.avatar_url);
  // The old picture doesn't stay in storage
  await eventually(
    async () => (await fetch(first.data.user.avatar_url)).status === 404,
  );

  const removed = await user.delete("/api/auth/avatar");
  assert.equal(removed.data.user.avatar_url, null);
  await eventually(
    async () => (await fetch(second.data.user.avatar_url)).status === 404,
  );
});

test("only real pictures from logged-in people are accepted", async () => {
  const user = await server.createUser();
  assert.equal((await uploadAvatar(user, "not a picture")).status, 400);
  assert.equal((await uploadAvatar(user, "<svg/>")).status, 400);
  assert.equal((await uploadAvatar(user)).status, 400);
  const tooBig = Buffer.alloc(10 * 1024 * 1024 + 1);
  assert.equal((await uploadAvatar(user, tooBig)).status, 413);
  assert.equal((await user.get("/api/auth/me")).data.user.avatar_url, null);

  const stranger = server.createClient();
  const image = await createImage(9, 9);
  assert.equal((await uploadAvatar(stranger, image)).status, 401);
  assert.equal((await stranger.delete("/api/auth/avatar")).status, 401);
});
