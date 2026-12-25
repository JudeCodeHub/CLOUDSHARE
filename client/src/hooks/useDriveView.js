import { useState } from "react";
import { readChoice, saveChoice } from "./storedChoice";

const KEY = "drive-view";

// Shows the drive as a "grid" or a "list", and remembers it on this device
export const useDriveView = () => {
  const [view, setView] = useState(
    readChoice(KEY) === "list" ? "list" : "grid",
  );

  const changeView = (next) => {
    saveChoice(KEY, next);
    setView(next);
  };

  return [view, changeView];
};
