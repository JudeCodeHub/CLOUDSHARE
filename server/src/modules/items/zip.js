import { pipeline } from "node:stream/promises";
import yazl from "yazl";
import { query } from "../../db/pool.js";
import { HttpError, notFound } from "../../lib/errors.js";
import { getObjectStream } from "../../storage/s3.js";
import { listFolders } from "../folders/folders.js";

const MAX_BYTES = 1024 ** 3;
const MAX_FILES = 5000;

// Names may contain characters that mean something else inside a ZIP or on Windows
const toSafeName = (name) => {
  // eslint-disable-next-line no-control-regex -- control characters are not allowed
  const safe = name.replace(/[/\\<>:"|?*\u0000-\u001f]/g, "_");
  return /^\.*$/.test(safe) ? "_" : safe;
};

// Gives a second "photo.jpg" in the same folder the name "photo (1).jpg"
const createNamer = () => {
  const usedPaths = new Set();
  return (folderPath, name) => {
    const safeName = toSafeName(name);
    const [, base, extension] = safeName.match(/^(.+?)(\.[^.]*)?$/);
    let path = folderPath + safeName;
    for (let i = 1; usedPaths.has(path.toLowerCase()); i++) {
      path = `${folderPath}${base} (${i})${extension ?? ""}`;
    }
    usedPaths.add(path.toLowerCase());
    return path;
  };
};

// Lists what goes into the ZIP: { name, size, folderPaths, files: [{ path, … }] }
export const planZip = async (userId, { folder_ids, file_ids }) => {
  const folders = await listFolders(userId, {
    search: "",
    orderBy: "lower(name), id",
  });
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const selected = new Set(folder_ids);
  const isInSelected = (folderId) => {
    for (let f = byId.get(folderId); f; f = byId.get(f.parent_id)) {
      if (selected.has(f.id)) return true;
    }
    return false;
  };

  const getPath = createNamer();
  const pathById = new Map();
  const addFolder = (folder, parentPath) => {
    const path = `${getPath(parentPath, folder.name)}/`;
    pathById.set(folder.id, path);
    folders
      .filter((child) => child.parent_id === folder.id)
      .forEach((child) => addFolder(child, path));
  };
  // A selected folder inside another selected one is already part of that one
  const roots = folders.filter(
    (folder) => selected.has(folder.id) && !isInSelected(folder.parent_id),
  );
  roots.forEach((folder) => addFolder(folder, ""));

  const { rows } = await query(
    `SELECT name, size, s3_key, folder_id, created_at FROM files
     WHERE owner_id = $1 AND trashed_at IS NULL
       AND (id = ANY($2) OR folder_id = ANY($3))
     ORDER BY lower(name), id`,
    [userId, file_ids, [...pathById.keys()]],
  );
  if (rows.length + roots.length === 0) throw notFound("Items");
  const size = rows.reduce((sum, file) => sum + file.size, 0);
  if (size > MAX_BYTES || rows.length > MAX_FILES) {
    throw new HttpError(
      413,
      `A ZIP can have at most 1 GB and ${MAX_FILES} files. Select fewer items.`,
    );
  }

  const isOneFolder = roots.length === 1 && pathById.size > 0;
  const hasLooseFiles = rows.some((file) => !pathById.has(file.folder_id));
  return {
    name:
      isOneFolder && !hasLooseFiles
        ? `${toSafeName(roots[0].name)}.zip`
        : "CloudShare files.zip",
    size,
    folderPaths: [...pathById.values()],
    files: rows.map((file) => ({
      ...file,
      path: getPath(pathById.get(file.folder_id) ?? "", file.name),
    })),
  };
};

// Copies one file at a time from storage, so it needs little memory
export const sendZip = async (res, { name, folderPaths, files }) => {
  const zip = new yazl.ZipFile();
  const controller = new AbortController();
  // Stops reading from storage when the download is cancelled
  res.on("close", () => controller.abort());
  zip.on("error", (error) => zip.outputStream.destroy(error));

  folderPaths.forEach((path) => zip.addEmptyDirectory(path));
  for (const { path, size, s3_key, created_at } of files) {
    // Photos and videos hardly get smaller, and this way the total size is known
    zip.addReadStreamLazy(
      path,
      { size, compress: false, mtime: created_at },
      (callback) => {
        getObjectStream(s3_key, controller.signal).then(
          (stream) => {
            stream.on("error", (error) => zip.outputStream.destroy(error));
            callback(null, stream);
          },
          (error) => callback(error),
        );
      },
    );
  }

  res.attachment(name);
  zip.end((totalSize) => {
    if (totalSize > 0) res.set("Content-Length", String(totalSize));
  });
  try {
    await pipeline(zip.outputStream, res);
  } catch (error) {
    // The browser shows a failed download, because the connection breaks off
    res.destroy();
    if (!controller.signal.aborted) console.error("ZIP failed:", error);
  }
};
