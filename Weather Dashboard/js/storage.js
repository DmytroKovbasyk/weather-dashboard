/**
 * storage.js — Local Storage management module
 * Handles: favorites, search history, user preferences
 */

const Storage = (() => {
  const KEYS = {
    FAVORITES: 'wd_favorites',
    HISTORY: 'wd_history',
    UNITS: 'wd_units',
    THEME: 'wd_theme',
    LAST_CITY: 'wd_last_city',
  };

  const MAX_HISTORY = 10;

  // ── Generic helpers ──────────────────────────────────────────────────────────

  const get = (key, fallback = null) => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const set = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      console.warn('Storage write failed for key:', key);
      return false;
    }
  };

  // ── Favorites ────────────────────────────────────────────────────────────────

  const getFavorites = () => get(KEYS.FAVORITES, []);

  const addFavorite = (city) => {
    const favs = getFavorites();
    // Prevent duplicates (case-insensitive)
    const exists = favs.some(
      (f) => f.name.toLowerCase() === city.name.toLowerCase() && f.country === city.country
    );
    if (!exists) {
      favs.unshift({ name: city.name, country: city.country, id: city.id });
      set(KEYS.FAVORITES, favs);
    }
    return favs;
  };

  const removeFavorite = (cityId) => {
    const favs = getFavorites().filter((f) => f.id !== cityId);
    set(KEYS.FAVORITES, favs);
    return favs;
  };

  const isFavorite = (cityId) => getFavorites().some((f) => f.id === cityId);

  // ── Search History ───────────────────────────────────────────────────────────

  const getHistory = () => get(KEYS.HISTORY, []);

  const addToHistory = (cityName) => {
    if (!cityName || !cityName.trim()) return;
    let history = getHistory();
    // Remove duplicate if exists, then prepend
    history = history.filter((h) => h.toLowerCase() !== cityName.toLowerCase());
    history.unshift(cityName);
    // Keep only last MAX_HISTORY entries
    history = history.slice(0, MAX_HISTORY);
    set(KEYS.HISTORY, history);
    return history;
  };

  const clearHistory = () => {
    set(KEYS.HISTORY, []);
    return [];
  };

  // ── Preferences ──────────────────────────────────────────────────────────────

  const getUnits = () => get(KEYS.UNITS, 'metric'); // 'metric' | 'imperial'

  const setUnits = (units) => set(KEYS.UNITS, units);

  const getTheme = () => get(KEYS.THEME, 'dark'); // 'dark' | 'light'

  const setTheme = (theme) => set(KEYS.THEME, theme);

  const getLastCity = () => get(KEYS.LAST_CITY, null);

  const setLastCity = (cityName) => set(KEYS.LAST_CITY, cityName);

  // ── Public API ───────────────────────────────────────────────────────────────
  return {
    getFavorites,
    addFavorite,
    removeFavorite,
    isFavorite,
    getHistory,
    addToHistory,
    clearHistory,
    getUnits,
    setUnits,
    getTheme,
    setTheme,
    getLastCity,
    setLastCity,
  };
})();
