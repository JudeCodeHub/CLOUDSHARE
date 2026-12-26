import { tool } from "ai";
import path from "node:path";
import { z, ZodError } from "zod";
import { query, withUserLock } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { ORDER_BY } from "../../lib/sorting.js";
import { itemName } from "../../middleware/validate.js";
import { listFiles, renameFile } from "../files/files.js";
import {
  createFolder,
  getFolder,
  listFolders,
  renameFolder,
} from "../folders/folders.js";
import { moveItems } from "../items/items.js";

// Small pages, because the model reads every item and has a limit per minute
const PAGE_SIZE = 40;
const MY_DRIVE = "my-drive";

const FILE_TYPES = {
  image: ["image/%"],
  video: ["video/%"],
  audio: ["audio/%"],
  pdf: ["application/pdf"],
  document: [
    "application/msword",
    "%wordprocessingml%",
    "%opendocument.text%",
    "text/%",
  ],
  spreadsheet: ["%ms-excel%", "%spreadsheet%", "text/csv"],
  presentation: ["%ms-powerpoint%", "%presentation%"],
  archive: ["%zip%", "%x-tar%", "%rar%", "%7z%"],
};

const SORTS = {
  name: ORDER_BY.name_asc,
  newest: ORDER_BY.date_desc,
  oldest: ORDER_BY.date_asc,
  largest: ORDER_BY.size_desc,
  smallest: ORDER_BY.size_asc,
};

// Short ids instead of the real ones: the model can't invent a working one
const createIds = () => {
  const items = new Map();
  const shortIds = new Map();
  return {
    add: (kind, id) => {
      if (!shortIds.has(id)) {
        const shortId = `${kind}-${items.size + 1}`;
        items.set(shortId, { kind, id });
        shortIds.set(id, shortId);
      }
      return shortIds.get(id);
    },
    find: (shortId, kind) => {
      const item = items.get(shortId);
      if (!item || (kind && item.kind !== kind)) {
        throw new HttpError(
          400,
          `There is no ${kind ?? "item"} with the id "${shortId}". Search for it first.`,
        );
      }
      return item;
    },
  };
};

const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const keepEnding = (oldName, newName) => {
  const ending = path.extname(oldName);
  return newName.toLowerCase().endsWith(ending.toLowerCase())
    ? newName
    : newName + ending;
};

// The model gets a readable reason instead of an exception
const describeFailure = (error) => {
  if (error instanceof ZodError) return error.issues[0].message;
  if (error instanceof HttpError) return error.message;
  console.error("An assistant tool failed:", error);
  return "Something went wrong";
};

const folderId = z
  .string()
  .nullish()
  .describe(`Id of the folder. Leave out or use "${MY_DRIVE}" for My Drive`);
const page = z.number().int().min(1).max(100).nullish();

// Every tool only reaches the items of this user, whatever the model asks for
export const buildTools = (userId) => {
  const ids = createIds();

  // The model can call several tools at once, but changes must keep their order
  let lastChange = Promise.resolve();
  const inOrder = (change) => {
    const result = lastChange.then(change);
    lastChange = result.catch(() => {});
    return result;
  };

  const findFolder = async (shortId) => {
    if (!shortId || shortId === MY_DRIVE) return { id: null, name: "My Drive" };
    return getFolder(userId, ids.find(shortId, "folder").id);
  };

  const describeFolder = (folder) => ({
    id: ids.add("folder", folder.id),
    name: folder.name,
  });
  const describeFile = (file) => ({
    id: ids.add("file", file.id),
    name: file.name,
    size: formatSize(file.size),
    added: file.created_at.toISOString().slice(0, 10),
  });

  const getFolderNames = async (folderIds) => {
    const { rows } = await query(
      "SELECT id, name FROM folders WHERE id = ANY($1) AND owner_id = $2",
      [folderIds.filter(Boolean), userId],
    );
    return new Map(rows.map((row) => [row.id, row.name]));
  };

  // folder: the one that "Open folder" leads to. changed: My Drive must reload.
  const define = (
    description,
    inputSchema,
    execute,
    { changed = false } = {},
  ) =>
    tool({
      description,
      inputSchema: z.object(inputSchema),
      execute: async (input) => {
        try {
          const run = () => execute(input);
          const result = await (changed ? inOrder(run) : run());
          return { ok: true, changed, ...result };
        } catch (error) {
          return { ok: false, error: describeFailure(error) };
        }
      },
      // What only the app needs is not sent to the model
      toModelOutput: ({ output }) => {
        const { folder: _folder, changed: _changed, ...value } = output;
        return { type: "json", value };
      },
    });
  const changes = { changed: true };

  const takePage = (rows) => ({
    rows: rows.slice(0, PAGE_SIZE),
    hasMore: rows.length > PAGE_SIZE,
  });
  const pageOptions = (number) => ({
    limit: PAGE_SIZE + 1,
    offset: ((number ?? 1) - 1) * PAGE_SIZE,
  });

  const tools = {
    listFolder: define(
      "List the folders and files directly inside a folder.",
      { folderId, page },
      async (input) => {
        const folder = await findFolder(input.folderId);
        const [folders, files] = await Promise.all([
          listFolders(userId, {
            parentId: folder.id,
            orderBy: SORTS.name,
            ...pageOptions(input.page),
          }),
          listFiles(userId, {
            folderId: folder.id,
            orderBy: SORTS.name,
            ...pageOptions(input.page),
          }),
        ]);
        const folderPage = takePage(folders);
        const filePage = takePage(files);
        return {
          folder,
          name: folder.name,
          folders: folderPage.rows.map(describeFolder),
          files: filePage.rows.map(describeFile),
          has_more: folderPage.hasMore || filePage.hasMore,
        };
      },
    ),

    searchItems: define(
      "Search files and folders by a part of the name, by type, or both. Searches the whole drive unless a folder is given. Upper and lower case do not matter.",
      {
        query: z.string().max(255).nullish().describe("Part of the name"),
        type: z
          .enum(["folder", "file", ...Object.keys(FILE_TYPES)])
          .nullish()
          .describe("Leave out to find folders and files of every type"),
        folderId: z
          .string()
          .nullish()
          .describe(
            `Only look directly inside this folder. "${MY_DRIVE}" means items that are in no folder`,
          ),
        sort: z.enum(Object.keys(SORTS)).nullish(),
        page,
      },
      async (input) => {
        const orderBy = SORTS[input.sort ?? "name"];
        const parent = input.folderId ? await findFolder(input.folderId) : null;
        const options = {
          search: input.query?.trim() ?? "",
          ...pageOptions(input.page),
        };
        const wantsFolders = !input.type || input.type === "folder";
        const wantsFiles = input.type !== "folder";
        const [folders, files] = await Promise.all([
          wantsFolders
            ? listFolders(userId, {
                ...options,
                parentId: parent?.id,
                // Folders have no size
                orderBy: orderBy.startsWith("size") ? SORTS.name : orderBy,
              })
            : [],
          wantsFiles
            ? listFiles(userId, {
                ...options,
                folderId: parent?.id,
                mimeTypes: FILE_TYPES[input.type],
                orderBy,
              })
            : [],
        ]);
        const folderPage = takePage(folders);
        const filePage = takePage(files);
        const names = await getFolderNames([
          ...folderPage.rows.map((row) => row.parent_id),
          ...filePage.rows.map((row) => row.folder_id),
        ]);
        const locate = (id) => names.get(id) ?? "My Drive";
        return {
          folders: folderPage.rows.map((row) => ({
            ...describeFolder(row),
            in: locate(row.parent_id),
          })),
          files: filePage.rows.map((row) => ({
            ...describeFile(row),
            in: locate(row.folder_id),
          })),
          has_more: folderPage.hasMore || filePage.hasMore,
        };
      },
    ),

    createFolder: define(
      "Create a folder inside another folder or in My Drive.",
      { name: z.string(), parentId: folderId },
      async (input) => {
        const name = itemName.parse(input.name);
        const parent = await findFolder(input.parentId);
        const siblings = await listFolders(userId, {
          parentId: parent.id,
          search: name,
          orderBy: SORTS.name,
        });
        const existing = siblings.find(
          (item) => item.name.toLowerCase() === name.toLowerCase(),
        );
        if (existing) {
          const id = ids.add("folder", existing.id);
          throw new HttpError(
            409,
            `"${existing.name}" already exists in "${parent.name}". Its id is "${id}".`,
          );
        }
        const folder = await createFolder(userId, name, parent.id);
        return {
          folder: { id: folder.id, name: folder.name },
          created: describeFolder(folder),
          in: parent.name,
        };
      },
      changes,
    ),

    renameFolder: define(
      "Rename a folder.",
      { folderId: z.string(), name: z.string() },
      async (input) => {
        const old = await getFolder(
          userId,
          ids.find(input.folderId, "folder").id,
        );
        const folder = await renameFolder(
          userId,
          old.id,
          itemName.parse(input.name),
        );
        return {
          folder: { id: folder.id, name: folder.name },
          old_name: old.name,
          new_name: folder.name,
        };
      },
      changes,
    ),

    renameFile: define(
      "Rename a file. Its ending, such as .pdf, stays the same.",
      { fileId: z.string(), name: z.string() },
      async (input) => {
        const { id } = ids.find(input.fileId, "file");
        const { rows } = await query(
          `SELECT name FROM files
           WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL`,
          [id, userId],
        );
        if (rows.length === 0) throw new HttpError(404, "File not found");
        const name = keepEnding(rows[0].name, itemName.parse(input.name));
        const file = await renameFile(userId, id, itemName.parse(name));
        return { old_name: rows[0].name, new_name: file.name };
      },
      changes,
    ),

    moveItems: define(
      "Move one or more files and folders into a folder. Either all of them move or none.",
      {
        itemIds: z.array(z.string()).min(1).max(200),
        targetFolderId: z
          .string()
          .describe(`Id of the folder to move into, or "${MY_DRIVE}"`),
      },
      async (input) => {
        const items = [...new Set(input.itemIds)].map((id) => ids.find(id));
        const target = await findFolder(input.targetFolderId);
        const idsOf = (kind) =>
          items.filter((item) => item.kind === kind).map((item) => item.id);
        await withUserLock(userId, async (db) => {
          const count = await moveItems(
            db,
            userId,
            { folder_ids: idsOf("folder"), file_ids: idsOf("file") },
            target.id,
          );
          // Undoes the whole move
          if (count !== items.length) {
            throw new HttpError(409, "Some items no longer exist");
          }
        });
        return { folder: target, moved: items.length, to: target.name };
      },
      changes,
    ),
  };

  return {
    tools,
    getFolderId: (id) => (id ? ids.add("folder", id) : MY_DRIVE),
  };
};
