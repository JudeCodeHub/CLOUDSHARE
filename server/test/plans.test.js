import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startTestServer } from "./helpers.js";

let server;
before(async () => {
  server = await startTestServer("plans");
});
after(() => server?.stop());

const setPlan = (user, plan) =>
  server.pool.query("UPDATE users SET plan = $2 WHERE id = $1", [
    user.id,
    plan,
  ]);

test("the free plan allows 2 open file requests", async () => {
  const user = await server.createUser();
  const create = (title) => user.post("/api/requests", { title });
  const edit = (id, body) => user.patch(`/api/requests/${id}`, body);
  const first = (await create("One")).data.request.id;
  const second = (await create("Two")).data.request.id;

  const refused = await create("Three");
  assert.equal(refused.status, 403);
  assert.match(refused.data.error, /2 open file requests/);
  // Nothing is left behind, not even its folder
  const folders = await user.names("/api/folders?parent_id=null", "folders");
  assert.deepEqual(folders.sort(), ["One", "Two"]);

  await edit(first, { is_closed: true });
  assert.equal((await create("Three")).status, 201);
  assert.equal((await edit(first, { is_closed: false })).status, 403);
  assert.equal((await edit(first, { title: "Renamed" })).status, 200);
  assert.equal((await edit(second, { title: "Renamed too" })).status, 200);

  await setPlan(user, "standard");
  assert.equal((await edit(first, { is_closed: false })).status, 200);

  // After a downgrade, open requests stay and can still be edited
  await setPlan(user, "free");
  assert.equal((await edit(first, { title: "Kept" })).status, 200);
  assert.equal((await create("Four")).status, 403);
});

test("AI requests are limited per day, even after deleting chats", async () => {
  const user = await server.createUser();
  const ask = () => user.post("/api/assistant/messages", { text: "Hello" });
  await server.pool.query(
    "INSERT INTO ai_requests (user_id, count) VALUES ($1, 10)",
    [user.id],
  );
  const refused = await ask();
  assert.equal(refused.status, 429);
  assert.match(refused.data.error, /10 AI requests/);
  const { threads } = (await user.get("/api/assistant/threads")).data;
  assert.equal(threads.length, 0);
  const usage = (await user.get("/api/auth/usage")).data;
  assert.equal(usage.ai_requests_today, 10);
});
