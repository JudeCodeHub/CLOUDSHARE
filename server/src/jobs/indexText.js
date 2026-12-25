import { Worker } from "node:worker_threads";
import { withTransaction } from "../db/pool.js";
import { getObject } from "../storage/s3.js";

const MAX_CHARACTERS = 500_000;
const PASSAGE_LENGTH = 1500;
const PDF_TIMEOUT_MS = 30_000;

// Uses a separate thread, which is stopped if it takes too long
const readPdf = (data) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./pdfWorker.js", import.meta.url), {
      workerData: data,
      resourceLimits: { maxOldGenerationSizeMb: 256 },
      // The worker handles untrusted files, so it gets no passwords or keys
      env: {},
    });
    const timer = setTimeout(() => {
      reject(new Error("Reading the PDF took too long"));
      worker.terminate();
    }, PDF_TIMEOUT_MS);
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("The PDF reader stopped"));
    });
  });

// Cuts at a space where possible, so words stay whole
const splitText = (text) => {
  const passages = [];
  let start = 0;
  while (start < text.length) {
    let end = start + PASSAGE_LENGTH;
    if (end < text.length) {
      const space = text.lastIndexOf(" ", end);
      if (space > start + PASSAGE_LENGTH / 2) end = space;
    }
    const passage = text.slice(start, end).trim();
    if (passage) passages.push(passage);
    start = end;
  }
  return passages;
};

export const indexText = async (file) => {
  const data = await getObject(file.s3_key);
  let text;
  try {
    text =
      file.mime_type === "application/pdf"
        ? await readPdf(data)
        : data.toString("utf8");
  } catch (error) {
    // For example a damaged PDF, or one with a password
    console.warn(`No text for file ${file.id}: ${error.message}`);
    return;
  }

  // PostgreSQL can't store the zero character
  const passages = splitText(
    text.replaceAll("\0", "").slice(0, MAX_CHARACTERS).toWellFormed(),
  );
  await withTransaction(async (db) => {
    // Stops the file from being deleted until its passages are saved
    const { rowCount } = await db.query(
      "SELECT 1 FROM files WHERE id = $1 FOR KEY SHARE",
      [file.id],
    );
    if (rowCount === 0) return;
    await db.query("DELETE FROM file_passages WHERE file_id = $1", [file.id]);
    await db.query(
      `INSERT INTO file_passages (file_id, position, content)
       SELECT $1, position, content
       FROM unnest($2::text[]) WITH ORDINALITY AS p (content, position)`,
      [file.id, passages],
    );
  });
};
