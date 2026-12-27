const MB = 1024 ** 2;
const GB = 1024 ** 3;

// The same limits are shown in client/src/assets/plans.js
export const PLANS = {
  free: {
    storage: GB,
    fileSizeMb: 100,
    aiRequests: 10,
    requests: 2,
  },
  standard: {
    storage: 50 * GB,
    fileSizeMb: 500,
    aiRequests: 50,
    requests: 20,
  },
  pro: {
    storage: 200 * GB,
    fileSizeMb: (2 * GB) / MB,
    aiRequests: 200,
    requests: Infinity,
  },
};

export const getLimits = async (db, userId) => {
  const { rows } = await db.query("SELECT plan FROM users WHERE id = $1", [
    userId,
  ]);
  return PLANS[rows[0].plan];
};
