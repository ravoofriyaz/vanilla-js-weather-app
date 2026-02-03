const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const errorToast = document.getElementById('error-toast');

// UI Elements
const cityNameEl = document.getElementById('city-name');
const dateTextEl = document.getElementById('date-text');
const tempEl = document.getElementById('temperature');
const pDescEl = document.getElementById('weather-desc');
const mainIconEl = document.getElementById('main-icon');
const windEl = document.getElementById('wind-speed');
const humidityEl = document.getElementById('humidity');
const visEl = document.getElementById('visibility');
const pressEl = document.getElementById('pressure');
const forecastStrip = document.getElementById('forecast-strip');

// Event Listeners
searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});

// WMO Codes Mapping (Enhanced for v2)
const weatherMap = {
    0: { label: 'Clear Sky', icon: 'fa-sun' },
    1: { label: 'Mainly Clear', icon: 'fa-cloud-sun' },
    2: { label: 'Partly Cloudy', icon: 'fa-cloud-sun' },
    3: { label: 'Overcast', icon: 'fa-cloud' },
    45: { label: 'Fog', icon: 'fa-smog' },
    48: { label: 'Rime Fog', icon: 'fa-smog' },
    51: { label: 'Light Drizzle', icon: 'fa-cloud-rain' },
    53: { label: 'Drizzle', icon: 'fa-cloud-rain' },
    55: { label: 'Heavy Drizzle', icon: 'fa-cloud-showers-heavy' },
    61: { label: 'Light Rain', icon: 'fa-cloud-rain' },
    63: { label: 'Rain', icon: 'fa-cloud-showers-heavy' },
    65: { label: 'Heavy Rain', icon: 'fa-cloud-showers-water' },
    71: { label: 'Light Snow', icon: 'fa-snowflake' },
    73: { label: 'Snow', icon: 'fa-snowflake' },
    75: { label: 'Heavy Snow', icon: 'fa-snowflake' },
    80: { label: 'Rain Showers', icon: 'fa-cloud-rain' },
    95: { label: 'Thunderstrom', icon: 'fa-bolt' },
    96: { label: 'Storm & Hail', icon: 'fa-bolt' },
    99: { label: 'Heavy Hail Storm', icon: 'fa-bolt' }
};

function getIcon(code) {
    return weatherMap[code] ? weatherMap[code].icon : 'fa-cloud';
}

function getLabel(code) {
    return weatherMap[code] ? weatherMap[code].label : 'Unknown';
}

async function handleSearch() {
    const city = cityInput.value.trim();
    if (!city) return;

    errorToast.classList.add('hidden');

    // Tiny UI feedback
    searchBtn.querySelector('i').classList.add('fa-spin');

    try {
        const coords = await getCoordinates(city);
        if (!coords) throw new Error('City not found');

        // Update Name immediately
        cityNameEl.textContent = `${coords.name}, ${coords.country || ''}`;

        // Fetch Weather
        await getWeather(coords.latitude, coords.longitude);
        updateDate();

    } catch (e) {
        console.error(e);
        showError();
    } finally {
        searchBtn.querySelector('i').classList.remove('fa-spin');
    }
}

async function getCoordinates(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const res = await fetch(url);
    const data = await res.json();
    return data.results ? data.results[0] : null;
}

async function getWeather(lat, lon) {
    // Current + Hourly (Temperature, WeatherCode)
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,surface_pressure,is_day&hourly=temperature_2m,weather_code,visibility&timezone=auto&forecast_days=2`;

    const res = await fetch(url);
    const data = await res.json();

    updateCurrentUI(data.current, data.hourly); // Passing hourly for current visibility approx
    updateForecastUI(data.hourly);
}

function updateCurrentUI(current, hourly) {
    // Temp
    tempEl.textContent = Math.round(current.temperature_2m);

    // Description & Icon
    const code = current.weather_code;
    pDescEl.textContent = getLabel(code);
    mainIconEl.className = `fa-solid ${getIcon(code)}`;

    // Details
    windEl.textContent = `${current.wind_speed_10m} km/h`;
    humidityEl.textContent = `${current.relative_humidity_2m}%`;
    pressEl.textContent = `${Math.round(current.surface_pressure)} hPa`;

    // Approx Visibility from current hour
    const hourIndex = new Date().getHours();
    const vis = hourly.visibility[hourIndex] ? hourly.visibility[hourIndex] / 1000 : 10;
    visEl.textContent = `${vis.toFixed(1)} km`;
}

function updateForecastUI(hourly) {
    forecastStrip.innerHTML = ''; // Clear loaders

    const currentHour = new Date().getHours();
    const limit = 5; // Show next 5 hours

    for (let i = 1; i <= limit; i++) {
        const index = currentHour + i;
        if (index >= hourly.time.length) break;

        const timeStr = hourly.time[index]; // ISO String
        const dateObj = new Date(timeStr);
        const hours = dateObj.getHours().toString().padStart(2, '0') + ':00';

        const temp = Math.round(hourly.temperature_2m[index]);
        const code = hourly.weather_code[index];
        const icon = getIcon(code);

        const item = document.createElement('div');
        item.className = 'forecast-item';
        item.innerHTML = `
            <span class="forecast-time">${hours}</span>
            <i class="fa-solid ${icon} forecast-icon"></i>
            <span class="forecast-temp">${temp}°</span>
        `;

        forecastStrip.appendChild(item);
    }
}

function updateDate() {
    const now = new Date();
    dateTextEl.textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
}

function showError() {
    errorToast.classList.remove('hidden');
    setTimeout(() => errorToast.classList.add('hidden'), 3000);
}

// Initial fetch disabled. User must search.
// handleSearch(); 

