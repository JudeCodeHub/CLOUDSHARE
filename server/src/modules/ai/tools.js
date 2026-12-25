import { query } from "../../db/pool.js";

// The tools only read, and userId comes from the session, never from Claude

const PASSAGES_PER_SEARCH = 8;
const PASSAGES_PER_PART = 10;

export const TOOLS = [
  {
    name: "search_files",
    description:
      "Searches inside the text of the user's files and returns the best matching passages. Matches words, not meaning, so try synonyms if nothing is found.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Key words, for example: rent deposit",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "read_file",
    description:
      "Reads the text of one file, about 15,000 characters per part. Use it to summarize a file, or to see more around a passage.",
    input_schema: {
      type: "object",
      properties: {
        file_id: { type: "string", description: "An id from another tool" },
        part: { type: "integer", description: "Starts at 1" },
      },
      required: ["file_id"],
    },
  },
  {
    name: "list_files",
    description:
      "Lists the user's files with their folder, type, size and date, newest first. At most 200. Shows whether a file has readable text.",
    input_schema: { type: "object", properties: {} },
  },
];

const toSource = ({ id, name, mime_type, size, uploader_name }) => ({
  id,
  name,
  mime_type,
  size,
  uploader_name,
});

const searchFiles = async (userId, { query: words }) => {
  const { rows } = await query(
    `SELECT f.id, f.name, f.mime_type, f.size, f.uploader_name, p.content
     FROM file_passages p
     JOIN files f ON f.id = p.file_id,
       -- Any of the words may match; passages with more of them come first
       CAST(replace(plainto_tsquery('english', $2)::text, '&', '|') AS tsquery) q
     WHERE f.owner_id = $1 AND f.trashed_at IS NULL AND p.search @@ q
     ORDER BY ts_rank(p.search, q) DESC, f.id, p.position
     LIMIT ${PASSAGES_PER_SEARCH}`,
    [userId, String(words).slice(0, 500)],
  );
  return {
    result: rows.map(({ id, name, content }) => ({
      file_id: id,
      file_name: name,
      passage: content,
    })),
    sources: rows.map(toSource),
  };
};

const readFile = async (userId, { file_id, part = 1 }) => {
  const { rows } = await query(
    `SELECT id, name, mime_type, size, uploader_name,
       (SELECT count(*)::int FROM file_passages WHERE file_id = f.id) AS passages
     FROM files f
     WHERE id::text = $1 AND owner_id = $2 AND trashed_at IS NULL`,
    [String(file_id), userId],
  );
  if (rows.length === 0) return { result: "File not found", sources: [] };
  const [file] = rows;
  if (file.passages === 0) {
    return { result: "This file has no readable text", sources: [] };
  }
  const parts = Math.ceil(file.passages / PASSAGES_PER_PART);
  const number = Math.min(parts, Math.max(1, Math.trunc(Number(part)) || 1));
  const text = await query(
    `SELECT string_agg(content, ' ' ORDER BY position) AS text FROM file_passages
     WHERE file_id = $1 AND position > $2 AND position <= $3`,
    [file.id, (number - 1) * PASSAGES_PER_PART, number * PASSAGES_PER_PART],
  );
  return {
    result: {
      file_name: file.name,
      part: number,
      parts,
      text: text.rows[0].text,
    },
    sources: [toSource(file)],
  };
};

const listFiles = async (userId) => {
  const { rows } = await query(
    `SELECT f.id AS file_id, f.name AS file_name, coalesce(d.name, 'My Drive') AS folder,
       f.mime_type AS type, f.size AS bytes, f.created_at::date::text AS added,
       f.uploader_name AS sent_by,
       EXISTS (SELECT 1 FROM file_passages WHERE file_id = f.id) AS has_text
     FROM files f LEFT JOIN folders d ON d.id = f.folder_id
     WHERE f.owner_id = $1 AND f.trashed_at IS NULL
     ORDER BY f.created_at DESC, f.id LIMIT 200`,
    [userId],
  );
  return { result: rows, sources: [] };
};

const RUN = {
  search_files: searchFiles,
  read_file: readFile,
  list_files: listFiles,
};

// Returns { result, sources }: what Claude reads, and the files it came from
export const runTool = (userId, { name, input }) => {
  if (!Object.hasOwn(RUN, name)) return { result: "Unknown tool", sources: [] };
  return RUN[name](userId, input ?? {});
};
