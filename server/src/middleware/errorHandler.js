import multer from "multer";
import { ZodError } from "zod";
import { env } from "../config/env.js";

const UPLOAD_ERRORS = {
  LIMIT_FILE_SIZE: [413, `Files can be at most ${env.MAX_FILE_SIZE_MB} MB`],
  LIMIT_FILE_COUNT: [400, "Too many files in one upload"],
};

const describe = (error) => {
  if (error instanceof ZodError) return [400, error.issues[0].message];
  if (error instanceof multer.MulterError) {
    return UPLOAD_ERRORS[error.code] ?? [400, "Invalid upload"];
  }
  // HttpError, and client errors raised by Express such as malformed JSON
  if (error.status >= 400 && error.status < 500) {
    return [error.status, error.message];
  }
  return [500, "Something went wrong"];
};

export const notFoundHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

// Express recognises error handlers by their four parameters
export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  const [status, message] = describe(error);
  if (status === 500) console.error(`${req.method} ${req.path} failed:`, error);
  res.status(status).json({ error: message });
};
