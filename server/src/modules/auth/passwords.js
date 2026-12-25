import bcrypt from "bcryptjs";

const COST = 12;

export const hashPassword = (password) => bcrypt.hash(password, COST);

// Compared against when the email is unknown, so that login takes the same time
// and does not reveal which emails have an account
const unknownUserHash = hashPassword("no user has this password");

export const verifyPassword = async (password, hash) => {
  const matches = await bcrypt.compare(password, hash ?? (await unknownUserHash));
  return matches && hash !== undefined;
};
