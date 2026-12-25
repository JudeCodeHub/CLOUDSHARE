import { z } from "zod";

const ORDER_BY = {
  name_asc: "lower(name), id",
  name_desc: "lower(name) DESC, id",
  date_asc: "created_at, id",
  date_desc: "created_at DESC, id",
  size_asc: "size, lower(name), id",
  size_desc: "size DESC, lower(name), id",
};

// Turns a sort option into SQL. Only the fixed strings above can come out of it,
// so the result is safe to put in a query.
export const fileSort = z
  .enum(Object.keys(ORDER_BY), "Invalid sort option")
  .default("name_asc")
  .transform((sort) => ORDER_BY[sort]);

// Folders have no size, so those options sort them by name
export const folderSort = z
  .enum(Object.keys(ORDER_BY), "Invalid sort option")
  .default("name_asc")
  .transform((sort) => ORDER_BY[sort.startsWith("size") ? "name_asc" : sort]);

export const searchText = z.string().trim().max(255).default("");
