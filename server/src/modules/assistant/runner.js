import { createGroq } from "@ai-sdk/groq";
import {
  APICallError,
  generateText,
  isStepCount,
  RetryError,
  streamText,
} from "ai";
import { env } from "../../config/env.js";
import { emitToThread } from "../../realtime/socket.js";
import {
  appendDelta,
  finishMessage,
  recentMessages,
  replaceTitle,
  saveParts,
} from "./threads.js";

const MODEL = "openai/gpt-oss-120b";
const TITLE_MODEL = "openai/gpt-oss-20b";
const HISTORY_MESSAGES = 20;
const HISTORY_CHARACTERS = 2000;
const MAX_STEPS = 10;
const TIMEOUT_MS = 2 * 60 * 1000;

const groq = createGroq({ apiKey: env.GROQ_API_KEY });
// Less thinking also uses less of the limit per minute
const providerOptions = { groq: { reasoningEffort: "low" } };

const getCause = (error) =>
  RetryError.isInstance(error) ? error.lastError : error;

// Without the request, which contains the messages of the user
const logError = (threadId, error) => {
  const cause = getCause(error);
  console.error(
    `The assistant failed in chat ${threadId}:`,
    APICallError.isInstance(cause)
      ? `Groq answered ${cause.statusCode}: ${cause.message}`
      : cause,
  );
};

const describeError = (error) => {
  const cause = getCause(error);
  if (APICallError.isInstance(cause) && [413, 429].includes(cause.statusCode)) {
    return "The assistant has reached its limit for now. Please try again in a few minutes.";
  }
  return "Something went wrong while answering. Please try again.";
};

const getHistory = async (threadId) => {
  const messages = await recentMessages(threadId, HISTORY_MESSAGES);
  return messages
    .filter(({ text }) => text)
    .map(({ role, text }) => ({
      role,
      content: text.slice(0, HISTORY_CHARACTERS),
    }));
};

// Answers in the background. Each piece is saved before it goes to the browser.
const run = async ({ threadId, messageId, system, tools }) => {
  const parts = [];
  let text = "";
  let sequence = 0;
  let needsBreak = false;
  const emit = (type, data) =>
    emitToThread(threadId, { type, message_id: messageId, ...data });

  const addText = async (addition) => {
    // Text before and after a tool belongs in separate paragraphs
    const chunk = needsBreak ? `\n\n${addition}` : addition;
    needsBreak = false;
    text += chunk;
    await appendDelta(messageId, sequence, chunk);
    emit("ai.delta", { sequence, chunk });
    sequence += 1;
  };

  const updateStep = async (callId, changes) => {
    const step = parts.find((part) => part.call_id === callId);
    if (!step) return;
    Object.assign(step, changes);
    await saveParts(messageId, parts);
    emit("ai.step", { parts, has_changed: !!changes.has_changed });
  };

  const handlers = {
    "text-delta": (part) => part.text && addText(part.text),
    "tool-call": async (part) => {
      needsBreak = text !== "";
      parts.push({
        type: "tool",
        call_id: part.toolCallId,
        tool: part.toolName,
      });
      await updateStep(part.toolCallId, { state: "running" });
    },
    "tool-result": ({ toolCallId, output }) =>
      updateStep(toolCallId, {
        state: output.ok ? "done" : "failed",
        folder: output.folder?.id ? output.folder : null,
        has_changed: output.ok && output.changed,
      }),
    "tool-error": (part) => updateStep(part.toolCallId, { state: "failed" }),
    // The SDK reports these in the stream instead of throwing them
    error: ({ error }) => {
      throw error;
    },
    abort: () => {
      throw new Error("The answer took too long");
    },
  };

  const finish = async (status) => {
    await finishMessage(messageId, { text, parts, status });
    emit("ai.finished", { text, parts, status });
  };

  try {
    const result = streamText({
      model: groq(MODEL),
      instructions: system,
      messages: await getHistory(threadId),
      tools,
      stopWhen: isStepCount(MAX_STEPS),
      maxRetries: 2,
      timeout: TIMEOUT_MS,
      providerOptions,
      // Handled below, so don't also print it
      onError: () => {},
    });
    for await (const part of result.stream) await handlers[part.type]?.(part);
    if (needsBreak || !text) {
      await addText("I had to stop before I was finished. Ask me to go on.");
    }
    await finish("complete");
  } catch (error) {
    logError(threadId, error);
    for (const part of parts) {
      if (part.state === "running") part.state = "failed";
    }
    const hasChanged = parts.some((part) => part.has_changed);
    text = [
      text,
      describeError(error),
      hasChanged && "Some changes were already made.",
    ]
      .filter(Boolean)
      .join("\n\n");
    await finish("error");
  }
};

export const startRun = (input) => {
  run(input).catch((error) =>
    console.error(`Could not save the answer in ${input.threadId}:`, error),
  );
};

// Only for looks, so a failure keeps the first title
export const createTitle = async (threadId, oldTitle, question) => {
  try {
    const { text } = await generateText({
      model: groq(TITLE_MODEL),
      instructions:
        "Reply with a short title, at most six words, for a chat that starts with the given message. Use the language of the message. No quotes, and no punctuation at the end.",
      prompt: question.slice(0, HISTORY_CHARACTERS),
      maxRetries: 1,
      timeout: TIMEOUT_MS,
      providerOptions,
    });
    const title = text.trim().slice(0, 80);
    if (title) await replaceTitle(threadId, oldTitle, title);
  } catch (error) {
    console.warn("Could not create a chat title:", error.message);
  }
};
