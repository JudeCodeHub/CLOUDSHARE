import { randomUUID } from "node:crypto";
import { query } from "../db/pool.js";
import { resizeImage } from "../lib/images.js";
import { getObject, uploadObject } from "../storage/s3.js";
import { queueObjectDeletion } from "./cleanup.js";

const MAX_SIDE = 480;

export const makeThumbnail = async (file) => {
  const image = await getObject(file.s3_key);
  let thumbnail;
  try {
    thumbnail = await resizeImage(image, MAX_SIDE, {
      fit: "inside",
      withoutEnlargement: true,
    });
  } catch (error) {
    // Trying again won't repair a broken image, so the card keeps its icon
    console.warn(`No thumbnail for file ${file.id}: ${error.message}`);
    return;
  }

  const key = `users/${file.owner_id}/thumbnails/${randomUUID()}`;
  await uploadObject(key, thumbnail, "image/webp");
  const { rowCount } = await query(
    `UPDATE files SET thumbnail_key = $2
     WHERE id = $1 AND thumbnail_key IS NULL`,
    [file.id, key],
  );
  // The file was deleted in the meantime
  if (rowCount === 0) await queueObjectDeletion([key]);
};
