import { useEffect, useState } from "react";
import { isUnfinished } from "../context/uploadQueue";
import { uploadQueue } from "../context/useUpload";

const sum = (items, getValue) =>
  items.reduce((total, item) => total + getValue(item), 0);

const formatTimeLeft = (seconds) => {
  if (seconds < 60) return "Less than a minute left";
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `About ${minutes} minutes left`;
  const hours = Math.round(minutes / 60);
  return `About ${hours} ${hours === 1 ? "hour" : "hours"} left`;
};

// Measures the upload speed every second to tell how long the rest will take
export const useTimeLeft = (isUploading) => {
  const [seconds, setSeconds] = useState(null);

  useEffect(() => {
    if (!isUploading) return;
    const getSent = () => sum(uploadQueue.getItems(), (item) => item.sent);
    let previous = getSent();
    let speed = null;
    const timer = setInterval(() => {
      const sent = getSent();
      const current = Math.max(0, sent - previous);
      previous = sent;
      speed = speed === null ? current : speed * 0.7 + current * 0.3;
      const left = sum(
        uploadQueue.getItems().filter(isUnfinished),
        (item) => item.size - item.sent,
      );
      setSeconds(speed > 0 ? left / speed : null);
    }, 1000);
    return () => {
      clearInterval(timer);
      setSeconds(null);
    };
  }, [isUploading]);

  return seconds === null
    ? "Calculating the time left..."
    : formatTimeLeft(seconds);
};
