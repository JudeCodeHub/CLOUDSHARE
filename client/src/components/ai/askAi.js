import api from "../../config/api";

// Uses fetch, because Axios can't read a response piece by piece
export const askAi = async ({ question, history, signal, onEvent }) => {
  const response = await fetch(`${api.defaults.baseURL}/api/ai/ask`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, history }),
    signal,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.error || "Something went wrong");
    error.status = response.status;
    throw error;
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    // One JSON object per line; the last line may not be complete yet
    const lines = (buffer + value).split("\n");
    buffer = lines.pop();
    lines.forEach((line) => onEvent(JSON.parse(line)));
  }
};
