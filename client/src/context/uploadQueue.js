const MAX_ACTIVE = 3;

export const isUnfinished = (item) =>
  item.status === "waiting" || item.status === "uploading";

// Uploads a few files at the same time and keeps the others waiting.
// It lives outside React, so progress only redraws the upload panel.
export const createUploadQueue = ({ send, describeError }) => {
  let items = [];
  let savedCount = 0;
  let nextId = 1;
  const listeners = new Set();
  const controllers = new Map();

  const setItems = (next) => {
    items = next;
    listeners.forEach((listener) => listener());
  };

  const change = (id, changes) =>
    setItems(
      items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );

  const startNext = () => {
    const free = MAX_ACTIVE - controllers.size;
    items
      .filter((item) => item.status === "waiting")
      .slice(0, Math.max(0, free))
      .forEach(upload);
  };

  const upload = async (item) => {
    const { id, size } = item;
    const controller = new AbortController();
    const { signal } = controller;
    controllers.set(id, controller);
    change(id, { status: "uploading" });
    try {
      await send(item, {
        signal,
        onProgress: (fraction) => {
          if (!signal.aborted) change(id, { sent: fraction * size });
        },
      });
      // Counted even if it was cancelled too late, because the file was saved
      savedCount += 1;
      change(id, { status: "done", sent: size });
    } catch (error) {
      if (!signal.aborted) {
        change(id, { status: "failed", sent: 0, error: describeError(error) });
      }
    } finally {
      controllers.delete(id);
      startNext();
    }
  };

  const remove = (shouldRemove) => {
    const removed = items.filter(shouldRemove);
    if (removed.length === 0) return;
    // First out of the list, so that a stopped upload can't change it
    setItems(items.filter((item) => !shouldRemove(item)));
    removed.forEach((item) => controllers.get(item.id)?.abort());
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getItems: () => items,
    getSavedCount: () => savedCount,

    // Files that don't fit are listed as failed, and the others still go up
    add: (files, { folderId, freeSpace, maxFileSize }) => {
      let free = freeSpace;
      const added = files.map((file) => {
        let error = null;
        if (file.size > maxFileSize) error = "Too large for your plan";
        else if (file.size > free) error = "Not enough storage space";
        else free -= file.size;
        return {
          id: nextId++,
          file,
          folderId,
          size: file.size,
          sent: 0,
          status: error ? "failed" : "waiting",
          error,
        };
      });
      setItems([...items, ...added]);
      startNext();
    },
    retry: (id) => {
      change(id, { status: "waiting", error: null });
      startNext();
    },
    cancel: (id) => remove((item) => item.id === id),
    cancelUnfinished: () => remove(isUnfinished),
    clear: () => remove(() => true),
  };
};
