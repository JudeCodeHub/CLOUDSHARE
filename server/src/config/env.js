import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(0).default(4000),
  CLIENT_URL: z.url().default("http://localhost:5173"),
  DATABASE_URL: z.url(),
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string(),
  // Optional: without them the AWS SDK looks for credentials itself (IAM role)
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z.stringbool().default(false),
  SESSION_DAYS: z.coerce.number().positive().default(7),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(500),
  AUTH_RATE_LIMIT: z.coerce.number().int().positive().default(20),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

// Treat "KEY=" in the .env file as not set
const values = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== ""),
);

const result = schema.safeParse(values);
if (!result.success) {
  console.error(
    `Invalid environment variables:\n${z.prettifyError(result.error)}\n` +
      "Copy .env.example to .env and check the values.",
  );
  process.exit(1);
}

export const env = result.data;
export const isProduction = env.NODE_ENV === "production";
