import { Router } from "express";
import { z } from "zod";
import { features } from "../../config/env.js";
import { HttpError } from "../../lib/errors.js";
import { assistantLimiter } from "../../middleware/security.js";
import { idParams, validate } from "../../middleware/validate.js";
import { folderRef, getFolder } from "../folders/folders.js";
import { getSystemPrompt } from "./prompt.js";
import { createTitle, startRun } from "./runner.js";
import {
  addQuestion,
  deleteThread,
  getCurrentThread,
  getThread,
  listMessages,
  listThreads,
  renameThread,
  setCurrentThread,
} from "./threads.js";
import { buildTools } from "./tools.js";

const THREADS_PER_PAGE = 20;

const threadId = z.uuid("Invalid chat").nullable().default(null);
const withId = validate({ params: idParams });

export const assistantRouter = Router();

assistantRouter.use((_req, _res, next) => {
  if (!features.assistant) throw new HttpError(404, "Not found");
  next();
});

// Answers at once; the reply itself arrives over the socket
assistantRouter.post(
  "/messages",
  assistantLimiter,
  validate({
    body: z.object({
      thread_id: threadId,
      folder_id: folderRef.default(null),
      text: z
        .string("Write a message first")
        .trim()
        .min(1, "Write a message first")
        .max(4000, "The message is too long"),
    }),
  }),
  async (req, res) => {
    const { thread_id, folder_id, text } = req.valid.body;
    const folder = folder_id
      ? await getFolder(req.userId, folder_id)
      : { id: null, name: "My Drive" };
    const { tools, getFolderId } = buildTools(req.userId);
    const title = text.slice(0, 80);
    const question = await addQuestion(req.userId, {
      threadId: thread_id,
      title,
      text,
    });
    startRun({
      ...question,
      tools,
      system: getSystemPrompt({
        today: new Date().toISOString().slice(0, 10),
        folder: { id: getFolderId(folder.id), name: folder.name },
      }),
    });
    if (!thread_id) createTitle(question.threadId, title, text);
    res.status(202).json({ thread_id: question.threadId });
  },
);

assistantRouter.get("/current-thread", async (req, res) => {
  res.json({ thread_id: await getCurrentThread(req.userId) });
});

assistantRouter.put(
  "/current-thread",
  validate({ body: z.object({ thread_id: threadId }) }),
  async (req, res) => {
    await setCurrentThread(req.userId, req.valid.body.thread_id);
    res.json({ thread_id: req.valid.body.thread_id });
  },
);

assistantRouter.get(
  "/threads",
  validate({
    query: z.object({ offset: z.coerce.number().int().min(0).default(0) }),
  }),
  async (req, res) => {
    const { offset } = req.valid.query;
    res.json(
      await listThreads(req.userId, { limit: THREADS_PER_PAGE, offset }),
    );
  },
);

assistantRouter.get("/threads/:id/messages", withId, async (req, res) => {
  const thread = await getThread(req.userId, req.valid.params.id);
  res.json({ messages: await listMessages(thread.id) });
});

assistantRouter.patch(
  "/threads/:id",
  validate({
    params: idParams,
    body: z.object({
      title: z
        .string("Title is required")
        .trim()
        .min(1, "Title is required")
        .max(80, "Title is too long"),
    }),
  }),
  async (req, res) => {
    const { params, body } = req.valid;
    res.json({ thread: await renameThread(req.userId, params.id, body.title) });
  },
);

assistantRouter.delete("/threads/:id", withId, async (req, res) => {
  await deleteThread(req.userId, req.valid.params.id);
  res.json({ message: "Chat deleted" });
});
