import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.js";

const PREVIEW_SECONDS = 60 * 60;
const DOWNLOAD_SECONDS = 60;
const HOUR_MS = 60 * 60 * 1000;
const Bucket = env.S3_BUCKET;

const s3 = new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT,
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials: env.S3_ACCESS_KEY_ID && {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  },
});

// Where the browser loads files from, for the Content-Security-Policy header
const getStorageOrigin = () => {
  const url = new URL(
    env.S3_ENDPOINT ?? `https://s3.${env.S3_REGION}.amazonaws.com`,
  );
  if (!env.S3_FORCE_PATH_STYLE) url.hostname = `${Bucket}.${url.hostname}`;
  return url.origin;
};
export const storageOrigin = getStorageOrigin();

export const ensureBucket = async () => {
  try {
    await s3.send(new HeadBucketCommand({ Bucket }));
  } catch (error) {
    if (error.$metadata?.httpStatusCode !== 404) throw error;
    try {
      await s3.send(new CreateBucketCommand({ Bucket }));
    } catch (createError) {
      // Another server that started at the same moment was faster
      if (createError.name !== "BucketAlreadyOwnedByYou") throw createError;
    }
  }
};

// Sends a stream of unknown length in parts, without holding the file in memory
export const uploadObject = (key, body, contentType) =>
  new Upload({
    client: s3,
    params: { Bucket, Key: key, Body: body, ContentType: contentType },
  }).done();

// Loads a whole object into memory, so only use it for files with a size limit
export const getObject = async (key) => {
  const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key: key }));
  return Buffer.from(await Body.transformToByteArray());
};

// signal stops the transfer
export const getObjectStream = async (key, signal) => {
  const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key: key }), {
    abortSignal: signal,
  });
  return Body;
};

// Deletes up to 1000 objects and returns the keys that are gone
export const deleteObjects = async (keys) => {
  const { Errors = [] } = await s3.send(
    new DeleteObjectsCommand({
      Bucket,
      Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
    }),
  );
  if (Errors.length > 0) console.error("Could not delete objects:", Errors);
  const failed = new Set(Errors.map((e) => e.Key));
  return keys.filter((key) => !failed.has(key));
};

const canShowInline = (mimeType) =>
  /^(image|video|audio)\//.test(mimeType) || mimeType === "application/pdf";

const signUrl = (file, disposition, expiresIn) => {
  // RFC 5987 encoding, so names in any language survive
  const name = encodeURIComponent(file.name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket,
      Key: file.s3_key,
      ResponseContentType: file.mime_type,
      ResponseContentDisposition: `${disposition}; filename*=UTF-8''${name}`,
    }),
    { expiresIn },
  );
};

// Types a browser can't display safely, such as HTML, have no preview link
export const getPreviewUrl = async (file) =>
  canShowInline(file.mime_type)
    ? signUrl(file, "inline", PREVIEW_SECONDS)
    : null;

// Only has to last until the download starts
export const getDownloadUrl = (file, expiresIn = DOWNLOAD_SECONDS) =>
  signUrl(file, "attachment", expiresIn);

// The address stays the same for an hour, so the browser can cache the image
export const getThumbnailUrl = (key) =>
  getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket,
      Key: key,
      ResponseCacheControl: "private, max-age=3600",
    }),
    {
      signingDate: new Date(Math.floor(Date.now() / HOUR_MS) * HOUR_MS),
      expiresIn: 2 * 60 * 60,
    },
  );
