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

const URL_LIFETIME_SECONDS = 60 * 60;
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

export const ensureBucket = async () => {
  try {
    await s3.send(new HeadBucketCommand({ Bucket }));
  } catch (error) {
    if (error.$metadata?.httpStatusCode !== 404) throw error;
    await s3.send(new CreateBucketCommand({ Bucket }));
  }
};

// Sends a stream of unknown length in parts, without holding the file in memory
export const uploadObject = (key, body, contentType) =>
  new Upload({
    client: s3,
    params: { Bucket, Key: key, Body: body, ContentType: contentType },
  }).done();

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

const signUrl = (file, disposition) => {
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
    { expiresIn: URL_LIFETIME_SECONDS },
  );
};

// Temporary links to a file. Types a browser can't display safely, such as HTML,
// have no preview link.
export const getFileUrls = async (file, { canDownload = true } = {}) => {
  const [preview_url, download_url] = await Promise.all([
    canShowInline(file.mime_type) ? signUrl(file, "inline") : null,
    canDownload ? signUrl(file, "attachment") : null,
  ]);
  return { preview_url, download_url };
};
