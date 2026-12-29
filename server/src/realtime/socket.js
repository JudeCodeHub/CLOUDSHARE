import cookieParser from "cookie-parser";
import { Server } from "socket.io";
import { z } from "zod";
import { env } from "../config/env.js";
import { findSessionUser, getSessionToken } from "../modules/auth/sessions.js";
import { getThread } from "../modules/assistant/threads.js";

const threadRoom = (threadId) => `thread:${threadId}`;
const userRoom = (userId) => `user:${userId}`;
const threadMessage = z.object({ thread_id: z.uuid() });

let io;

// Browsers don't limit which sites can open a socket, so check it here
const isAllowedOrigin = ({ headers }) =>
  !headers.origin ||
  headers.origin === new URL(env.CLIENT_URL).origin ||
  URL.parse(headers.origin)?.host === headers.host;

// Runs on every subscribe too, so an ended session gets no more chats
const getUserId = (socket) => findSessionUser(getSessionToken(socket.request));

const subscribe = async (socket, message) => {
  const { thread_id } = threadMessage.parse(message);
  const userId = await getUserId(socket);
  await getThread(userId, thread_id);
  await socket.join(threadRoom(thread_id));
};

export const attachSocket = (httpServer) => {
  io = new Server(httpServer, {
    // Under /api, so that one proxy rule is enough
    path: "/api/socket.io",
    serveClient: false,
    cors: { origin: env.CLIENT_URL, credentials: true },
    allowRequest: (req, callback) => callback(null, isAllowedOrigin(req)),
    maxHttpBufferSize: 10_000,
  });
  io.engine.use(cookieParser());

  io.use(async (socket, next) => {
    try {
      socket.data.userId = await getUserId(socket);
      next(socket.data.userId ? undefined : new Error("Please log in"));
    } catch {
      next(new Error("Something went wrong"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(userRoom(socket.data.userId));
    socket.on("thread:subscribe", (message, reply) => {
      const answer = typeof reply === "function" ? reply : () => {};
      subscribe(socket, message).then(
        () => answer({ ok: true }),
        () => answer({ ok: false }),
      );
    });
    socket.on("thread:unsubscribe", (message) => {
      const { data } = threadMessage.safeParse(message);
      if (data) socket.leave(threadRoom(data.thread_id));
    });
  });
  return io;
};

export const emitToThread = (threadId, event) =>
  io
    ?.to(threadRoom(threadId))
    .emit("thread", { thread_id: threadId, ...event });

// Says only that something changed, so the app asks for its lists again
export const emitChanged = (userId) =>
  io?.to(userRoom(userId)).emit("changed");

// Announces every successful request that may have changed something
export const announceChanges = (req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode < 400) emitChanged(req.userId);
    });
  }
  next();
};
