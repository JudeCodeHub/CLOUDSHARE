import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { eventually, startTestServer } from "./helpers.js";

let server;
const emails = [];
const realFetch = globalThis.fetch;

before(async () => {
  // Catches the emails instead of sending them
  globalThis.fetch = async (url, options) => {
    if (!String(url).startsWith("https://api.resend.com"))
      return realFetch(url, options);
    emails.push(JSON.parse(options.body));
    return Response.json({ id: "1" });
  };
  server = await startTestServer("accounts");
});
after(() => {
  globalThis.fetch = realFetch;
  return server?.stop();
});

const forgot = (email) =>
  server.createClient().post("/api/auth/forgot-password", { email });
const reset = (token, password = "new-password") =>
  server.createClient().post("/api/auth/reset-password", { token, password });
const login = (email, password) =>
  server.createClient().post("/api/auth/login", { email, password });

const emailTo = async (address) => {
  await eventually(() => emails.some((e) => e.to === address));
  return emails.findLast((e) => e.to === address);
};
const tokenIn = (email) => email.text.match(/reset-password#([\w-]+)/)[1];

test("a forgotten password can be reset once", async () => {
  const user = await server.createUser();
  assert.equal((await forgot(user.email.toUpperCase())).status, 200);
  const token = tokenIn(await emailTo(user.email));

  assert.equal((await reset(token, "short")).status, 400);
  assert.equal((await reset(token)).status, 200);
  assert.equal((await reset(token)).status, 400);
  // Everyone who was logged in has to log in again
  assert.equal((await user.get("/api/auth/me")).status, 401);
  assert.equal((await login(user.email, "correct-password")).status, 401);
  assert.equal((await login(user.email, "new-password")).status, 200);
});

test("the answer doesn't reveal who has an account", async () => {
  const user = await server.createUser();
  const known = await forgot(user.email);
  await emailTo(user.email);
  const unknown = await forgot("nobody@example.com");
  assert.deepEqual([unknown.status, unknown.data], [known.status, known.data]);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.ok(!emails.some((e) => e.to === "nobody@example.com"));
});

test("reset links expire, and end when the password is changed", async () => {
  const [late, changed] = [
    await server.createUser(),
    await server.createUser(),
  ];
  await Promise.all([forgot(late.email), forgot(changed.email)]);
  const lateToken = tokenIn(await emailTo(late.email));
  const changedToken = tokenIn(await emailTo(changed.email));

  await server.pool.query(
    "UPDATE password_resets SET expires_at = now() WHERE user_id = $1",
    [late.id],
  );
  assert.equal((await reset(lateToken)).status, 400);
  await changed.post("/api/auth/password", {
    current_password: "correct-password",
    new_password: "other-password",
  });
  assert.equal((await reset(changedToken)).status, 400);
});

test("one person can't be flooded with emails", async () => {
  const user = await server.createUser();
  await Promise.all([1, 2, 3, 4].map(() => forgot(user.email)));
  await emailTo(user.email);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(emails.filter((e) => e.to === user.email).length, 1);
});
