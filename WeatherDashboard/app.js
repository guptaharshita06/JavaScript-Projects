const form = document.querySelector("#search-form");
const input = document.querySelector("#city-input");
const message = document.querySelector("#message");
const weatherSection = document.querySelector("#weather");
const searchBtn = document.querySelector("#search-btn");
const locationBtn = document.querySelector("#location-btn");

const dateInput = document.querySelector("#date-input");
const hourSelect = document.querySelector("#hour-select");
const todayBtn = document.querySelector("#today-btn");

let weatherData = null;

// Weather code ko readable text aur icon mein convert karo
function getWeatherInfo(code) {
  if (code === 0) return { text: "Clear sky", icon: "☀️" };
  if (code === 1 || code === 2) {
    return { text: "Partly cloudy", icon: "🌤️" };
  }
  if (code === 3) return { text: "Overcast", icon: "☁️" };
  if (code === 45 || code === 48) {
    return { text: "Foggy", icon: "🌫️" };
  }
  if (code >= 51 && code <= 57) {
    return { text: "Drizzle", icon: "🌦️" };
  }
  if (code >= 61 && code <= 67) {
    return { text: "Rain", icon: "🌧️" };
  }
  if (code >= 71 && code <= 77) {
    return { text: "Snow", icon: "❄️" };
  }
  if (code >= 80 && code <= 82) {
    return { text: "Rain showers", icon: "🌧️" };
  }
  if (code === 85 || code === 86) {
    return { text: "Snow showers", icon: "🌨️" };
  }
  if (code >= 95) {
    return { text: "Thunderstorm", icon: "⛈️" };
  }

  return { text: "Unknown", icon: "🌥️" };
}

function setText(selector, value) {
  document.querySelector(selector).textContent = value;
}

function temperatureText(value) {
  return value == null ? "—" : `${Math.round(value)}°C`;
}

function percentText(value) {
  return value == null ? "—" : `${Math.round(value)}%`;
}

function setLoading(loading) {
  searchBtn.disabled = loading;
  locationBtn.disabled = loading;
  input.disabled = loading;
}

// City ke latitude aur longitude find karo
async function findCity(city) {
  const url = new URL(
    "https://geocoding-api.open-meteo.com/v1/search"
  );

  url.searchParams.set("name", city);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("City search failed. Please try again.");
  }

  const data = await response.json();

  if (!data.results?.length) {
    throw new Error("City not found. Try another name.");
  }

  return data.results[0];
}

// Current, hourly aur daily weather fetch karo
async function fetchWeather(latitude, longitude) {
  const url = new URL(
    "https://api.open-meteo.com/v1/forecast"
  );

  url.searchParams.set("latitude", latitude);
  url.searchParams.set("longitude", longitude);

  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m"
  );

  url.searchParams.set(
    "hourly",
    "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation_probability"
  );

  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
  );

  url.searchParams.set("forecast_days", "16");
  url.searchParams.set("timezone", "auto");

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Weather could not be loaded.");
  }

  const data = await response.json();

  if (!data.current || !data.hourly || !data.daily) {
    throw new Error("Weather data is incomplete.");
  }

  return data;
}

// Current weather display karo
function displayWeather(name, data) {
  weatherData = data;

  const current = data.current;
  const info = getWeatherInfo(current.weather_code);

  setText("#city-name", name);
  setText("#temperature", temperatureText(current.temperature_2m));
  setText("#condition", info.text);
  setText("#weather-icon", info.icon);

  setText(
    "#feels-like",
    temperatureText(current.apparent_temperature)
  );

  setText(
    "#humidity",
    percentText(current.relative_humidity_2m)
  );

  setText(
    "#wind",
    current.wind_speed_10m == null
      ? "—"
      : `${current.wind_speed_10m} km/h`
  );

  // API ka local time use karo
  const currentHour = current.time.slice(0, 13);
  const hourIndex = data.hourly.time.findIndex(
    time => time.slice(0, 13) === currentHour
  );

  setText(
    "#rain",
    percentText(data.hourly.precipitation_probability[hourIndex])
  );

  setText(
    "#local-time",
    `Local time: ${current.time.replace("T", " ")} · ${data.timezone}`
  );

  // Calendar ko available dates tak limit karo
  const dates = data.daily.time;

  dateInput.min = dates[0];
  dateInput.max = dates[dates.length - 1];
  dateInput.value = dates[0];

  renderDaily();
  renderSelectedDate();

  weatherSection.hidden = false;
}

// Date ko readable format mein convert karo
function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    }
  );
}

// Selected date ka hourly data find karo
function getHourIndices(date) {
  const indices = [];

  weatherData.hourly.time.forEach((time, index) => {
    if (time.startsWith(date + "T")) {
      indices.push(index);
    }
  });

  return indices;
}

// Hour ka label banao
function getHourLabel(time) {
  return time.slice(11, 16);
}

// Calendar date change hone par
function renderSelectedDate() {
  if (!weatherData) return;

  const date = dateInput.value;
  const dayIndex = weatherData.daily.time.indexOf(date);

  if (dayIndex === -1) {
    setText("#day-summary", "Select an available date.");
    return;
  }

  const daily = weatherData.daily;
  const info = getWeatherInfo(daily.weather_code[dayIndex]);

  const high = temperatureText(daily.temperature_2m_max[dayIndex]);
  const low = temperatureText(daily.temperature_2m_min[dayIndex]);
  const rain = percentText(daily.precipitation_probability_max[dayIndex]);

  setText(
    "#day-summary",
    `${info.icon} ${formatDate(date)} · ${info.text} · High ${high} · Low ${low} · Max rain chance ${rain}`
  );

  const indices = getHourIndices(date);

  hourSelect.innerHTML = "";

  indices.forEach(index => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = getHourLabel(weatherData.hourly.time[index]);
    hourSelect.appendChild(option);
  });

  // Aaj ke liye current hour select karo
  const currentHour = weatherData.current.time.slice(0, 13);

  const currentIndex = indices.find(
    index => weatherData.hourly.time[index].slice(0, 13) === currentHour
  );

  if (currentIndex !== undefined) {
    hourSelect.value = String(currentIndex);
  }

  renderHourly();
  renderHourDetail();
  renderDaily();
}

// Hourly cards banao
function renderHourly() {
  const container = document.querySelector("#hourly-list");
  container.innerHTML = "";

  const hourly = weatherData.hourly;
  const indices = getHourIndices(dateInput.value);

  indices.forEach(index => {
    const info = getWeatherInfo(hourly.weather_code[index]);

    const card = document.createElement("button");
    card.type = "button";
    card.className = "hour-card";
    card.dataset.index = index;

    const time = document.createElement("strong");
    time.textContent = getHourLabel(hourly.time[index]);

    const icon = document.createElement("span");
    icon.className = "card-icon";
    icon.textContent = info.icon;

    const temp = document.createElement("strong");
    temp.textContent = temperatureText(hourly.temperature_2m[index]);

    const rain = document.createElement("span");
    rain.className = "card-muted";
    rain.textContent = `Rain ${percentText(hourly.precipitation_probability[index])}`;

    card.append(time, icon, temp, rain);

    card.addEventListener("click", () => {
      hourSelect.value = String(index);
      renderHourDetail();
    });

    container.appendChild(card);
  });
}

// Selected hour ki detailed information
function renderHourDetail() {
  if (!weatherData || hourSelect.value === "") return;

  const index = Number(hourSelect.value);
  const hourly = weatherData.hourly;
  const info = getWeatherInfo(hourly.weather_code[index]);

  setText(
    "#hour-detail",
    `${info.icon} ${getHourLabel(hourly.time[index])} · ${info.text} · ` +
    `${temperatureText(hourly.temperature_2m[index])} · ` +
    `Feels like ${temperatureText(hourly.apparent_temperature[index])} · ` +
    `Humidity ${percentText(hourly.relative_humidity_2m[index])} · ` +
    `Wind ${hourly.wind_speed_10m[index] ?? "—"} km/h`
  );

  document.querySelectorAll(".hour-card").forEach(card => {
    card.classList.toggle(
      "active",
      card.dataset.index === String(index)
    );
  });
}

// Daily forecast cards
function renderDaily() {
  const container = document.querySelector("#daily-list");
  container.innerHTML = "";

  const daily = weatherData.daily;

  daily.time.forEach((date, index) => {
    const info = getWeatherInfo(daily.weather_code[index]);

    const card = document.createElement("button");
    card.type = "button";
    card.className = "day-card";
    card.classList.toggle("active", date === dateInput.value);

    const day = document.createElement("strong");
    day.textContent = index === 0 ? "Today" : formatDate(date);

    const icon = document.createElement("span");
    icon.className = "card-icon";
    icon.textContent = info.icon;

    const temp = document.createElement("span");
    temp.textContent =
      `${temperatureText(daily.temperature_2m_max[index])} / ` +
      temperatureText(daily.temperature_2m_min[index]);

    const rain = document.createElement("span");
    rain.className = "card-muted";
    rain.textContent =
      `Rain ${percentText(daily.precipitation_probability_max[index])}`;

    card.append(day, icon, temp, rain);

    card.addEventListener("click", () => {
      dateInput.value = date;
      renderSelectedDate();

      document.querySelector(".calendar-panel").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });

    container.appendChild(card);
  });
}

// City search
form.addEventListener("submit", async event => {
  event.preventDefault();

  const cityName = input.value.trim();

  if (cityName.length < 2) {
    message.textContent = "Enter at least two characters.";
    return;
  }

  setLoading(true);
  message.textContent = "Loading weather...";

  try {
    const city = await findCity(cityName);

    const weather = await fetchWeather(
      city.latitude,
      city.longitude
    );

    const name = [city.name, city.country]
      .filter(Boolean)
      .join(", ");

    displayWeather(name, weather);
    message.textContent = "";
  } catch (error) {
    message.textContent = error.message;
  } finally {
    setLoading(false);
  }
});

// Current location
locationBtn.addEventListener("click", async () => {
  if (!navigator.geolocation) {
    message.textContent = "Location is not supported in this browser.";
    return;
  }

  setLoading(true);
  message.textContent = "Detecting your location...";

  try {
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        timeout: 15000,
        maximumAge: 60000
      });
    });

    message.textContent = "Loading local weather...";

    const weather = await fetchWeather(
      position.coords.latitude,
      position.coords.longitude
    );

    displayWeather("📍 My Location", weather);
    message.textContent = "";
  } catch (error) {
    if (error.code === 1) {
      message.textContent = "Location permission denied.";
    } else if (error.code === 2) {
      message.textContent = "Location unavailable.";
    } else if (error.code === 3) {
      message.textContent = "Location request timed out.";
    } else {
      message.textContent = error.message || "Location failed.";
    }
  } finally {
    setLoading(false);
  }
});

// Calendar, hour aur Today controls
dateInput.addEventListener("change", renderSelectedDate);

hourSelect.addEventListener("change", renderHourDetail);

todayBtn.addEventListener("click", () => {
  if (!weatherData) return;

  dateInput.value = weatherData.daily.time[0];
  renderSelectedDate();
});

// Page open hote hi default city search
input.value = "Delhi";
form.requestSubmit();