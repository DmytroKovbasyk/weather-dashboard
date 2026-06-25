/**
 * ui.js — UI rendering module
 * All DOM manipulation and template building lives here.
 * Keeps app.js clean by separating presentation from logic.
 */

const UI = (() => {
  // ── Element refs (cached once) ────────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ── Helpers ───────────────────────────────────────────────────────────────────

  const el = (tag, cls, html = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  };

  const fmt = {
    temp: (t, u) => `${Math.round(t)}°${u === 'imperial' ? 'F' : 'C'}`,
    date: (d) => new Date(d * 1000).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }),
    time: (d) => new Date(d * 1000).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    weekday: (d) => d.toLocaleDateString('ru-RU', { weekday: 'short' }),
    hour: (d) => d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    wind: (s, u) => u === 'imperial' ? `${Math.round(s)} mph` : `${Math.round(s)} м/с`,
    pressure: (p) => `${p} гПа`,
    direction: (deg) => {
      const dirs = ['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'];
      return dirs[Math.round(deg / 45) % 8];
    },
  };

  // ── Theme ──────────────────────────────────────────────────────────────────────

  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = $('#theme-toggle');
    if (btn) btn.innerHTML = theme === 'dark' ? '☀️' : '🌙';
  };

  // ── Loading state ──────────────────────────────────────────────────────────────

  const showLoader = (show) => {
    const loader = $('#loader');
    if (loader) loader.style.display = show ? 'flex' : 'none';
  };

  // ── Error / Toast ──────────────────────────────────────────────────────────────

  const showError = (message) => {
    const messages = {
      CITY_NOT_FOUND: '🔍 Город не найден. Проверьте название и попробуйте снова.',
      NETWORK_ERROR:  '📡 Нет подключения к интернету.',
      INVALID_API_KEY:'🔑 Неверный API ключ. Обновите ключ в файле api.js.',
      RATE_LIMIT:     '⏱ Превышен лимит запросов. Подождите немного.',
      API_ERROR:      '⚠️ Ошибка сервера. Попробуйте позже.',
      EMPTY_QUERY:    '✏️ Введите название города.',
      GEO_DENIED:     '📍 Доступ к геолокации запрещён.',
      GEO_UNAVAILABLE:'📍 Геолокация недоступна.',
      DEFAULT:        '❌ Что-то пошло не так. Попробуйте снова.',
    };
    const text = messages[message] || messages.DEFAULT;
    showToast(text, 'error');
  };

  const showToast = (message, type = 'info') => {
    // Remove existing toast
    const old = $('#toast');
    if (old) old.remove();

    const toast = el('div', `toast toast-${type}`, message);
    toast.id = 'toast';
    document.body.appendChild(toast);
    // Trigger animation
    requestAnimationFrame(() => toast.classList.add('toast-show'));
    setTimeout(() => {
      toast.classList.remove('toast-show');
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  };

  // ── Search autocomplete ────────────────────────────────────────────────────────

  const renderAutocomplete = (cities, onSelect) => {
    let dropdown = $('#autocomplete');
    if (!dropdown) {
      dropdown = el('ul', 'autocomplete-list');
      dropdown.id = 'autocomplete';
      $('#search-wrapper').appendChild(dropdown);
    }

    if (!cities || cities.length === 0) {
      dropdown.innerHTML = '';
      dropdown.style.display = 'none';
      return;
    }

    dropdown.innerHTML = '';
    dropdown.style.display = 'block';

    cities.forEach((city) => {
      const label = [city.name, city.state, city.country].filter(Boolean).join(', ');
      const li = el('li', 'autocomplete-item', `
        <span class="ac-city">${city.name}</span>
        <span class="ac-region">${city.state ? city.state + ', ' : ''}${city.country}</span>
      `);
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        dropdown.style.display = 'none';
        onSelect(city.name);
      });
      dropdown.appendChild(li);
    });
  };

  const hideAutocomplete = () => {
    const dd = $('#autocomplete');
    if (dd) dd.style.display = 'none';
  };

  // ── Current weather card ───────────────────────────────────────────────────────

  const renderCurrentWeather = (data, units, isFav) => {
    const container = $('#current-weather');
    if (!container) return;

    const { name, sys, main, weather, wind, visibility, dt } = data;
    const icon    = WeatherAPI.iconUrl(weather[0].icon);
    const bgClass = getWeatherBg(weather[0].icon);

    container.className = `current-weather-card glass ${bgClass}`;
    container.innerHTML = `
      <div class="cw-header">
        <div class="cw-location">
          <h1 class="city-name">${name}</h1>
          <span class="country-badge">${sys.country}</span>
        </div>
        <button class="fav-btn ${isFav ? 'fav-active' : ''}" id="fav-btn"
                title="${isFav ? 'Убрать из избранного' : 'Добавить в избранное'}">
          ${isFav ? '⭐' : '☆'}
        </button>
      </div>

      <div class="cw-main">
        <div class="cw-temp-block">
          <img class="weather-icon-xl" src="${icon}" alt="${weather[0].description}">
          <div class="cw-temperature">${fmt.temp(main.temp, units)}</div>
        </div>
        <div class="cw-desc">${capitalize(weather[0].description)}</div>
        <div class="cw-feels">Ощущается как ${fmt.temp(main.feels_like, units)}</div>
      </div>

      <div class="cw-stats">
        <div class="stat-item">
          <span class="stat-icon">💧</span>
          <span class="stat-value">${main.humidity}%</span>
          <span class="stat-label">Влажность</span>
        </div>
        <div class="stat-item">
          <span class="stat-icon">🌡</span>
          <span class="stat-value">${fmt.pressure(main.pressure)}</span>
          <span class="stat-label">Давление</span>
        </div>
        <div class="stat-item">
          <span class="stat-icon">💨</span>
          <span class="stat-value">${fmt.wind(wind.speed, units)}</span>
          <span class="stat-label">Ветер ${fmt.direction(wind.deg)}</span>
        </div>
        <div class="stat-item">
          <span class="stat-icon">👁</span>
          <span class="stat-value">${visibility ? (visibility / 1000).toFixed(1) + ' км' : '—'}</span>
          <span class="stat-label">Видимость</span>
        </div>
      </div>

      <div class="cw-sun">
        <div class="sun-item">
          <span>🌅</span>
          <span>Восход ${fmt.time(sys.sunrise)}</span>
        </div>
        <div class="sun-divider"></div>
        <div class="sun-item">
          <span>🌇</span>
          <span>Закат ${fmt.time(sys.sunset)}</span>
        </div>
      </div>

      <div class="cw-updated">Обновлено: ${fmt.date(dt)}, ${fmt.time(dt)}</div>
    `;

    // Animated background particles
    renderWeatherAnimation(weather[0].icon, container);
  };

  // ── Hourly forecast ────────────────────────────────────────────────────────────

  const renderHourlyForecast = (hourly, units) => {
    const container = $('#hourly-forecast');
    if (!container) return;

    container.innerHTML = `<h3 class="section-title">📊 Почасовой прогноз</h3>
      <div class="hourly-scroll">
        ${hourly.map((h) => `
          <div class="hourly-item">
            <span class="hourly-time">${fmt.hour(h.time)}</span>
            <img class="hourly-icon" src="${WeatherAPI.iconUrl(h.icon, '')}" alt="${h.description}">
            <span class="hourly-temp">${fmt.temp(h.temp, units)}</span>
            ${h.pop > 0 ? `<span class="hourly-pop">💧${h.pop}%</span>` : ''}
          </div>`).join('')}
      </div>`;
  };

  // ── 5-day forecast ─────────────────────────────────────────────────────────────

  const renderDailyForecast = (days, units) => {
    const container = $('#daily-forecast');
    if (!container) return;

    // Skip index 0 if it looks like today
    const today = new Date().toDateString();
    const list   = days[0]?.date?.toDateString() === today ? days.slice(1, 6) : days.slice(0, 5);

    container.innerHTML = `<h3 class="section-title">📅 Прогноз на 5 дней</h3>
      <div class="daily-grid">
        ${list.map((d, i) => `
          <div class="daily-card glass-sm" style="animation-delay:${i * 0.08}s">
            <span class="daily-day">${i === 0 ? 'Завтра' : fmt.weekday(d.date)}</span>
            <img class="daily-icon" src="${WeatherAPI.iconUrl(d.icon, '')}" alt="${d.description}">
            <span class="daily-desc">${capitalize(d.description)}</span>
            ${d.pop > 0 ? `<span class="daily-pop">💧${d.pop}%</span>` : ''}
            <div class="daily-temps">
              <span class="temp-max">${fmt.temp(d.tempMax, units)}</span>
              <span class="temp-min">${fmt.temp(d.tempMin, units)}</span>
            </div>
          </div>`).join('')}
      </div>`;
  };

  // ── AQI & extras ─────────────────────────────────────────────────────────────

  const renderExtras = (aqiData, moon) => {
    const container = $('#extras');
    if (!container) return;

    const aqi = aqiData;
    container.innerHTML = `
      <div class="extras-grid">
        <div class="extra-card glass-sm ${aqi.colorClass}">
          <div class="extra-icon">🌿</div>
          <div class="extra-label">Качество воздуха</div>
          <div class="extra-value">${aqi.label}</div>
          <div class="extra-sub">AQI ${aqi.value ?? '—'}</div>
          <div class="aqi-bar">
            <div class="aqi-fill" style="width:${Math.min((aqi.value / 5) * 100, 100)}%"></div>
          </div>
        </div>
        <div class="extra-card glass-sm">
          <div class="extra-icon">${moon.emoji}</div>
          <div class="extra-label">Фаза луны</div>
          <div class="extra-value">${moon.name}</div>
          <div class="extra-sub">День ${moon.age}</div>
        </div>
        ${aqi.components.pm2_5 !== undefined ? `
        <div class="extra-card glass-sm">
          <div class="extra-icon">🔬</div>
          <div class="extra-label">PM2.5</div>
          <div class="extra-value">${aqi.components.pm2_5.toFixed(1)}</div>
          <div class="extra-sub">мкг/м³</div>
        </div>` : ''}
        ${aqi.components.o3 !== undefined ? `
        <div class="extra-card glass-sm">
          <div class="extra-icon">🌀</div>
          <div class="extra-label">Озон</div>
          <div class="extra-value">${aqi.components.o3.toFixed(1)}</div>
          <div class="extra-sub">мкг/м³</div>
        </div>` : ''}
      </div>`;
  };

  // ── Favorites ─────────────────────────────────────────────────────────────────

  const renderFavorites = (favorites, onSelect, onRemove) => {
    const container = $('#favorites-list');
    if (!container) return;

    if (!favorites.length) {
      container.innerHTML = '<p class="empty-state">Нет сохранённых городов</p>';
      return;
    }

    container.innerHTML = favorites.map((f) => `
      <div class="fav-item" data-id="${f.id}">
        <button class="fav-city-btn" data-name="${f.name}">
          ⭐ ${f.name}, ${f.country}
        </button>
        <button class="fav-remove-btn" data-id="${f.id}" title="Удалить">✕</button>
      </div>`).join('');

    container.querySelectorAll('.fav-city-btn').forEach((btn) =>
      btn.addEventListener('click', () => onSelect(btn.dataset.name)));

    container.querySelectorAll('.fav-remove-btn').forEach((btn) =>
      btn.addEventListener('click', () => onRemove(parseInt(btn.dataset.id))));
  };

  // ── Search history ────────────────────────────────────────────────────────────

  const renderHistory = (history, onSelect, onClear) => {
    const container = $('#history-list');
    const clearBtn  = $('#clear-history');
    if (!container) return;

    if (!history.length) {
      container.innerHTML = '<p class="empty-state">История пуста</p>';
      if (clearBtn) clearBtn.style.display = 'none';
      return;
    }

    if (clearBtn) {
      clearBtn.style.display = 'inline-flex';
      clearBtn.onclick = onClear;
    }

    container.innerHTML = history.map((city) => `
      <button class="history-item" data-city="${city}">${city}</button>
    `).join('');

    container.querySelectorAll('.history-item').forEach((btn) =>
      btn.addEventListener('click', () => onSelect(btn.dataset.city)));
  };

  // ── Map ────────────────────────────────────────────────────────────────────────

  const renderMap = (lat, lon, cityName) => {
    const container = $('#map-container');
    if (!container) return;

    // Embed OpenStreetMap iframe (no API key needed)
    container.innerHTML = `
      <h3 class="section-title">🗺 Местоположение</h3>
      <div class="map-frame-wrapper">
        <iframe
          title="Map of ${cityName}"
          src="https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.5},${lat - 0.5},${lon + 0.5},${lat + 0.5}&layer=mapnik&marker=${lat},${lon}"
          class="map-frame"
          loading="lazy"
          referrerpolicy="no-referrer">
        </iframe>
        <a class="map-link" href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}" target="_blank" rel="noopener">
          Открыть на карте →
        </a>
      </div>`;
  };

  // ── Weather background animation class ────────────────────────────────────────

  const getWeatherBg = (icon) => {
    if (!icon) return 'bg-clear';
    if (icon.includes('01')) return icon.endsWith('d') ? 'bg-sunny'   : 'bg-night';
    if (icon.includes('02') || icon.includes('03') || icon.includes('04')) return 'bg-cloudy';
    if (icon.includes('09') || icon.includes('10')) return 'bg-rainy';
    if (icon.includes('11')) return 'bg-thunder';
    if (icon.includes('13')) return 'bg-snow';
    if (icon.includes('50')) return 'bg-mist';
    return 'bg-clear';
  };

  // ── Particle animation overlay ─────────────────────────────────────────────────

  const renderWeatherAnimation = (icon, container) => {
    const old = container.querySelector('.weather-particles');
    if (old) old.remove();

    const canvas = document.createElement('canvas');
    canvas.className = 'weather-particles';
    container.insertBefore(canvas, container.firstChild);

    const ctx = canvas.getContext('2d');
    let particles = [];
    let animId;

    const resize = () => {
      canvas.width  = container.offsetWidth;
      canvas.height = container.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Determine particle type from icon code
    const isRain    = icon.includes('09') || icon.includes('10');
    const isSnow    = icon.includes('13');
    const isSunny   = icon.includes('01d');
    const isThunder = icon.includes('11');

    if (!isRain && !isSnow && !isSunny) return; // no animation for others

    // Spawn particles
    const count = isRain ? 80 : isSnow ? 50 : 12;
    for (let i = 0; i < count; i++) {
      particles.push(makeParticle(icon, canvas));
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.update(canvas);
        p.draw(ctx);
      });
      animId = requestAnimationFrame(draw);
    };
    draw();

    // Store cleanup on container so app.js can call it
    container._stopAnimation = () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  };

  const makeParticle = (icon, canvas) => {
    const isRain  = icon.includes('09') || icon.includes('10');
    const isSnow  = icon.includes('13');
    const isSun   = icon.includes('01d');

    const p = {
      x:   Math.random() * canvas.width,
      y:   Math.random() * canvas.height,
      size: isRain ? (Math.random() * 1.5 + 0.5)
            : isSnow ? (Math.random() * 3 + 1)
            : (Math.random() * 4 + 2),
      speed: isRain ? (Math.random() * 8 + 8)
             : isSnow ? (Math.random() * 1 + 0.5)
             : (Math.random() * 0.5 + 0.2),
      opacity: Math.random() * 0.5 + 0.3,
      angle:   isRain ? 0.15 : (Math.random() * Math.PI * 2),
      drift:   isSnow ? (Math.random() - 0.5) * 0.5 : 0,

      update(cv) {
        if (isRain) {
          this.y += this.speed;
          this.x += this.speed * this.angle;
          if (this.y > cv.height) { this.y = -10; this.x = Math.random() * cv.width; }
        } else if (isSnow) {
          this.y    += this.speed;
          this.x    += this.drift;
          this.angle += 0.02;
          if (this.y > cv.height) { this.y = -10; this.x = Math.random() * cv.width; }
        } else { // sun sparkles
          this.angle += 0.02;
          this.x = cv.width  * 0.5 + Math.cos(this.angle) * (Math.random() * 20 + 40);
          this.y = cv.height * 0.15 + Math.sin(this.angle) * (Math.random() * 20 + 40);
        }
      },

      draw(c) {
        c.save();
        c.globalAlpha = this.opacity;
        if (isRain) {
          c.strokeStyle = 'rgba(180,210,255,0.7)';
          c.lineWidth   = this.size;
          c.beginPath();
          c.moveTo(this.x, this.y);
          c.lineTo(this.x + 2, this.y + 10);
          c.stroke();
        } else if (isSnow) {
          c.fillStyle = 'rgba(255,255,255,0.8)';
          c.beginPath();
          c.arc(this.x, this.y, this.size, 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillStyle = 'rgba(255,220,50,0.6)';
          c.beginPath();
          c.arc(this.x, this.y, this.size, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      },
    };
    return p;
  };

  // ── Units toggle UI update ─────────────────────────────────────────────────────

  const setActiveUnit = (units) => {
    $$('.unit-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.unit === units);
    });
  };

  // ── Section visibility ─────────────────────────────────────────────────────────

  const showMain = (show) => {
    const main = $('#main-content');
    if (main) main.style.display = show ? 'block' : 'none';
  };

  const showWelcome = (show) => {
    const w = $('#welcome');
    if (w) w.style.display = show ? 'flex' : 'none';
  };

  // ── Sidebar panel toggle ───────────────────────────────────────────────────────

  const togglePanel = (panelId) => {
    $$('.side-panel').forEach((p) => p.classList.remove('panel-open'));
    const panel = $(`#${panelId}`);
    if (panel) panel.classList.add('panel-open');
  };

  // ── Util ───────────────────────────────────────────────────────────────────────

  const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

  // ── Public API ─────────────────────────────────────────────────────────────────
  return {
    applyTheme,
    showLoader,
    showError,
    showToast,
    renderAutocomplete,
    hideAutocomplete,
    renderCurrentWeather,
    renderHourlyForecast,
    renderDailyForecast,
    renderExtras,
    renderFavorites,
    renderHistory,
    renderMap,
    setActiveUnit,
    showMain,
    showWelcome,
    togglePanel,
    fmt,
  };
})();
