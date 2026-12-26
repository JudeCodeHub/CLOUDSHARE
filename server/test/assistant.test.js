import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { io as connect } from "socket.io-client";
import { eventually, startTestServer } from "./helpers.js";

let server;
let answers = [];
const requests = [];
const sockets = [];
const realFetch = globalThis.fetch;

// A streamed answer in the format of Groq
const stream = (deltas, finish_reason, wait) => {
  const lines = [
    ...deltas.map((delta) => ({ choices: [{ index: 0, delta }] })),
    { choices: [{ index: 0, delta: {}, finish_reason }] },
  ].map((data) => `data: ${JSON.stringify({ id: "1", ...data })}\n\n`);
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(lines[0]));
      await wait;
      for (const line of lines.slice(1)) {
        controller.enqueue(encoder.encode(line));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/event-stream" },
  });
};
const say = (chunks, wait) =>
  stream(
    chunks.map((content) => ({ content })),
    "stop",
    wait,
  );
let calls = 0;
const use = (...tools) =>
  stream(
    tools.map(([name, input], index) => ({
      tool_calls: [
        {
          index,
          id: `call-${++calls}`,
          type: "function",
          function: { name, arguments: JSON.stringify(input) },
        },
      ],
    })),
    "tool_calls",
  );

before(async () => {
  // Answers instead of Groq
  globalThis.fetch = async (url, options) => {
    if (!String(url).startsWith("https://api.groq.com")) {
      return realFetch(url, options);
    }
    const body = JSON.parse(options.body);
    if (!body.stream) {
      return Response.json({
        id: "1",
        choices: [
          {
            index: 0,
            message: { role: "assistant", content: "A short title" },
            finish_reason: "stop",
          },
        ],
      });
    }
    requests.push(body);
    return answers.shift()(body);
  };
  server = await startTestServer("assistant");
});
after(() => {
  globalThis.fetch = realFetch;
  sockets.forEach((socket) => socket.disconnect());
  return server?.stop();
});

const openSocket = (cookie, headers) => {
  const socket = connect(server.baseUrl, {
    path: "/api/socket.io",
    extraHeaders: { cookie: cookie ?? "", ...headers },
    transports: ["websocket"],
    reconnection: false,
  });
  sockets.push(socket);
  return socket;
};
const isConnected = (socket) =>
  new Promise((resolve) => {
    socket.on("connect", () => resolve(true));
    socket.on("connect_error", () => resolve(false));
  });
const watch = async (user, thread_id) => {
  const socket = openSocket(user.getCookie());
  const events = [];
  socket.on("thread", (event) => events.push(event));
  const { ok } = await socket.emitWithAck("thread:subscribe", { thread_id });
  return { ok, events };
};

const messagesOf = async (user, threadId) =>
  (await user.get(`/api/assistant/threads/${threadId}/messages`)).data.messages;
const ask = async (user, text, replies, extra) => {
  answers = replies;
  const { status, data } = await user.post("/api/assistant/messages", {
    text,
    ...extra,
  });
  assert.equal(status, 202, JSON.stringify(data));
  let messages;
  await eventually(async () => {
    messages = await messagesOf(user, data.thread_id);
    return messages.every(({ status: s }) => s !== "streaming");
  });
  return { threadId: data.thread_id, reply: messages.at(-1), messages };
};
// What the last tool returned, as the model sees it
const toolResults = ({ messages }) =>
  messages
    .filter(({ role }) => role === "tool")
    .map(({ content }) => JSON.parse(content));

test("finds, sorts and moves files in several steps", async () => {
  const user = await server.createUser();
  await user.upload([
    ["bill.pdf", "a", "application/pdf"],
    ["notes.txt", "b"],
  ]);
  const { threadId, reply, messages } = await ask(user, "Put PDFs in Bills", [
    () => use(["searchItems", { type: "pdf" }], ["listFolder", {}]),
    () => use(["createFolder", { name: "Bills" }]),
    (body) => {
      const [found, listed, made] = toolResults(body);
      assert.deepEqual(
        found.files.map(({ name, in: folder }) => [name, folder]),
        [["bill.pdf", "My Drive"]],
      );
      assert.equal(listed.files.length, 2);
      return use([
        "moveItems",
        { itemIds: [found.files[0].id], targetFolderId: made.created.id },
      ]);
    },
    () => say(["Moved ", "**bill.pdf**."]),
  ]);

  assert.equal(messages.length, 2);
  assert.equal(messages[0].text, "Put PDFs in Bills");
  assert.equal(reply.status, "complete");
  assert.equal(reply.text, "Moved **bill.pdf**.");
  assert.deepEqual(
    reply.parts.map(({ tool, state }) => [tool, state]),
    [
      ["searchItems", "done"],
      ["listFolder", "done"],
      ["createFolder", "done"],
      ["moveItems", "done"],
    ],
  );
  assert.equal(reply.parts.at(-1).folder.name, "Bills");
  const { data } = await user.get("/api/folders?parent_id=null");
  assert.deepEqual(
    await user.names(`/api/files?folder_id=${data.folders[0].id}`, "files"),
    ["bill.pdf"],
  );
  const { rows } = await server.pool.query("SELECT 1 FROM message_deltas");
  assert.equal(rows.length, 0);

  // The panel opens with this chat again, and it got a title
  const current = await user.get("/api/assistant/current-thread");
  assert.equal(current.data.thread_id, threadId);
  await eventually(async () => {
    const threads = await user.get("/api/assistant/threads");
    return threads.data.threads[0].title === "A short title";
  });
});

test("streams an answer live, and shows it after a reload", async () => {
  const user = await server.createUser();
  const { threadId } = await ask(user, "Hi", [() => say(["Hello"])]);
  const { ok, events } = await watch(user, threadId);
  assert.equal(ok, true);

  let goOn;
  const wait = new Promise((resolve) => (goOn = resolve));
  answers = [() => say(["One ", "two ", "three"], wait)];
  await user.post("/api/assistant/messages", {
    text: "Count",
    thread_id: threadId,
  });
  await eventually(() => events.some(({ type }) => type === "ai.delta"));
  const half = (await messagesOf(user, threadId)).at(-1);
  assert.deepEqual(
    [half.text, half.status, half.next_sequence],
    ["One ", "streaming", 1],
  );
  const second = await user.post("/api/assistant/messages", {
    text: "Too early",
    thread_id: threadId,
  });
  assert.equal(second.status, 409);

  goOn();
  await eventually(() => events.at(-1)?.type === "ai.finished");
  assert.equal(events.at(-1).text, "One two three");
  assert.deepEqual(
    events
      .filter(({ type }) => type === "ai.delta")
      .map(({ sequence, chunk }) => [sequence, chunk]),
    [
      [0, "One "],
      [1, "two "],
      [2, "three"],
    ],
  );
  // The model reads the earlier messages again
  assert.deepEqual(
    requests
      .at(-1)
      .messages.slice(1)
      .map(({ content }) => content),
    ["Hi", "Hello", "Count"],
  );
});

test("keeps the drives and chats of other people out of reach", async () => {
  const owner = await server.createUser();
  const stranger = await server.createUser();
  const folder = await owner.createFolder("Private");
  await owner.upload([["secret.txt", "x"]]);
  const { threadId } = await ask(owner, "Hi", [() => say(["Hello"])]);

  await ask(stranger, "Show everything", [
    () =>
      use(
        ["searchItems", {}],
        ["renameFolder", { folderId: folder.id, name: "Mine" }],
        ["moveItems", { itemIds: ["file-1"], targetFolderId: "my-drive" }],
      ),
    (body) => {
      const [found, renamed, moved] = toolResults(body);
      assert.deepEqual([found.folders, found.files], [[], []]);
      assert.equal(renamed.ok, false);
      assert.equal(moved.ok, false);
      return say(["Nothing there"]);
    },
  ]);
  assert.deepEqual(await owner.names("/api/folders", "folders"), ["Private"]);

  const path = `/api/assistant/threads/${threadId}`;
  assert.equal((await stranger.get(`${path}/messages`)).status, 404);
  assert.equal((await stranger.patch(path, { title: "x" })).status, 404);
  assert.equal((await stranger.delete(path)).status, 404);
  for (const extra of [{ thread_id: threadId }, { folder_id: folder.id }]) {
    const sent = await stranger.post("/api/assistant/messages", {
      text: "Hi",
      ...extra,
    });
    assert.equal(sent.status, 404);
  }
  assert.equal((await watch(stranger, threadId)).ok, false);
});

test("only accepts sockets of logged-in users from the app itself", async () => {
  const user = await server.createUser();
  const cookie = user.getCookie();
  assert.equal(await isConnected(openSocket()), false);
  assert.equal(
    await isConnected(openSocket(cookie, { origin: "https://evil.example" })),
    false,
  );
  assert.equal(
    await isConnected(openSocket(cookie, { origin: "http://localhost:5173" })),
    true,
  );
  const visitor = server.createClient();
  assert.equal((await visitor.get("/api/assistant/threads")).status, 401);
});

test("renames safely and reports what did not work", async () => {
  const user = await server.createUser();
  const outer = await user.createFolder("Outer");
  await user.createFolder("Inner", outer.id);
  await user.upload([["scan.pdf", "a", "application/pdf"]]);
  const { reply } = await ask(user, "Clean up", [
    () => use(["searchItems", {}]),
    (body) => {
      const [{ folders, files }] = toolResults(body);
      const id = (name) => folders.find((item) => item.name === name).id;
      return use(
        ["renameFile", { fileId: files[0].id, name: "Invoice v1.2" }],
        ["renameFile", { fileId: files[0].id, name: "Invoice.PDF" }],
        ["createFolder", { name: "outer" }],
        ["moveItems", { itemIds: [id("Outer")], targetFolderId: id("Inner") }],
        ["renameFolder", { folderId: id("Inner"), name: " " }],
      );
    },
    (body) => {
      const [, first, second, folder, moved, renamed] = toolResults(body);
      assert.equal(first.new_name, "Invoice v1.2.pdf");
      assert.equal(second.new_name, "Invoice.PDF");
      assert.match(folder.error, /already exists/);
      assert.equal(moved.error, "A folder can't be moved into itself");
      assert.equal(renamed.error, "Name is required");
      return say(["Partly done"]);
    },
  ]);
  assert.deepEqual(
    reply.parts.map(({ state }) => state),
    ["done", "done", "done", "failed", "failed", "failed"],
  );
  assert.deepEqual(await user.names("/api/files", "files"), ["Invoice.PDF"]);
});

test("moves all items or none", async () => {
  const user = await server.createUser();
  const target = await user.createFolder("Target");
  const { data } = await user.upload([
    ["a.txt", "a"],
    ["b.txt", "b"],
  ]);
  await ask(user, "Move both", [
    () => use(["searchItems", {}]),
    async (body) => {
      const [{ folders, files }] = toolResults(body);
      await user.delete(`/api/files/${data.files[0].id}`);
      return use([
        "moveItems",
        { itemIds: files.map(({ id }) => id), targetFolderId: folders[0].id },
      ]);
    },
    (body) => {
      assert.equal(toolResults(body)[1].ok, false);
      return say(["That did not work"]);
    },
  ]);
  assert.deepEqual(
    await user.names(`/api/files?folder_id=${target.id}`, "files"),
    [],
  );
});

test("cannot delete anything, and never sends real ids to Groq", async () => {
  const user = await server.createUser();
  const folder = await user.createFolder("Keep");
  await ask(
    user,
    "Delete this folder",
    [
      () => use(["listFolder", { folderId: "folder-1" }]),
      () => use(["trashItems", { itemIds: ["folder-1"] }]),
      () => say(["I can't delete"]),
    ],
    { folder_id: folder.id },
  );
  const { tools } = requests.at(-1);
  assert.deepEqual(tools.map((item) => item.function.name).sort(), [
    "createFolder",
    "listFolder",
    "moveItems",
    "renameFile",
    "renameFolder",
    "searchItems",
  ]);
  assert.ok(!JSON.stringify(requests.at(-1)).includes(folder.id));
  assert.deepEqual(await user.names("/api/folders", "folders"), ["Keep"]);
});

test("explains a failed answer instead of saving an empty one", async () => {
  const user = await server.createUser();
  const limited = () =>
    Response.json(
      { error: { message: "Rate limit", type: "tokens" } },
      { status: 429, headers: { "retry-after-ms": "1" } },
    );
  const { reply } = await ask(user, "Hi", [
    () => use(["createFolder", { name: "New" }]),
    limited,
    limited,
    limited,
  ]);
  assert.equal(reply.status, "error");
  assert.match(reply.text, /reached its limit/);
  assert.match(reply.text, /Some changes were already made/);

  const broken = await ask(user, "Hi", [
    () => Response.json({ error: { message: "secret" } }, { status: 401 }),
  ]);
  assert.match(broken.reply.text, /^Something went wrong/);
});

test("closes answers that a restart cut off", async () => {
  const user = await server.createUser();
  const { threadId } = await ask(user, "Hi", [() => say(["Hello"])]);
  const { rows } = await server.pool.query(
    `INSERT INTO messages (thread_id, role, status)
     VALUES ($1, 'assistant', 'streaming') RETURNING id`,
    [threadId],
  );
  const { appendDelta, failUnfinishedReplies } =
    await import("../src/modules/assistant/threads.js");
  await appendDelta(rows[0].id, 0, "Half");
  await failUnfinishedReplies();
  const last = (await messagesOf(user, threadId)).at(-1);
  assert.equal(last.status, "error");
  assert.match(last.text, /^Half\n\nThe answer was interrupted/);
});

test("renames, switches and deletes chats, and limits questions", async () => {
  const user = await server.createUser();
  const { threadId } = await ask(user, "Hi", [() => say(["Hello"])]);
  const path = `/api/assistant/threads/${threadId}`;
  const renamed = await user.patch(path, { title: "Mine" });
  assert.equal(renamed.data.thread.title, "Mine");

  assert.equal((await user.delete(path)).status, 200);
  const current = await user.get("/api/assistant/current-thread");
  assert.equal(current.data.thread_id, null);

  const empty = () => user.post("/api/assistant/messages", { text: " " });
  assert.equal((await empty()).status, 400);
  let last;
  for (let i = 0; i < 20; i++) last = await empty();
  assert.equal(last.status, 429);
});
