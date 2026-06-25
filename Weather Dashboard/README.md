# ⛅ WeatherDash

> Современный погодный дашборд — полноценное портфолио-проект уровня Junior Frontend Developer

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)](https://developer.mozilla.org/ru/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)](https://developer.mozilla.org/ru/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)](https://developer.mozilla.org/ru/docs/Web/JavaScript)
[![OpenWeatherMap](https://img.shields.io/badge/OpenWeatherMap_API-orange?style=flat)](https://openweathermap.org/api)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 🌟 Описание

**WeatherDash** — это профессионально оформленное погодное приложение с актуальными данными, прогнозами и интерактивной картой. Проект демонстрирует навыки работы с REST API, манипуляцию DOM, хранение данных в LocalStorage и современный Glassmorphism UI без использования фреймворков.

---

## ✨ Возможности

### 🔍 Поиск
- Поиск города по названию (Enter или кнопка)
- **Автодополнение** с выпадающим списком (Geocoding API, debounce 350ms)
- Полная поддержка любых городов мира

### 🌡 Текущая погода
- Температура и «ощущается как»
- Влажность, давление, скорость и направление ветра
- Видимость, время восхода и заката
- Анимированная иконка погоды (OWM icons)
- Время последнего обновления данных

### 🌧 Анимации погоды
- Частицы **дождя** (canvas animation)
- Хлопья **снега**
- Золотые блики для **солнечной** погоды

### 📊 Прогнозы
- **Почасовой прогноз** на 24 часа (8 интервалов по 3ч) с горизонтальным скроллом
- **5-дневный прогноз**: мин/макс температура, иконка, описание, вероятность осадков

### 🌍 Геолокация
- Автоматическое определение координат браузером
- Погода по GPS без ввода города

### ⭐ Избранное & История
- Сохранение городов в **LocalStorage** (без дубликатов)
- Последние **10 запросов** в истории
- Боковые панели с быстрым переходом
- Очистка истории одной кнопкой

### 🌿 Дополнительно
- **Индекс качества воздуха** (AQI 1–5 + компоненты PM2.5, Ozone)
- **Фаза луны** — алгоритм синодического периода, 8 фаз
- Интерактивная **карта** (OpenStreetMap, без ключа)

### 🎨 UX/UI
- **Glassmorphism** дизайн 2026
- **Тёмная / светлая** тема с сохранением выбора
- Переключение **°C / °F** (перезапрос API, не конвертация)
- Полная **адаптивность** (Desktop, Tablet, Mobile 320px+)
- `prefers-reduced-motion` — отключение анимаций по запросу системы
- Тосты уведомлений
- Обработка всех ошибок API и сети

---

## 🛠 Технологии

| Технология | Применение |
|---|---|
| **HTML5** | Семантическая разметка, ARIA-атрибуты |
| **CSS3** | Glassmorphism, CSS-переменные, Grid, Flexbox, анимации |
| **Vanilla JS (ES2020+)** | async/await, fetch, деструктуризация, модули-IIFE |
| **Canvas API** | Анимации частиц (дождь, снег, солнце) |
| **LocalStorage** | Избранное, история, настройки |
| **OpenWeatherMap API** | Погода, прогноз, AQI, Geocoding |
| **OpenStreetMap** | Встроенная карта (iframe, без ключа) |

---

## 📁 Структура проекта

```
weather-dashboard/
├── index.html          # Главный HTML (семантика + ARIA)
├── css/
│   └── style.css       # Все стили (CSS vars, themes, responsive)
├── js/
│   ├── storage.js      # LocalStorage-модуль (favorites, history, prefs)
│   ├── api.js          # WeatherAPI-модуль (fetch + parsers)
│   ├── ui.js           # UI-модуль (DOM rendering, animations)
│   └── app.js          # Главный контроллер (события, оркестрация)
└── README.md
```

### Архитектура модулей

```
app.js
  ├── storage.js  ← хранит данные пользователя
  ├── api.js      ← получает и парсит данные от OWM
  └── ui.js       ← рендерит и анимирует интерфейс
```

Каждый модуль — самовызывающаяся функция (IIFE), экспортирующая публичный объект. Зависимости инжектируются через глобальный скоуп (порядок `<script>` в HTML).

---

## 🚀 Запуск

### 1. Получите API ключ

Зарегистрируйтесь бесплатно на [openweathermap.org](https://home.openweathermap.org/users/sign_up) и получите API ключ (активируется через 10–120 минут).

Используемые эндпоинты (все доступны на **Free tier**):
- `/data/2.5/weather` — текущая погода
- `/data/2.5/forecast` — прогноз 5 дней
- `/data/2.5/air_pollution` — качество воздуха
- `/geo/1.0/direct` — геокодирование / автодополнение

### 2. Вставьте ключ в api.js

```javascript
// js/api.js, строка 11
const API_KEY = 'ВСТАВЬТЕ_ВАШ_КЛЮЧ_ЗДЕСЬ';
```

### 3. Запустите локально

**Вариант A — Live Server (VS Code):**
```
Правая кнопка на index.html → "Open with Live Server"
```

**Вариант B — Python:**
```bash
python -m http.server 8080
# Откройте: http://localhost:8080
```

**Вариант C — Node.js:**
```bash
npx serve .
```

> ⚠️ Открытие `index.html` напрямую (`file://`) может заблокировать fetch-запросы в некоторых браузерах — используйте локальный сервер.

---

## 🔌 API Интеграция

### Параллельные запросы

```javascript
// app.js — текущая погода + прогноз одновременно
const [weather, forecast] = await Promise.all([
  WeatherAPI.getCurrentWeather(cityName, state.units),
  WeatherAPI.getForecast(cityName, state.units),
]);
```

### Обработка ошибок

```javascript
// api.js — единый обработчик HTTP-статусов
if (response.status === 404) throw new Error('CITY_NOT_FOUND');
if (response.status === 401) throw new Error('INVALID_API_KEY');
if (response.status === 429) throw new Error('RATE_LIMIT');
```

### Алгоритм фазы луны

```javascript
// api.js — синодический алгоритм (точность ±1 день)
const getMoonPhase = (date = new Date()) => {
  const known   = new Date(2000, 0, 6, 18, 14); // известное новолуние
  const synodic = 29.53058867;
  const diff    = (date - known) / (1000 * 60 * 60 * 24);
  const phase   = ((diff % synodic) + synodic) % synodic;
  // ...
};
```

---

## 📱 Адаптивность

| Устройство | Брейкпоинт | Особенности |
|---|---|---|
| Desktop | > 900px | Полная сетка 4 колонки |
| Tablet | ≤ 900px | Статистика 2×2 |
| Mobile | ≤ 600px | Компактный заголовок, скрыто описание прогноза |
| Small | ≤ 380px | Минимум отступов |

---

## ♿ Доступность

- Семантические теги: `<header>`, `<main>`, `<aside>`, `<section>`
- ARIA-атрибуты: `aria-label`, `aria-live`, `aria-pressed`, `aria-haspopup`
- Keyboard navigation (Enter для поиска, focus-стили)
- `prefers-reduced-motion` — отключение всех анимаций

---

## 📝 Лицензия

MIT © 2026 — можно использовать в личных и коммерческих проектах со ссылкой на автора.

---

## 👤 Автор

Создано как портфолио-проект для демонстрации навыков **Junior Frontend Developer**.  
Если понравился проект — поставьте ⭐!
