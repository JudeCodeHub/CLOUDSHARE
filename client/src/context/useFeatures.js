import { useEffect, useState } from "react";
import api from "../config/api";

// The optional features of the server: { password_reset, google_login, assistant }
export const useFeatures = () => {
  const [features, setFeatures] = useState(null);

  useEffect(() => {
    api
      .get("/api/features")
      .then(({ data }) => setFeatures(data))
      // The app works without them, so they just stay hidden
      .catch(() => {});
  }, []);

  return features;
};
