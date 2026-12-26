import { randomUUID } from "node:crypto";
import { query } from "../../db/pool.js";
import { queueObjectDeletion } from "../../jobs/cleanup.js";
import { HttpError } from "../../lib/errors.js";
import { resizeImage } from "../../lib/images.js";
import { uploadObject } from "../../storage/s3.js";

const SIDE = 256;
const MAX_GOOGLE_BYTES = 5 * 1024 * 1024;

const storeSquare = async (userId, image) => {
  const square = await resizeImage(image, SIDE, { fit: "cover" });
  const key = `users/${userId}/avatars/${randomUUID()}`;
  await uploadObject(key, square, "image/webp");
  return key;
};

// Saves the user's own choice, where null means no picture
const chooseAvatar = async (userId, key) => {
  const { rows } = await query(
    `WITH old AS (SELECT id, avatar_key FROM users WHERE id = $1 FOR UPDATE)
     UPDATE users SET avatar_key = $2, has_chosen_avatar = true,
       updated_at = now()
     FROM old WHERE users.id = old.id
     RETURNING old.avatar_key AS old_key`,
    [userId, key],
  );
  // Without a row the account was just deleted, so the new picture goes too
  const unused = rows.length > 0 ? rows[0].old_key : key;
  await queueObjectDeletion(unused ? [unused] : []);
};

export const uploadAvatar = async (userId, image) => {
  let key;
  try {
    key = await storeSquare(userId, image);
  } catch (error) {
    // Storage errors have this field, and are not the fault of the picture
    if (error.$metadata || error.code) throw error;
    throw new HttpError(400, "This picture can't be used. Try a JPG or PNG.");
  }
  await chooseAvatar(userId, key);
};

export const removeAvatar = (userId) => chooseAvatar(userId, null);

const downloadGooglePicture = async (picture) => {
  const url = new URL(picture);
  const isGoogle =
    url.protocol === "https:" &&
    url.hostname.endsWith(".googleusercontent.com");
  if (!isGoogle) throw new Error("Unexpected address of a Google picture");
  // Google adds the size to the address, and the usual one is too small
  const res = await fetch(url.href.replace(/=s\d+-c$/, `=s${SIDE}-c`), {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Google answered with ${res.status}`);
  if (Number(res.headers.get("content-length")) > MAX_GOOGLE_BYTES) {
    throw new Error("The Google picture is too big");
  }
  return Buffer.from(await res.arrayBuffer());
};

// Copies the Google picture, unless there is one or the user removed it
export const addGoogleAvatar = async (userId, picture) => {
  if (!picture) return;
  try {
    const { rowCount } = await query(
      `SELECT 1 FROM users
       WHERE id = $1 AND avatar_key IS NULL AND NOT has_chosen_avatar`,
      [userId],
    );
    if (rowCount === 0) return;
    const key = await storeSquare(userId, await downloadGooglePicture(picture));
    const saved = await query(
      `UPDATE users SET avatar_key = $2
       WHERE id = $1 AND avatar_key IS NULL AND NOT has_chosen_avatar`,
      [userId, key],
    );
    if (saved.rowCount === 0) await queueObjectDeletion([key]);
  } catch (error) {
    // The login works without a picture, and the next one tries again
    console.warn("Could not copy a Google picture:", error.message);
  }
};
