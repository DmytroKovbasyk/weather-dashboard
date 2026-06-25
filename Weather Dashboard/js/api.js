/**
 * api.js — Weather API module
 * Uses OpenWeatherMap free tier (api.openweathermap.org)
 *
 * Endpoints used:
 *   /weather        — current weather by city name or coords
 *   /forecast       — 5-day / 3-hour forecast
 *   /air_pollution  — Air Quality Index
 *   /geo/1.0/direct — Geocoding (city autocomplete)
 *
 * Sign up free at https://openweathermap.org/api to get an API key.
 */

const WeatherAPI = (() => {
  // Replace with your own key from https://home.openweathermap.org/api_keys
  const API_KEY = 'YOUR_API_KEY';
  const BASE    = 'https://api.openweathermap.org';

  /**
   * Core fetch wrapper — handles HTTP & network errors uniformly
   */
  const request = async (url) => {
    let response;
    try {
      response = await fetch(url);
    } catch {
      throw new Error('NETWORK_ERROR');
    }

    if (response.status === 404) throw new Error('CITY_NOT_FOUND');
    if (response.status === 401) throw new Error('INVALID_API_KEY');
    if (response.status === 429) throw new Error('RATE_LIMIT');
    if (!response.ok) throw new Error('API_ERROR');

    return response.json();
  };

  // ── Current Weather ──────────────────────────────────────────────────────────

  const getCurrentWeather = (cityName, units = 'metric') =>
    request(`${BASE}/data/2.5/weather?q=${encodeURIComponent(cityName)}&units=${units}&appid=${API_KEY}&lang=ru`);

  const getCurrentWeatherByCoords = (lat, lon, units = 'metric') =>
    request(`${BASE}/data/2.5/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${API_KEY}&lang=ru`);

  // ── 5-Day Forecast (3h intervals) ────────────────────────────────────────────

  const getForecast = (cityName, units = 'metric') =>
    request(`${BASE}/data/2.5/forecast?q=${encodeURIComponent(cityName)}&units=${units}&appid=${API_KEY}&lang=ru`);

  const getForecastByCoords = (lat, lon, units = 'metric') =>
    request(`${BASE}/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${API_KEY}&lang=ru`);

  // ── Air Quality Index ────────────────────────────────────────────────────────

  const getAirQuality = (lat, lon) =>
    request(`${BASE}/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`);

  // ── Geocoding / Autocomplete ─────────────────────────────────────────────────

  const searchCities = (query, limit = 5) =>
    request(`${BASE}/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=${limit}&appid=${API_KEY}`);

  // ── Data transformers ────────────────────────────────────────────────────────

  /**
   * Collapses 3h forecast list into daily min/max summaries (next 5 days)
   */
  const parseDailyForecast = (forecastData) => {
    const days = {};

    forecastData.list.forEach((item) => {
      const date = new Date(item.dt * 1000);
      const key  = date.toLocaleDateString('en-CA'); // YYYY-MM-DD

      if (!days[key]) {
        days[key] = {
          date,
          temps: [],
          icons: [],
          descriptions: [],
          pop: [],         // probability of precipitation
        };
      }

      days[key].temps.push(item.main.temp);
      days[key].icons.push(item.weather[0].icon);
      days[key].descriptions.push(item.weather[0].description);
      days[key].pop.push(item.pop ?? 0);
    });

    // Return next 5 days (skip today if enough data)
    return Object.values(days)
      .slice(0, 6)
      .map((d) => ({
        date:        d.date,
        tempMin:     Math.round(Math.min(...d.temps)),
        tempMax:     Math.round(Math.max(...d.temps)),
        // Pick the most common icon for the day
        icon:        mostCommon(d.icons),
        description: mostCommon(d.descriptions),
        pop:         Math.round(Math.max(...d.pop) * 100),
      }));
  };

  /**
   * Extract hourly data for next 24 hours (8 × 3h intervals)
   */
  const parseHourlyForecast = (forecastData) =>
    forecastData.list.slice(0, 8).map((item) => ({
      time:        new Date(item.dt * 1000),
      temp:        Math.round(item.main.temp),
      icon:        item.weather[0].icon,
      description: item.weather[0].description,
      pop:         Math.round((item.pop ?? 0) * 100),
      windSpeed:   Math.round(item.wind?.speed ?? 0),
    }));

  /**
   * Map OWM AQI (1–5) to a human label and colour key
   */
  const parseAQI = (aqiData) => {
    const level = aqiData?.list?.[0]?.main?.aqi ?? null;
    const labels = ['', 'Хорошее', 'Удовлетворительно', 'Умеренное', 'Плохое', 'Очень плохое'];
    const colors = ['', 'aqi-good', 'aqi-fair', 'aqi-moderate', 'aqi-poor', 'aqi-very-poor'];
    return {
      value:       level,
      label:       labels[level] ?? '—',
      colorClass:  colors[level] ?? '',
      components:  aqiData?.list?.[0]?.components ?? {},
    };
  };

  /**
   * Calculate moon phase (0–1) from a JS Date
   * Uses a simplified synodic algorithm (accurate ±1 day)
   */
  const getMoonPhase = (date = new Date()) => {
    const known  = new Date(2000, 0, 6, 18, 14); // known new moon
    const synodic = 29.53058867;
    const diff   = (date - known) / (1000 * 60 * 60 * 24);
    const phase  = ((diff % synodic) + synodic) % synodic;
    const ratio  = phase / synodic;

    const names = [
      'Новолуние', 'Молодой месяц', 'Первая четверть', 'Прибывающая луна',
      'Полнолуние', 'Убывающая луна', 'Последняя четверть', 'Старый месяц',
    ];
    const emojis = ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'];
    const idx    = Math.round(ratio * 8) % 8;

    return { phase: ratio, name: names[idx], emoji: emojis[idx], age: Math.round(phase) };
  };

  // ── Util ─────────────────────────────────────────────────────────────────────

  /** Returns the most-frequent element in an array */
  const mostCommon = (arr) => {
    const freq = {};
    let max = 0, result = arr[0];
    arr.forEach((v) => {
      freq[v] = (freq[v] || 0) + 1;
      if (freq[v] > max) { max = freq[v]; result = v; }
    });
    return result;
  };

  /** OWM icon URL helper */
  const iconUrl = (code, size = '@2x') =>
    `https://openweathermap.org/img/wn/${code}${size}.png`;

  // ── Public API ───────────────────────────────────────────────────────────────
  return {
    getCurrentWeather,
    getCurrentWeatherByCoords,
    getForecast,
    getForecastByCoords,
    getAirQuality,
    searchCities,
    parseDailyForecast,
    parseHourlyForecast,
    parseAQI,
    getMoonPhase,
    iconUrl,
  };
})();
