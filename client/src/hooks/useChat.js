import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import api from "../config/api";
import { socket } from "../config/socket";

const RETRY_MS = 3000;

const createState = (threadId) => ({
  threadId,
  messages: null,
  live: {}, // By message: { chunks, parts, final }
  hasError: false,
});

const applyEvent = (live, event) => {
  const entry = live[event.message_id] ?? { chunks: [] };
  const changes = {
    "ai.delta": () => ({ chunks: [...entry.chunks, event] }),
    "ai.step": () => ({ parts: event.parts }),
    "ai.finished": () => ({
      final: { text: event.text, parts: event.parts, status: event.status },
    }),
  }[event.type]?.();
  return changes
    ? { ...live, [event.message_id]: { ...entry, ...changes } }
    : live;
};

// Adds the live pieces that the loaded text does not contain yet
const mergeLive = (message, entry) => {
  if (!entry || message.status !== "streaming") return message;
  if (entry.final) return { ...message, ...entry.final };
  const added = entry.chunks
    .filter(({ sequence }) => sequence >= message.next_sequence)
    .map(({ chunk }) => chunk);
  return {
    ...message,
    text: message.text + added.join(""),
    parts: entry.parts ?? message.parts,
  };
};

// The messages of a chat, kept up to date while an answer is written
export const useChat = (threadId, { onItemsChanged, onMissing }) => {
  const [saved, setSaved] = useState(() => createState(threadId));
  const latestLoad = useRef(0);
  const state = saved.threadId === threadId ? saved : createState(threadId);

  const update = useCallback(
    (getChanges) =>
      setSaved((prev) => {
        const current =
          prev.threadId === threadId ? prev : createState(threadId);
        return { ...current, ...getChanges(current) };
      }),
    [threadId],
  );

  const handleMissing = useEffectEvent(() => onMissing());
  const handleItemsChanged = useEffectEvent(() => onItemsChanged());

  // Resolves to whether the chat still exists
  const load = useCallback(async () => {
    const loadId = ++latestLoad.current;
    try {
      const { data } = await api.get(
        `/api/assistant/threads/${threadId}/messages`,
      );
      if (loadId !== latestLoad.current) return true;
      update(() => ({ messages: data.messages, hasError: false }));
      return true;
    } catch (error) {
      if (loadId !== latestLoad.current) return true;
      update(() => ({ hasError: true }));
      return error.response?.status !== 404;
    }
  }, [threadId, update]);

  useEffect(() => {
    if (!threadId) return;
    let isCurrent = true;
    const reload = async () => {
      const exists = await load();
      if (isCurrent && !exists) handleMissing();
    };
    // Subscribing first and loading second means that no piece gets lost
    const subscribe = async () => {
      await socket
        .timeout(RETRY_MS)
        .emitWithAck("thread:subscribe", { thread_id: threadId })
        .catch(() => {});
      if (isCurrent) reload();
    };
    const handleEvent = (event) => {
      if (event.thread_id !== threadId) return;
      update(({ live }) => ({ live: applyEvent(live, event) }));
      if (event.has_changed) handleItemsChanged();
    };
    socket.on("connect", subscribe);
    socket.on("thread", handleEvent);
    if (socket.connected) subscribe();
    else {
      socket.connect();
      reload();
    }
    return () => {
      isCurrent = false;
      socket.off("connect", subscribe);
      socket.off("thread", handleEvent);
      if (socket.connected) {
        socket.emit("thread:unsubscribe", { thread_id: threadId });
      }
    };
  }, [threadId, load, update]);

  const messages = (state.messages ?? []).map((message) =>
    mergeLive(message, state.live[message.id]),
  );
  const isAnswering = messages.some(({ status }) => status === "streaming");

  // Without a live connection the answer is fetched every few seconds
  useEffect(() => {
    if (!isAnswering) return;
    const timer = setInterval(() => {
      if (socket.connected) return;
      socket.connect();
      load();
    }, RETRY_MS);
    return () => clearInterval(timer);
  }, [isAnswering, load]);

  return {
    messages,
    isAnswering,
    isLoading: !!threadId && !state.messages && !state.hasError,
    hasError: state.hasError && !state.messages,
    reload: load,
  };
};
