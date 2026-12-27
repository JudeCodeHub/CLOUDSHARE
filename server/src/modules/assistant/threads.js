import { query, withTransaction } from "../../db/pool.js";
import { HttpError, notFound } from "../../lib/errors.js";
import { getLimits } from "../plans/plans.js";

const UNIQUE_VIOLATION = "23505";
const MESSAGE_COLUMNS = "id, role, text, parts, status, created_at";
// The newest ones; a chat never gets this long in practice
const MAX_MESSAGES = 200;

export const getThread = async (userId, threadId) => {
  const { rows } = await query(
    "SELECT id, title FROM threads WHERE id = $1 AND user_id = $2",
    [threadId, userId],
  );
  if (rows.length === 0) throw notFound("Chat");
  return rows[0];
};

export const listThreads = async (userId, { limit, offset }) => {
  const { rows } = await query(
    `SELECT id, title, updated_at FROM threads WHERE user_id = $1
     ORDER BY updated_at DESC, id LIMIT $2 OFFSET $3`,
    [userId, limit + 1, offset],
  );
  return {
    threads: rows.slice(0, limit),
    next_offset: rows.length > limit ? offset + limit : null,
  };
};

export const renameThread = async (userId, threadId, title) => {
  const { rows } = await query(
    `UPDATE threads SET title = $3 WHERE id = $1 AND user_id = $2
     RETURNING id, title, updated_at`,
    [threadId, userId, title],
  );
  if (rows.length === 0) throw notFound("Chat");
  return rows[0];
};

// Keeps a title that the user has typed in the meantime
export const replaceTitle = (threadId, oldTitle, title) =>
  query("UPDATE threads SET title = $3 WHERE id = $1 AND title = $2", [
    threadId,
    oldTitle,
    title,
  ]);

export const deleteThread = async (userId, threadId) => {
  const { rowCount } = await query(
    "DELETE FROM threads WHERE id = $1 AND user_id = $2",
    [threadId, userId],
  );
  if (rowCount === 0) throw notFound("Chat");
};

export const getCurrentThread = async (userId) => {
  const { rows } = await query(
    "SELECT thread_id FROM current_threads WHERE user_id = $1",
    [userId],
  );
  return rows[0]?.thread_id ?? null;
};

export const setCurrentThread = async (userId, threadId) => {
  if (threadId === null) {
    await query("DELETE FROM current_threads WHERE user_id = $1", [userId]);
    return;
  }
  await getThread(userId, threadId);
  await query(
    `INSERT INTO current_threads (user_id, thread_id) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET thread_id = excluded.thread_id`,
    [userId, threadId],
  );
};

// Throwing rolls back the count and the question together
const countRequest = async (db, userId) => {
  const { aiRequests } = await getLimits(db, userId);
  const { rows } = await db.query(
    `INSERT INTO ai_requests (user_id) VALUES ($1)
     ON CONFLICT (user_id, day) DO UPDATE SET count = ai_requests.count + 1
     RETURNING count`,
    [userId],
  );
  if (rows[0].count > aiRequests) {
    throw new HttpError(
      429,
      `You used your ${aiRequests} AI requests for today. Try again tomorrow.`,
    );
  }
};

// Saves the question with an empty reply, in a new chat if there is no threadId
export const addQuestion = async (userId, { threadId, title, text }) => {
  try {
    return await withTransaction(async (db) => {
      const { rows: threads } = threadId
        ? await db.query(
            `UPDATE threads SET updated_at = now()
             WHERE id = $1 AND user_id = $2 RETURNING id`,
            [threadId, userId],
          )
        : await db.query(
            "INSERT INTO threads (user_id, title) VALUES ($1, $2) RETURNING id",
            [userId, title],
          );
      if (threads.length === 0) throw notFound("Chat");
      const [{ id }] = threads;
      await db.query(
        `INSERT INTO current_threads (user_id, thread_id) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET thread_id = excluded.thread_id`,
        [userId, id],
      );
      await countRequest(db, userId);
      await db.query(
        "INSERT INTO messages (thread_id, role, text) VALUES ($1, 'user', $2)",
        [id, text],
      );
      const { rows: replies } = await db.query(
        `INSERT INTO messages (thread_id, role, status)
         VALUES ($1, 'assistant', 'streaming') RETURNING id`,
        [id],
      );
      return { threadId: id, messageId: replies[0].id };
    });
  } catch (error) {
    if (error.code !== UNIQUE_VIOLATION) throw error;
    throw new HttpError(409, "Please wait for the current answer");
  }
};

export const appendDelta = (messageId, sequence, chunk) =>
  query(
    `INSERT INTO message_deltas (message_id, sequence, chunk)
     VALUES ($1, $2, $3)`,
    [messageId, sequence, chunk],
  );

export const saveParts = (messageId, parts) =>
  query("UPDATE messages SET parts = $2 WHERE id = $1", [
    messageId,
    JSON.stringify(parts),
  ]);

export const finishMessage = (messageId, { text, parts, status }) =>
  withTransaction(async (db) => {
    await db.query(
      "UPDATE messages SET text = $2, parts = $3, status = $4 WHERE id = $1",
      [messageId, text, JSON.stringify(parts), status],
    );
    await db.query("DELETE FROM message_deltas WHERE message_id = $1", [
      messageId,
    ]);
  });

// next_sequence tells the browser which live pieces the text already contains
export const listMessages = async (threadId) => {
  const { rows } = await query(
    `SELECT id, role, parts, status, created_at,
       CASE status WHEN 'streaming' THEN coalesce(d.text, '') ELSE m.text END AS text,
       coalesce(d.next_sequence, 0) AS next_sequence
     FROM (
       SELECT ${MESSAGE_COLUMNS} FROM messages WHERE thread_id = $1
       ORDER BY created_at DESC LIMIT ${MAX_MESSAGES}
     ) m
     LEFT JOIN LATERAL (
       SELECT string_agg(chunk, '' ORDER BY sequence) AS text,
         max(sequence) + 1 AS next_sequence
       FROM message_deltas WHERE message_id = m.id
     ) d ON true
     ORDER BY created_at`,
    [threadId],
  );
  return rows;
};

// What the model reads again, oldest first
export const recentMessages = async (threadId, limit) => {
  const { rows } = await query(
    `SELECT role, text FROM messages
     WHERE thread_id = $1 AND status = 'complete'
     ORDER BY created_at DESC LIMIT $2`,
    [threadId, limit],
  );
  return rows.reverse();
};

// Replies that were cut off when the server stopped
export const failUnfinishedReplies = async () => {
  await query(
    `UPDATE messages SET status = 'error', text = coalesce(
       (SELECT string_agg(chunk, '' ORDER BY sequence) || E'\\n\\n'
        FROM message_deltas WHERE message_id = messages.id), ''
     ) || 'The answer was interrupted. Please check your files and try again.'
     WHERE status = 'streaming'`,
  );
  await query(
    `DELETE FROM message_deltas USING messages
     WHERE messages.id = message_id AND messages.status <> 'streaming'`,
  );
};
