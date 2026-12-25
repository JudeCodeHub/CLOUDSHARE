import { toast } from "react-hot-toast";
import { getErrorMessage } from "../config/api";

export const describeError = (error, fallback) =>
  error?.code === "ERR_NETWORK"
    ? "Can't reach the server. Check your connection."
    : getErrorMessage(error, fallback);

export const showError = (error, fallback) =>
  toast.error(describeError(error, fallback));
