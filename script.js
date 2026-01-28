// ------------------------------------------------------
// BASIC INFO (STATIC)
// ------------------------------------------------------
const API_KEY = "cb76231eb83c8ae3c6f6a5c2e951a40d";
let currentUnit = "imperial"; // default °F. OpenWeather does the calculations.

// ------------------------------------------------------
// DOM ELEMENTS
// ------------------------------------------------------
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const historyList = document.getElementById("historyList");
const cityDetails = document.getElementById("cityDetails");

const cityNameEl = document.getElementById("cityName");
const highTempEl = document.getElementById("highTemp");
const lowTempEl = document.getElementById("lowTemp");
const humidityEl = document.getElementById("humidity");
const forecastEl = document.getElementById("forecast");
const forecastCards = document.getElementById("forecastCards");

const unitFBtn = document.getElementById("unitF");
const unitCBtn = document.getElementById("unitC");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

// ------------------------------------------------------
// EVENT LISTENERS
// ------------------------------------------------------
searchBtn.addEventListener("click", () =>
  handleSearch(safeCity(searchInput.value)),
);

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSearch(safeCity(searchInput.value));
});

document.querySelectorAll(".city-btn").forEach((btn) => {
  btn.addEventListener("click", () => handleSearch(safeCity(btn.textContent)));
});

unitFBtn.addEventListener("click", () => {
  currentUnit = "imperial";
  updateUnitButtons();
  reloadLastCity();
});

unitCBtn.addEventListener("click", () => {
  currentUnit = "metric";
  updateUnitButtons();
  reloadLastCity();
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem("history");
  historyList.innerHTML = "";
  cityDetails.classList.add("hidden");
});

// ------------------------------------------------------
// HELPERS/UTIL FUNCTIONS
// ------------------------------------------------------
function safeCity(value) {
  //Value is what the user puts in the search box
  if (!value) return "";
  return value.trim();
}

// ------------------------------------------------------
// MAIN SEARCH FUNCTION
// ------------------------------------------------------
async function handleSearch(city) {
  city = safeCity(city);
  if (!city) return;

  const weatherData = await fetchCurrentWeather(city);
  if (!weatherData) {
    alert("City not found");
    return;
  }

  const forecastData = await fetchForecast(city);

  renderCurrentWeather(weatherData);
  renderForecast(forecastData);

  saveToHistory(city);
  loadHistory();
}

// ------------------------------------------------------
// FETCH: CURRENT WEATHER
// ------------------------------------------------------
async function fetchCurrentWeather(city) {
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${currentUnit}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.cod !== 200) return null;
    return data;
  } catch (err) {
    console.error("Weather fetch error:", err);
    return null;
  }
}

// ------------------------------------------------------
// FETCH: 5-DAY FORECAST
// ------------------------------------------------------
async function fetchForecast(city) {
  try {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${currentUnit}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.cod !== "200") return null;
    return data;
  } catch (err) {
    console.error("Forecast fetch error:", err);
    return null;
  }
}

// ------------------------------------------------------
// RENDER: CURRENT WEATHER
// ------------------------------------------------------
function renderCurrentWeather(data) {
  cityDetails.classList.remove("hidden");

  const unitSymbol = currentUnit === "imperial" ? "°F" : "°C";

  cityNameEl.textContent = `${data.name}, ${data.sys.country}`;
  highTempEl.textContent = `${data.main.temp_max.toFixed(0)}${unitSymbol}`;
  lowTempEl.textContent = `${data.main.temp_min.toFixed(0)}${unitSymbol}`;
  humidityEl.textContent = `${data.main.humidity}%`;
  forecastEl.textContent = data.weather[0].description;
}

// ------------------------------------------------------
// RENDER: FORECAST CARDS
// ------------------------------------------------------
function renderForecast(forecastData) {
  forecastCards.innerHTML = "";

  if (!forecastData || !forecastData.list) {
    forecastCards.innerHTML = "No forecast available.";
    return;
  }

  // Group entries by date
  const byDate = {};
  forecastData.list.forEach((item) => {
    const date = item.dt_txt.split(" ")[0];
    if (!byDate[date]) byDate[date] = [];
    byDate[date].push(item);
  });

  const days = Object.keys(byDate).slice(0, 5);
  const unitSymbol = currentUnit === "imperial" ? "°F" : "°C";

  days.forEach((dateStr) => {
    const dayEntries = byDate[dateStr]; // <-- FIXED
    if (!dayEntries) return;

    let sample = dayEntries.reduce((best, entry) => {
      const localHour = new Date(entry.dt * 1000).getHours();
      return Math.abs(localHour - 12) <
        Math.abs(new Date(best.dt * 1000).getHours() - 12)
        ? entry
        : best;
    });

    const localDate = new Date(sample.dt * 1000);

    const weekday = localDate.toLocaleDateString(undefined, {
      weekday: "long",
    });

    const hour = localDate.getHours();
    const isNight = hour < 6 || hour >= 18;

    const rawIcon = sample.weather[0].icon;
    const baseCode = rawIcon.slice(0, 2);
    const icon = `${baseCode}${isNight ? "n" : "d"}`;

    const temps = dayEntries.map((e) => e.main.temp);
    const max = Math.max(...temps);
    const min = Math.min(...temps);

    const desc = sample.weather[0].description;

    const card = document.createElement("div");
    card.classList.add("forecast-card");

    card.innerHTML = `
      <h4>${weekday}</h4>
      <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${desc}">
      <p>${desc}</p>
      <p><strong>High:</strong> ${max.toFixed(0)}${unitSymbol}</p>
      <p><strong>Low:</strong> ${min.toFixed(0)}${unitSymbol}</p>
    `;

    forecastCards.appendChild(card);
  });
}

// ------------------------------------------------------
// LOCAL STORAGE: SAVE
// ------------------------------------------------------
function saveToHistory(city) {
  let history = JSON.parse(localStorage.getItem("history")) || [];

  history = history.filter((item) => item.toLowerCase() !== city.toLowerCase());
  history.unshift(city);

  localStorage.setItem("history", JSON.stringify(history));
}

// ------------------------------------------------------
// LOCAL STORAGE: LOAD
// ------------------------------------------------------
function loadHistory() {
  const history = JSON.parse(localStorage.getItem("history")) || [];
  historyList.innerHTML = "";

  history.forEach((city) => {
    const li = document.createElement("li");
    li.textContent = city;
    li.addEventListener("click", () => handleSearch(city));
    historyList.appendChild(li);
  });
}

// ------------------------------------------------------
// AUTO-LOAD LAST CITY ON PAGE LOAD
// ------------------------------------------------------
function autoLoadLastCity() {
  const history = JSON.parse(localStorage.getItem("history")) || [];
  if (history.length === 0) return;

  const lastCity = safeCity(history[0]);
  if (!lastCity) return;

  handleSearch(lastCity);
}

// ------------------------------------------------------
// RELOAD LAST CITY WHEN UNIT CHANGES
// ------------------------------------------------------
function reloadLastCity() {
  const history = JSON.parse(localStorage.getItem("history")) || [];
  if (history.length === 0) return;

  const lastCity = safeCity(history[0]);
  if (!lastCity) return;

  handleSearch(lastCity);
}

// ------------------------------------------------------
// UPDATE UNIT BUTTON STYLES
// ------------------------------------------------------
function updateUnitButtons() {
  unitFBtn.classList.toggle("active", currentUnit === "imperial");
  unitCBtn.classList.toggle("active", currentUnit === "metric");
}

// ------------------------------------------------------
// INIT - prepping the app on load
// ------------------------------------------------------
loadHistory();
updateUnitButtons();
autoLoadLastCity();
