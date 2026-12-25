import { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { askAi } from "./askAi";

const HISTORY_LENGTH = 5;
const MAX_ANSWER_LENGTH = 20_000;

// The latest turns that got a full answer, which is what the server accepts
const getHistory = (turns) =>
  turns
    .filter((turn) => turn.answer && !turn.error)
    .slice(-HISTORY_LENGTH)
    .map(({ question, answer }) => ({
      question,
      answer: answer.slice(0, MAX_ANSWER_LENGTH),
    }));

// How each kind of event from the server changes the current turn
const APPLY_EVENT = {
  text: (turn, { text }) => ({ answer: turn.answer + text, status: "" }),
  // Text before a search is an introduction, so start a new paragraph
  status: (turn, { text }) => ({
    status: `${text}...`,
    answer: turn.answer && `${turn.answer.trimEnd()}\n\n`,
  }),
  error: (_turn, { error }) => ({ error }),
  done: (_turn, { sources }) => ({ sources }),
};

const describeFailure = (error, wasStopped) => {
  if (wasStopped) return "Stopped";
  if (error.status) return error.message;
  return "The connection was lost. Please try again.";
};

export const useChat = () => {
  const { setUser } = useApp();
  const [turns, setTurns] = useState([]);
  const controllerRef = useRef(null);
  const isLoading = !!turns.at(-1)?.isLoading;

  const stop = () => controllerRef.current?.abort();
  useEffect(() => stop, []);

  const updateLast = (getChange) =>
    setTurns((prev) => {
      const last = prev.at(-1);
      return [...prev.slice(0, -1), { ...last, ...getChange(last) }];
    });

  const ask = async (text) => {
    const question = text.trim();
    if (!question || isLoading) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setTurns([
      ...turns,
      { question, answer: "", status: "Thinking...", isLoading: true },
    ]);
    try {
      await askAi({
        question,
        history: getHistory(turns),
        signal: controller.signal,
        onEvent: (event) =>
          updateLast((turn) => APPLY_EVENT[event.type](turn, event)),
      });
    } catch (error) {
      if (error.status === 401) setUser(null);
      const message = describeFailure(error, controller.signal.aborted);
      updateLast(() => ({ error: message }));
    } finally {
      updateLast(() => ({ isLoading: false }));
    }
  };

  return { turns, isLoading, ask, stop };
};
