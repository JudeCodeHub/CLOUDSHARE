import bcrypt from "bcrypt";
import { z } from "zod";

const COST = 12;

export const passwordSchema = (minLength) =>
  z
    .string("Password is required")
    .min(minLength, `Password must be at least ${minLength} characters`)
    // bcrypt ignores everything after 72 bytes
    .refine((p) => Buffer.byteLength(p) <= 72, "Password is too long");

export const emailSchema = z
  .string("Email is required")
  .trim()
  .pipe(z.email("Enter a valid email address").max(254, "Email is too long"));

export const hashPassword = (password) => bcrypt.hash(password, COST);

// Makes login take equally long for unknown emails, to not reveal them
const unknownUserHash = hashPassword("no user has this password");

export const verifyPassword = async (password, hash) => {
  const matches = await bcrypt.compare(
    password,
    hash ?? (await unknownUserHash),
  );
  // People who only use Google have no hash
  return matches && !!hash;
};
