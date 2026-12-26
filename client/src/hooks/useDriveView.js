import { useState } from "react";
import { readChoice, saveChoice } from "./storedChoice";

const KEY = "drive-view";

// Shows the drive as a "list" (the default) or a "grid", and remembers it on this device
export const useDriveView = () => {
  const [view, setView] = useState(
    readChoice(KEY) === "grid" ? "grid" : "list",
  );

  const changeView = (next) => {
    saveChoice(KEY, next);
    setView(next);
  };

  return [view, changeView];
};
