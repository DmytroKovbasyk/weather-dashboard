/**
 * app.js — Main application controller
 * Wires together Storage, WeatherAPI, and UI modules.
 * Entry point: called after DOMContentLoaded.
 */

const App = (() => {
  // ── State ─────────────────────────────────────────────────────────────────────
  let state = {
    currentCity:   null,   // OWM weather response object
    units:         'metric',
    theme:         'dark',
    autocompleteTimer: null,
  };

  // ── Init ──────────────────────────────────────────────────────────────────────

  const init = () => {
    // Load persisted preferences
    state.units = Storage.getUnits();
    state.theme = Storage.getTheme();

    UI.applyTheme(state.theme);
    UI.setActiveUnit(state.units);
    UI.showMain(false);
    UI.showWelcome(true);

    bindEvents();
    renderSidePanels();

    // Auto-load last searched city
    const lastCity = Storage.getLastCity();
    if (lastCity) {
      fetchWeather(lastCity);
    }
  };

  // ── Event Binding ─────────────────────────────────────────────────────────────

  const bindEvents = () => {
    // Search
    const searchInput = document.getElementById('search-input');
    const searchBtn   = document.getElementById('search-btn');

    searchBtn?.addEventListener('click', () => handleSearch());

    searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSearch();
    });

    // Autocomplete — debounced
    searchInput?.addEventListener('input', () => {
      clearTimeout(state.autocompleteTimer);
      const q = searchInput.value.trim();
      if (q.length < 2) { UI.hideAutocomplete(); return; }

      state.autocompleteTimer = setTimeout(async () => {
        try {
          const cities = await WeatherAPI.searchCities(q);
          UI.renderAutocomplete(cities, (name) => {
            searchInput.value = name;
            handleSearch();
          });
        } catch { /* silently skip autocomplete errors */ }
      }, 350);
    });

    // Hide autocomplete on blur
    searchInput?.addEventListener('blur', () => {
      setTimeout(UI.hideAutocomplete, 200);
    });

    // Geolocation
    document.getElementById('geo-btn')?.addEventListener('click', handleGeolocate);

    // Theme toggle
    document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);

    // Units toggle
    document.querySelectorAll('.unit-btn').forEach((btn) => {
      btn.addEventListener('click', () => changeUnits(btn.dataset.unit));
    });

    // Sidebar panel buttons
    document.getElementById('show-favorites')?.addEventListener('click', () => {
      UI.togglePanel('favorites-panel');
    });
    document.getElementById('show-history')?.addEventListener('click', () => {
      UI.togglePanel('history-panel');
    });

    // Close panels when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.side-panel') && !e.target.closest('#show-favorites') && !e.target.closest('#show-history')) {
        document.querySelectorAll('.side-panel').forEach((p) => p.classList.remove('panel-open'));
      }
    });

    // Favorite button (delegated — rendered dynamically)
    document.getElementById('current-weather')?.addEventListener('click', (e) => {
      if (e.target.closest('#fav-btn') && state.currentCity) {
        toggleFavorite(state.currentCity);
      }
    });
  };

  // ── Search ────────────────────────────────────────────────────────────────────

  const handleSearch = () => {
    const input = document.getElementById('search-input');
    const query = input?.value?.trim();
    UI.hideAutocomplete();

    if (!query) {
      UI.showError('EMPTY_QUERY');
      return;
    }
    fetchWeather(query);
  };

  // ── Core weather fetch ────────────────────────────────────────────────────────

  const fetchWeather = async (cityName) => {
    UI.showLoader(true);

    try {
      // 1. Fetch current weather + forecast in parallel
      const [weather, forecast] = await Promise.all([
        WeatherAPI.getCurrentWeather(cityName, state.units),
        WeatherAPI.getForecast(cityName, state.units),
      ]);

      const { lat, lon } = weather.coord;

      // 2. Fetch AQI (non-blocking — don't fail page on AQI error)
      let aqiRaw = null;
      try { aqiRaw = await WeatherAPI.getAirQuality(lat, lon); } catch { /* ok */ }

      // 3. Update state
      state.currentCity = weather;
      Storage.addToHistory(weather.name);
      Storage.setLastCity(weather.name);

      // 4. Render
      const isFav = Storage.isFavorite(weather.id);
      UI.showWelcome(false);
      UI.showMain(true);

      UI.renderCurrentWeather(weather, state.units, isFav);
      UI.renderHourlyForecast(WeatherAPI.parseHourlyForecast(forecast), state.units);
      UI.renderDailyForecast(WeatherAPI.parseDailyForecast(forecast), state.units);
      UI.renderMap(lat, lon, weather.name);

      const aqi  = WeatherAPI.parseAQI(aqiRaw);
      const moon = WeatherAPI.getMoonPhase();
      UI.renderExtras(aqi, moon);

      // 5. Re-bind fav button after re-render
      bindFavBtn(weather);

      // 6. Refresh panels
      renderSidePanels();

      // 7. Smooth scroll to results on mobile
      document.getElementById('main-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (err) {
      console.error('fetchWeather error:', err.message);
      UI.showError(err.message);
    } finally {
      UI.showLoader(false);
    }
  };

  // ── Geolocation ───────────────────────────────────────────────────────────────

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      UI.showError('GEO_UNAVAILABLE');
      return;
    }

    UI.showLoader(true);

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const [weather, forecast] = await Promise.all([
            WeatherAPI.getCurrentWeatherByCoords(coords.latitude, coords.longitude, state.units),
            WeatherAPI.getForecastByCoords(coords.latitude, coords.longitude, state.units),
          ]);

          let aqiRaw = null;
          try { aqiRaw = await WeatherAPI.getAirQuality(coords.latitude, coords.longitude); } catch { /* ok */ }

          state.currentCity = weather;
          Storage.addToHistory(weather.name);
          Storage.setLastCity(weather.name);

          const isFav = Storage.isFavorite(weather.id);
          UI.showWelcome(false);
          UI.showMain(true);

          UI.renderCurrentWeather(weather, state.units, isFav);
          UI.renderHourlyForecast(WeatherAPI.parseHourlyForecast(forecast), state.units);
          UI.renderDailyForecast(WeatherAPI.parseDailyForecast(forecast), state.units);
          UI.renderMap(coords.latitude, coords.longitude, weather.name);

          const aqi  = WeatherAPI.parseAQI(aqiRaw);
          const moon = WeatherAPI.getMoonPhase();
          UI.renderExtras(aqi, moon);

          bindFavBtn(weather);
          renderSidePanels();

          document.getElementById('search-input').value = weather.name;
          UI.showToast(`📍 Определено: ${weather.name}`, 'success');
        } catch (err) {
          UI.showError(err.message);
        } finally {
          UI.showLoader(false);
        }
      },
      (err) => {
        UI.showLoader(false);
        UI.showError(err.code === 1 ? 'GEO_DENIED' : 'GEO_UNAVAILABLE');
      },
      { timeout: 10000 }
    );
  };

  // ── Favorites ─────────────────────────────────────────────────────────────────

  const toggleFavorite = (weather) => {
    const isFav = Storage.isFavorite(weather.id);
    if (isFav) {
      Storage.removeFavorite(weather.id);
      UI.showToast(`☆ ${weather.name} убран из избранного`, 'info');
    } else {
      Storage.addFavorite({ name: weather.name, country: weather.sys.country, id: weather.id });
      UI.showToast(`⭐ ${weather.name} добавлен в избранное`, 'success');
    }
    // Re-render current card fav button
    const btn = document.getElementById('fav-btn');
    if (btn) {
      const nowFav = !isFav;
      btn.classList.toggle('fav-active', nowFav);
      btn.innerHTML = nowFav ? '⭐' : '☆';
      btn.title     = nowFav ? 'Убрать из избранного' : 'Добавить в избранное';
    }
    renderSidePanels();
  };

  const bindFavBtn = (weather) => {
    const btn = document.getElementById('fav-btn');
    if (btn) {
      btn.onclick = () => toggleFavorite(weather);
    }
  };

  // ── History & Favorites sidebar ────────────────────────────────────────────────

  const renderSidePanels = () => {
    UI.renderFavorites(
      Storage.getFavorites(),
      (name) => { fetchWeather(name); document.querySelectorAll('.side-panel').forEach((p) => p.classList.remove('panel-open')); },
      (id)   => { Storage.removeFavorite(id); renderSidePanels(); }
    );

    UI.renderHistory(
      Storage.getHistory(),
      (city) => { fetchWeather(city); document.querySelectorAll('.side-panel').forEach((p) => p.classList.remove('panel-open')); },
      () => { Storage.clearHistory(); renderSidePanels(); }
    );
  };

  // ── Theme ─────────────────────────────────────────────────────────────────────

  const toggleTheme = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    Storage.setTheme(state.theme);
    UI.applyTheme(state.theme);
  };

  // ── Units ─────────────────────────────────────────────────────────────────────

  const changeUnits = (units) => {
    if (state.units === units) return;
    state.units = units;
    Storage.setUnits(units);
    UI.setActiveUnit(units);

    // Re-fetch to get correct numbers from API (not just convert locally)
    if (state.currentCity) {
      fetchWeather(state.currentCity.name);
    }
  };

  // ── Public ────────────────────────────────────────────────────────────────────
  return { init };
})();

// ── Bootstrap ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', App.init);
