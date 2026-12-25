import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { query } from "../db/pool.js";
import { getObject, uploadObject } from "../storage/s3.js";
import { queueObjectDeletion } from "./cleanup.js";

const MAX_SIDE = 480;
const MAX_PIXELS = 50_000_000;

// Uploads can lie about their type, so allow only formats that are safe to open
sharp.block({ operation: ["VipsForeignLoad"] });
sharp.unblock({
  operation: [
    "VipsForeignLoadJpeg",
    "VipsForeignLoadPng",
    "VipsForeignLoadWebp",
    "VipsForeignLoadNsgif",
    "VipsForeignLoadHeif",
  ],
});
sharp.concurrency(1);

const shrink = (image) =>
  sharp(image, { limitInputPixels: MAX_PIXELS })
    .autoOrient()
    .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 75 })
    .timeout({ seconds: 20 })
    .toBuffer();

export const makeThumbnail = async (file) => {
  const image = await getObject(file.s3_key);
  let thumbnail;
  try {
    thumbnail = await shrink(image);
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
