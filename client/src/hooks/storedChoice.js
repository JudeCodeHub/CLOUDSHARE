// Storage can be blocked, then a choice lasts until the next reload
export const readChoice = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const saveChoice = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do, see above
  }
};

export const clearChoice = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to do, see above
  }
};
