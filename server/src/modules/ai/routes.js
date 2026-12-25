import { Router } from "express";
import { z } from "zod";
import { env, features } from "../../config/env.js";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { validate } from "../../middleware/validate.js";
import { answerQuestion } from "./answer.js";

const askBody = z.object({
  question: z
    .string("Ask a question")
    .trim()
    .min(1, "Ask a question")
    .max(1000, "The question is too long"),
  // Earlier questions and answers of this chat, so that follow-ups make sense
  history: z
    .array(
      z.object({
        question: z.string().min(1).max(1000),
        answer: z.string().min(1).max(20_000),
      }),
    )
    .max(5)
    .default([]),
});

// Counts first and in one step, so that parallel questions can't pass the limit
const countQuestion = async (userId) => {
  const { rows: total } = await query(
    `SELECT coalesce(sum(questions), 0)::int AS questions FROM ai_usage
     WHERE day = current_date`,
  );
  if (total[0].questions >= env.AI_DAILY_TOTAL) {
    throw new HttpError(429, "Ask AI has reached its limit for today");
  }
  const { rowCount } = await query(
    `INSERT INTO ai_usage AS a (user_id) VALUES ($1)
     ON CONFLICT (day, user_id) DO UPDATE SET questions = a.questions + 1
       WHERE a.questions < $2`,
    [userId, env.AI_DAILY_LIMIT],
  );
  if (rowCount === 0) {
    throw new HttpError(429, "You have used all your questions for today");
  }
};

export const aiRouter = Router();

// Streams the answer while it is written, as one JSON object per line
aiRouter.post("/ask", validate({ body: askBody }), async (req, res) => {
  if (!features.ai) throw new HttpError(503, "Ask AI is not available");
  await countQuestion(req.userId);

  const { question, history } = req.valid.body;
  const messages = history.flatMap((turn) => [
    { role: "user", content: turn.question },
    { role: "assistant", content: turn.answer },
  ]);
  messages.push({ role: "user", content: question });

  // Stops paying for an answer that nobody is waiting for
  const controller = new AbortController();
  res.on("close", () => controller.abort());

  res.set({
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  const send = (event) => res.write(`${JSON.stringify(event)}\n`);
  try {
    await answerQuestion({
      userId: req.userId,
      messages,
      signal: controller.signal,
      send,
    });
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error("Ask AI failed:", error);
    send({
      type: "error",
      error: "Claude could not answer. Please try again.",
    });
  }
  res.end();
});
