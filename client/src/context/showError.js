import { toast } from "react-hot-toast";
import { getErrorMessage } from "../config/api";

export const showError = (error, fallback) =>
  toast.error(
    error?.code === "ERR_NETWORK"
      ? "Can't reach the server. Check your connection."
      : getErrorMessage(error, fallback),
  );
