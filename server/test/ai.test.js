import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { eventually, startTestServer } from "./helpers.js";

// A stand-in for the Claude API that gives the queued answers
let answers = [];
let received = [];
const claude = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  received.push(JSON.parse(body));
  const answer = answers.shift();
  if (!answer) {
    res.writeHead(400, { "content-type": "application/json" });
    res.end(
      '{"type":"error","error":{"type":"invalid_request_error","message":"No answer"}}',
    );
    return;
  }
  res.writeHead(200, { "content-type": "text/event-stream" });
  const send = (data) =>
    res.write(`event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`);
  send({
    type: "message_start",
    message: {
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: "test",
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    },
  });
  const isTool = !!answer.name;
  send({
    type: "content_block_start",
    index: 0,
    content_block: isTool
      ? { type: "tool_use", id: "toolu_1", name: answer.name, input: {} }
      : { type: "text", text: "" },
  });
  send({
    type: "content_block_delta",
    index: 0,
    delta: isTool
      ? { type: "input_json_delta", partial_json: JSON.stringify(answer.input) }
      : { type: "text_delta", text: answer.text },
  });
  send({ type: "content_block_stop", index: 0 });
  send({
    type: "message_delta",
    delta: {
      stop_reason: isTool ? "tool_use" : "end_turn",
      stop_sequence: null,
    },
    usage: { output_tokens: 1 },
  });
  send({ type: "message_stop" });
  res.end();
});

let server;
before(async () => {
  await new Promise((resolve) => claude.listen(0, resolve));
  const { port } = claude.address();
  process.env.ANTHROPIC_BASE_URL = `http://localhost:${port}`;
  server = await startTestServer("ai");
});
after(async () => {
  claude.close();
  await server?.stop();
});

const textIsRead = () =>
  eventually(
    async () =>
      (await server.pool.query("SELECT 1 FROM file_jobs")).rowCount === 0,
  );

const ask = async (user, body, claudeAnswers) => {
  answers = claudeAnswers;
  received = [];
  const response = await fetch(`${server.baseUrl}/api/ai/ask`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: user.getCookie() },
    body: JSON.stringify(body),
  });
  const lines = (await response.text())
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  return { status: response.status, lines };
};

const createPdf = (text) => {
  const content = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const body = objects.map((o, i) => `${i + 1} 0 obj\n${o}\nendobj\n`).join("");
  return `%PDF-1.4\n${body}trailer\n<< /Root 1 0 R /Size 6 >>\n%%EOF\n`;
};

// What the tool gave back to Claude in the last request
const toolResult = () =>
  JSON.parse(received.at(-1).messages.at(-1).content[0].content);

test("answers come from the text of the user's own files", async () => {
  const [user, other] = [await server.createUser(), await server.createUser()];
  await user.upload([["lease.txt", "The rental deposit is 900 euros."]]);
  await other.upload([["secret.txt", "My deposit is 1 million."]]);
  await textIsRead();

  const { status, lines } = await ask(
    user,
    { question: "How much is the deposit?" },
    [
      { name: "search_files", input: { query: "deposits rent" } },
      { text: "900 euros, says lease.txt." },
    ],
  );
  assert.equal(status, 200);
  assert.deepEqual(
    lines.map((l) => l.type),
    ["status", "text", "done"],
  );
  assert.equal(lines[1].text, "900 euros, says lease.txt.");
  assert.deepEqual(
    lines[2].sources.map((f) => f.name),
    ["lease.txt"],
  );
  const passages = toolResult();
  assert.equal(passages.length, 1);
  assert.match(passages[0].passage, /900 euros/);
});

test("PDF files can be read, and other people's files can't", async () => {
  const [user, other] = [await server.createUser(), await server.createUser()];
  const { data } = await user.upload([
    [
      "plan.pdf",
      createPdf("The launch is on 15 September."),
      "application/pdf",
    ],
    ["broken.pdf", "not a pdf", "application/pdf"],
  ]);
  await textIsRead();
  const read = { name: "read_file", input: { file_id: data.files[0].id } };

  await ask(user, { question: "Summarize the plan" }, [read, { text: "ok" }]);
  assert.match(toolResult().text, /15 September/);
  const { lines } = await ask(other, { question: "Read it" }, [
    read,
    { text: "no" },
  ]);
  assert.equal(toolResult(), "File not found");
  assert.deepEqual(lines.at(-1).sources, []);
});

test("files in trash are left out", async () => {
  const user = await server.createUser();
  const { data } = await user.upload([["old.txt", "The password is banana."]]);
  await textIsRead();
  await user.delete(`/api/files/${data.files[0].id}`);
  await ask(user, { question: "Password?" }, [
    { name: "search_files", input: { query: "banana" } },
    { text: "Not found." },
  ]);
  assert.deepEqual(toolResult(), []);
  await ask(user, { question: "Which files?" }, [
    { name: "list_files", input: {} },
    { text: "None." },
  ]);
  assert.deepEqual(toolResult(), []);
});

test("follow-up questions include the chat so far", async () => {
  const user = await server.createUser();
  const history = [{ question: "First?", answer: "Yes." }];
  await ask(user, { question: "And then?", history }, [{ text: "Done." }]);
  assert.deepEqual(received[0].messages, [
    { role: "user", content: "First?" },
    { role: "assistant", content: "Yes." },
    { role: "user", content: "And then?" },
  ]);
});

test("Claude has to answer after a few searches", async () => {
  const user = await server.createUser();
  const search = { name: "list_files", input: {} };
  await ask(user, { question: "Loop" }, [
    ...Array(5).fill(search),
    { text: "Enough." },
  ]);
  assert.equal(received.length, 6);
  assert.equal(received.at(-1).tool_choice.type, "none");
});

test("the daily limit holds for parallel questions", async () => {
  const user = await server.createUser();
  answers = Array(10).fill({ text: "Hi." });
  const statuses = await Promise.all(
    Array.from({ length: 10 }, async () => {
      const response = await fetch(`${server.baseUrl}/api/ai/ask`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: user.getCookie(),
        },
        body: '{"question":"Hi"}',
      });
      await response.text();
      return response.status;
    }),
  );
  assert.equal(statuses.filter((s) => s === 200).length, 6);
  assert.equal(statuses.filter((s) => s === 429).length, 4);
});

test("a failure at Claude gives a clear message", async () => {
  const user = await server.createUser();
  const { lines } = await ask(user, { question: "Hi" }, []);
  assert.deepEqual(lines, [
    { type: "error", error: "Claude could not answer. Please try again." },
  ]);
});
