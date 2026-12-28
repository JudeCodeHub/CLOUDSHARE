import assert from "node:assert/strict";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { startTestServer } from "./helpers.js";

let server;
let profile;
let googleKey;
const pictureRequests = [];
const realFetch = globalThis.fetch;

before(async () => {
  // Our own key pair stands in for Google's
  googleKey = await generateKeyPair("RS256");
  const publicKey = {
    ...(await exportJWK(googleKey.publicKey)),
    kid: "test-key",
    alg: "RS256",
  };
  const picture = await sharp({
    create: { width: 96, height: 96, channels: 3, background: "#27c45e" },
  })
    .png()
    .toBuffer();
  // Answers instead of Google
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith("https://www.googleapis.com/oauth2/v3/certs"))
      return Response.json({ keys: [publicKey] });
    if (String(url).startsWith("https://lh3.googleusercontent.com")) {
      pictureRequests.push(url);
      return new Response(picture);
    }
    if (!String(url).startsWith("https://oauth2.googleapis.com"))
      return realFetch(url, options);
    const payload = Buffer.from(JSON.stringify(profile)).toString("base64url");
    return Response.json({ id_token: `header.${payload}.signature` });
  };
  server = await startTestServer("google");
});
after(() => {
  globalThis.fetch = realFetch;
  return server?.stop();
});

const googleUser = (sub, email, extra) => ({
  iss: "https://accounts.google.com",
  aud: "test-client",
  sub,
  email,
  email_verified: true,
  name: "Google User",
  ...extra,
});

const visit = (path, cookie = "") =>
  fetch(server.baseUrl + path, { redirect: "manual", headers: { cookie } });

const loginWithGoogle = async (user, { from = "/", changeState } = {}) => {
  profile = user;
  const start = await visit(
    `/api/auth/google?from=${encodeURIComponent(from)}`,
  );
  const cookie = start.headers.getSetCookie()[0].split(";")[0];
  const google = new URL(start.headers.get("location"));
  const state = changeState ? "other" : google.searchParams.get("state");
  const end = await visit(
    `/api/auth/google/callback?code=abc&state=${state}`,
    cookie,
  );
  const session = end.headers
    .getSetCookie()
    .find((c) => c.startsWith("cloudshare_session="));
  const client = server.createClient();
  if (session) client.setCookie(session.split(";")[0]);
  const location = new URL(end.headers.get("location"));
  return {
    client,
    session,
    location,
    page: location.pathname + location.search,
  };
};

test("a new person gets an account, and the same one next time", async () => {
  const user = googleUser("new-1", "new@gmail.com");
  const first = await loginWithGoogle(user, { from: "/trash" });
  assert.equal(first.page, "/trash");
  const me = (await first.client.get("/api/auth/me")).data.user;
  assert.equal(me.email, "new@gmail.com");
  assert.equal(me.has_password, false);

  const second = await loginWithGoogle({ ...user, email: "moved@gmail.com" });
  assert.equal((await second.client.get("/api/auth/me")).data.user.id, me.id);
});

test("someone without a password can't log in with one until it is set", async () => {
  const { client } = await loginWithGoogle(googleUser("pw-1", "pw@gmail.com"));
  const login = (password) =>
    server
      .createClient()
      .post("/api/auth/login", { email: "pw@gmail.com", password });
  assert.equal((await login("no user has this password")).status, 401);

  const set = (body) => client.post("/api/auth/password", body);
  assert.equal((await set({ new_password: "first-password" })).status, 200);
  assert.equal((await login("first-password")).status, 200);
  assert.equal((await client.get("/api/auth/me")).data.user.has_password, true);
  // From now on the current password is needed
  assert.equal((await set({ new_password: "other-password" })).status, 400);
});

test("an existing account is connected, without its old password", async () => {
  const old = await server.createUser();
  await server.pool.query("UPDATE users SET email = $2 WHERE id = $1", [
    old.id,
    "Same@gmail.com",
  ]);
  const { client, page } = await loginWithGoogle(
    googleUser("same-1", "same@gmail.com"),
  );
  assert.equal(page, "/login?google=linked");
  assert.equal((await client.get("/api/auth/me")).data.user.id, old.id);
  assert.equal((await old.get("/api/auth/me")).status, 401);
  const login = await server.createClient().post("/api/auth/login", {
    email: "same@gmail.com",
    password: "correct-password",
  });
  assert.equal(login.status, 401);
});

test("an address that Google doesn't manage isn't connected", async () => {
  const old = await server.createUser();
  const { page, session } = await loginWithGoogle(
    googleUser("other-1", old.email),
  );
  assert.equal(page, "/login?google=use_password");
  assert.equal(session, undefined);
  assert.equal((await old.get("/api/auth/me")).status, 200);
});

test("logins that can't be trusted are refused", async () => {
  const user = googleUser("bad-1", "bad@gmail.com");
  const attempts = [
    [user, { changeState: true }],
    [{ ...user, email_verified: false }],
    [{ ...user, aud: "another-app" }],
  ];
  for (const attempt of attempts) {
    const { page, session } = await loginWithGoogle(...attempt);
    assert.equal(page, "/login?google=failed");
    assert.equal(session, undefined);
  }
});

test("the login never sends people to another site", async () => {
  const user = googleUser("safe-1", "safe@gmail.com");
  for (const from of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
  ]) {
    const { location } = await loginWithGoogle(user, { from });
    assert.equal(location.href, "http://localhost:5173/");
  }
});

test("the Google picture is copied until the user chooses", async () => {
  const user = googleUser("pic-1", "pic@gmail.com", {
    picture: "https://lh3.googleusercontent.com/a/me=s96-c",
  });
  const getAvatar = async (client) =>
    (await client.get("/api/auth/me")).data.user.avatar_url;

  const { client } = await loginWithGoogle(user);
  const url = await getAvatar(client);
  assert.equal((await fetch(url)).status, 200);
  assert.deepEqual(pictureRequests, [
    "https://lh3.googleusercontent.com/a/me=s256-c",
  ]);

  await client.delete("/api/auth/avatar");
  const again = await loginWithGoogle(user);
  assert.equal(await getAvatar(again.client), null);
  assert.equal(pictureRequests.length, 1);
});

test("a picture from another address is ignored", async () => {
  const { client, page } = await loginWithGoogle(
    googleUser("pic-2", "pic2@gmail.com", {
      picture: "https://evil.example/googleusercontent.com",
    }),
  );
  assert.equal(page, "/");
  assert.equal((await client.get("/api/auth/me")).data.user.avatar_url, null);
});

const signToken = (claims, { key = googleKey.privateKey, expires } = {}) =>
  new SignJWT(claims)
    .setProtectedHeader({ alg: "RS256", kid: "test-key" })
    .setIssuedAt()
    .setExpirationTime(expires ?? "1h")
    .sign(key);

const mobileLogin = async (idToken) => {
  const client = server.createClient();
  const res = await client.post("/api/auth/google/mobile", {
    id_token: idToken,
  });
  return { client, ...res };
};

test("the phone app logs in with a token that Google signed", async () => {
  const token = await signToken(googleUser("app-1", "app@gmail.com"));
  const { client, status, data } = await mobileLogin(token);
  assert.equal(status, 200);
  assert.equal(data.linked, false);
  assert.equal(data.user.email, "app@gmail.com");
  assert.equal(
    (await client.get("/api/auth/me")).data.user.id,
    data.user.id,
  );
});

test("the phone app's tokens are refused if they can't be trusted", async () => {
  const user = googleUser("app-bad", "appbad@gmail.com");
  const stranger = await generateKeyPair("RS256");
  const unsigned = [{ alg: "none" }, user]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
    .join(".");
  const tokens = [
    await signToken(user, { key: stranger.privateKey }),
    await signToken(user, { expires: "-1m" }),
    await signToken({ ...user, aud: "another-app" }),
    await signToken({ ...user, iss: "https://evil.example" }),
    await signToken({ ...user, email_verified: false }),
    `${unsigned}.`,
    "not a token",
  ];
  for (const token of tokens) {
    const { client, status } = await mobileLogin(token);
    assert.equal(status, 400);
    assert.equal((await client.get("/api/auth/me")).status, 401);
  }
});

test("the phone app can't take over an address Google doesn't manage", async () => {
  const old = await server.createUser();
  const token = await signToken(googleUser("app-other", old.email));
  const { status, data } = await mobileLogin(token);
  assert.equal(status, 409);
  assert.match(data.error, /password/);
});

test("the phone app can ask which Google app to use", async () => {
  const { data } = await server.createClient().get("/api/features");
  assert.equal(data.google_client_id, "test-client");
});

