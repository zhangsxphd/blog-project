const STORAGE_KEY = 'blog-session';

export const authStorage = {
  get() {
    if (typeof window === 'undefined') {
      return null;
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  },

  set(value) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  },

  clear() {
    window.localStorage.removeItem(STORAGE_KEY);
  },
};
