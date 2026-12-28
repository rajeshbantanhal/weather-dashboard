
const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const searchBtn = document.getElementById("search-btn");
const status = document.getElementById("status");
const weatherCard = document.getElementById("current-weather");
const forecastSection = document.getElementById("forecast-section");
const forecast = document.getElementById("forecast");

const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

function getWeatherInfo(code) {
    if (code === 0) return { text: "Clear Sky", icon: "☀️" };
    if (code <= 2) return { text: "Partly Cloudy", icon: "🌤️" };
    if (code === 3) return { text: "Cloudy", icon: "☁️" };
    if (code <= 48) return { text: "Foggy", icon: "🌫️" };
    if (code <= 57) return { text: "Drizzle", icon: "🌦️" };
    if (code <= 67) return { text: "Rain", icon: "🌧️" };
    if (code <= 77) return { text: "Snow", icon: "❄️" };
    if (code <= 82) return { text: "Rain Showers", icon: "🌧️" };
    if (code <= 86) return { text: "Snow Showers", icon: "🌨️" };
    return { text: "Thunderstorm", icon: "⛈️" };
}

async function findCity(name) {
    const url = `${GEO_API}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("City search service is unavailable.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Try another city.");
    }

    return data.results[0];
}

async function getWeather(lat, lon) {
    const url = `${WEATHER_API}?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
        `&forecast_days=5&timezone=auto`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not load weather data.");
    }

    return response.json();
}

function formatDate(date) {
    return new Date(date + "T12:00:00").toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short"
    });
}

function displayWeather(city, data) {
    const info = getWeatherInfo(data.current.weather_code);

    document.getElementById("city-name").textContent =
        `${city.name}, ${city.country || ""}`;

    document.getElementById("date").textContent =
        formatDate(data.current.time.split("T")[0]);

    document.getElementById("weather-icon").textContent = info.icon;

    document.getElementById("temperature").textContent =
        `${Math.round(data.current.temperature_2m)}°C`;

    document.getElementById("condition").textContent = info.text;

    document.getElementById("humidity").textContent =
        `${data.current.relative_humidity_2m}%`;

    document.getElementById("wind-speed").textContent =
        `${Math.round(data.current.wind_speed_10m)} km/h`;

    forecast.replaceChildren();

    data.daily.time.forEach((day, index) => {
        const weather = getWeatherInfo(data.daily.weather_code[index]);

        const card = document.createElement("div");
        card.className = "forecast-card";

        const heading = document.createElement("h3");
        heading.textContent = formatDate(day);

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = weather.icon;

        const condition = document.createElement("p");
        condition.textContent = weather.text;

        const temperature = document.createElement("p");
        temperature.textContent =
            `H: ${Math.round(data.daily.temperature_2m_max[index])}° / ` +
            `L: ${Math.round(data.daily.temperature_2m_min[index])}°`;

        card.append(heading, icon, condition, temperature);
        forecast.appendChild(card);
    });

    weatherCard.hidden = false;
    forecastSection.hidden = false;
}

async function searchWeather(name) {
    if (!name) {
        status.textContent = "Please enter a city name.";
        return;
    }

    status.textContent = "Loading weather...";
    searchBtn.disabled = true;
    weatherCard.hidden = true;
    forecastSection.hidden = true;

    try {
        const city = await findCity(name);
        const data = await getWeather(city.latitude, city.longitude);

        displayWeather(city, data);
        status.textContent = "Weather updated successfully!";

        try {
            localStorage.setItem("lastCity", name);
        } catch (error) {
            console.log("City could not be saved.");
        }

    } catch (error) {
        status.textContent = error instanceof TypeError
            ? "Network problem. Check your internet connection."
            : error.message;
    } finally {
        searchBtn.disabled = false;
    }
}

form.addEventListener("submit", function(event) {
    event.preventDefault();
    searchWeather(cityInput.value.trim());
});

try {
    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {
        cityInput.value = lastCity;
        searchWeather(lastCity);
    }
} catch (error) {
    console.log("Local storage is unavailable.");
}
