import { z } from "zod";

export const idParams = z.object({ id: z.uuid("Invalid id") });

export const itemName = z
  .string("Name is required")
  .trim()
  .min(1, "Name is required")
  .max(255, "Name is too long");

// Checks parts of the request and puts the parsed values in req.valid, e.g.
// validate({ params: idParams, body: z.object({ name: itemName }) })
export const validate = (schemas) => (req, _res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    // A missing body is undefined in Express 5
    req.valid[part] = schema.parse(req[part] ?? {});
  }
  next();
};
