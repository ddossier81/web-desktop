const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const REVERSE_GEOCODE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client'
const REFRESH_INTERVAL_MS = 5 * 60 * 1000
const GEOLOCATION_TIMEOUT_MS = 8000

/** WMO weather interpretation codes, as used by Open-Meteo: [icon, description]. */
const WEATHER_CODES = {
  0: ['☀️', 'Clear sky'],
  1: ['🌤️', 'Mainly clear'],
  2: ['⛅', 'Partly cloudy'],
  3: ['☁️', 'Overcast'],
  45: ['🌫️', 'Fog'],
  48: ['🌫️', 'Rime fog'],
  51: ['🌦️', 'Light drizzle'],
  53: ['🌦️', 'Drizzle'],
  55: ['🌦️', 'Dense drizzle'],
  56: ['🌧️', 'Freezing drizzle'],
  57: ['🌧️', 'Dense freezing drizzle'],
  61: ['🌧️', 'Light rain'],
  63: ['🌧️', 'Rain'],
  65: ['🌧️', 'Heavy rain'],
  66: ['🌧️', 'Freezing rain'],
  67: ['🌧️', 'Heavy freezing rain'],
  71: ['🌨️', 'Light snow'],
  73: ['🌨️', 'Snow'],
  75: ['❄️', 'Heavy snow'],
  77: ['🌨️', 'Snow grains'],
  80: ['🌦️', 'Light showers'],
  81: ['🌧️', 'Showers'],
  82: ['⛈️', 'Violent showers'],
  85: ['🌨️', 'Snow showers'],
  86: ['🌨️', 'Heavy snow showers'],
  95: ['⛈️', 'Thunderstorm'],
  96: ['⛈️', 'Thunderstorm with hail'],
  99: ['⛈️', 'Thunderstorm with heavy hail']
}

let weatherWidget
let weatherBody
let isExpanded = false
let hasLoadedWeather = false

/**
 * Creates the weather widget and attaches it to the desktop.
 * @param {Element} desktop - The desktop element that should contain the widget.
 */
export function initWeatherWidget (desktop) {
  if (weatherWidget) {
    return
  }

  weatherWidget = document.createElement('aside')
  weatherWidget.classList.add('weather-widget')
  weatherWidget.classList.add('weather-widget-collapsed')

  const header = document.createElement('div')
  header.classList.add('weather-widget-header')
  weatherWidget.appendChild(header)

  const titleArea = document.createElement('div')
  titleArea.classList.add('weather-widget-title-area')
  header.appendChild(titleArea)

  const title = document.createElement('p')
  title.classList.add('weather-widget-title')
  title.textContent = 'Weather'
  titleArea.appendChild(title)

  const subtitle = document.createElement('p')
  subtitle.classList.add('weather-widget-subtitle')
  subtitle.textContent = 'Click to expand'
  titleArea.appendChild(subtitle)

  const toggleButton = document.createElement('button')
  toggleButton.classList.add('weather-widget-toggle')
  toggleButton.type = 'button'
  toggleButton.textContent = '›'
  toggleButton.setAttribute('aria-label', 'Expand weather widget')
  header.appendChild(toggleButton)

  weatherBody = document.createElement('div')
  weatherBody.classList.add('weather-widget-body')
  weatherWidget.appendChild(weatherBody)

  weatherWidget.addEventListener('click', () => {
    toggleWeatherWidget(desktop)
  })

  toggleButton.addEventListener('click', (event) => {
    event.stopPropagation()
    toggleWeatherWidget(desktop)
  })

  desktop.appendChild(weatherWidget)
  renderLoadingWeather()

  if (!hasLoadedWeather) {
    hasLoadedWeather = true
    updateWeather()
    setInterval(updateWeather, REFRESH_INTERVAL_MS)
  }
}

/**
 * Expands or collapses the weather widget.
 * @param {Element} desktop - The desktop element that should contain the widget.
 */
export function toggleWeatherWidget (desktop) {
  initWeatherWidget(desktop)

  isExpanded = !isExpanded

  weatherWidget.classList.toggle('weather-widget-expanded', isExpanded)
  weatherWidget.classList.toggle('weather-widget-collapsed', !isExpanded)

  const toggleButton = weatherWidget.querySelector('.weather-widget-toggle')
  const subtitle = weatherWidget.querySelector('.weather-widget-subtitle')

  toggleButton.textContent = isExpanded ? '‹' : '›'
  toggleButton.setAttribute(
    'aria-label',
    isExpanded ? 'Collapse weather widget' : 'Expand weather widget'
  )

  subtitle.textContent = isExpanded ? 'Detailed view' : 'Click to expand'
}

/**
 * Shows a loading message while weather data is fetched.
 */
function renderLoadingWeather () {
  weatherBody.innerHTML = ''

  const loadingText = document.createElement('p')
  loadingText.classList.add('weather-widget-status')
  loadingText.textContent = 'Loading weather...'
  weatherBody.appendChild(loadingText)
}

/**
 * Shows an error message and a retry button if weather data cannot be loaded.
 */
function renderWeatherError () {
  weatherBody.innerHTML = ''

  const errorText = document.createElement('p')
  errorText.classList.add('weather-widget-status')
  errorText.textContent = 'Weather unavailable. Allow location access and try again.'
  weatherBody.appendChild(errorText)

  const retryButton = document.createElement('button')
  retryButton.type = 'button'
  retryButton.classList.add('weather-widget-retry')
  retryButton.textContent = 'Try again'
  retryButton.addEventListener('click', (event) => {
    // The widget itself toggles on click; retrying should not collapse it.
    event.stopPropagation()
    renderLoadingWeather()
    updateWeather()
  })
  weatherBody.appendChild(retryButton)
}

/**
 * Updates the weather widget using the browser location.
 */
function updateWeather () {
  if (!('geolocation' in navigator)) {
    renderWeatherError()
    return
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const weatherData = await fetchWeatherData(position.coords.latitude, position.coords.longitude)
        renderWeather(weatherData)
      } catch (error) {
        console.error(error)
        renderWeatherError()
      }
    },
    () => {
      renderWeatherError()
    },
    { timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: REFRESH_INTERVAL_MS }
  )
}

/**
 * Fetches the current weather from Open-Meteo and the place name from
 * BigDataCloud. Both services are free and need no API key.
 * @param {number} latitude - The user's latitude.
 * @param {number} longitude - The user's longitude.
 * @returns {Promise<object>} The weather values shown by the widget.
 */
async function fetchWeatherData (latitude, longitude) {
  const forecastUrl = new URL(FORECAST_URL)
  forecastUrl.search = new URLSearchParams({
    latitude,
    longitude,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,surface_pressure,wind_speed_10m,weather_code',
    daily: 'sunrise,sunset',
    wind_speed_unit: 'ms',
    timezone: 'auto',
    forecast_days: 1
  })

  const [forecast, place] = await Promise.all([
    fetchJson(forecastUrl),
    fetchPlaceName(latitude, longitude)
  ])
  const [icon, description] = WEATHER_CODES[forecast.current.weather_code] ?? ['🌡️', 'Unknown conditions']

  return {
    place,
    icon,
    description,
    temperature: Math.round(forecast.current.temperature_2m),
    feelsLike: Math.round(forecast.current.apparent_temperature),
    humidity: forecast.current.relative_humidity_2m,
    pressure: Math.round(forecast.current.surface_pressure),
    windSpeed: Math.round(forecast.current.wind_speed_10m),
    sunrise: forecast.daily.sunrise[0].slice(-5),
    sunset: forecast.daily.sunset[0].slice(-5)
  }
}

/**
 * Looks up a readable name for a position. The weather is still useful
 * without it, so failures fall back to a generic label.
 * @param {number} latitude - The user's latitude.
 * @param {number} longitude - The user's longitude.
 * @returns {Promise<string>} For example "Stockholm, SE".
 */
async function fetchPlaceName (latitude, longitude) {
  try {
    const placeUrl = new URL(REVERSE_GEOCODE_URL)
    placeUrl.search = new URLSearchParams({ latitude, longitude, localityLanguage: 'en' })

    const place = await fetchJson(placeUrl)
    const name = place.city || place.locality

    return name ? `${name}, ${place.countryCode}` : 'Your location'
  } catch {
    return 'Your location'
  }
}

/**
 * Fetches JSON and treats HTTP errors as failures.
 * @param {URL} url - The address to fetch.
 * @returns {Promise<object>} The parsed response body.
 */
async function fetchJson (url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Request to ${url.hostname} failed with status ${response.status}`)
  }

  return response.json()
}

/**
 * Renders current weather data in collapsed and expanded widget sections.
 * @param {object} weather - The values returned by fetchWeatherData.
 */
function renderWeather (weather) {
  weatherBody.innerHTML = ''

  const summary = document.createElement('div')
  summary.classList.add('weather-widget-summary')
  weatherBody.appendChild(summary)

  const weatherImageDiv = document.createElement('div')
  weatherImageDiv.classList.add('weather-widget-icon')
  weatherImageDiv.textContent = weather.icon
  summary.appendChild(weatherImageDiv)

  const summaryText = document.createElement('div')
  summaryText.classList.add('weather-widget-summary-text')
  summary.appendChild(summaryText)

  const location = document.createElement('h2')
  location.textContent = weather.place
  summaryText.appendChild(location)

  const temperatureText = document.createElement('p')
  temperatureText.classList.add('weather-widget-temperature')
  temperatureText.textContent = `${weather.temperature}°C`
  summaryText.appendChild(temperatureText)

  const weatherDescText = document.createElement('p')
  weatherDescText.classList.add('weather-widget-description')
  weatherDescText.textContent = weather.description
  summaryText.appendChild(weatherDescText)

  const details = document.createElement('div')
  details.classList.add('weather-widget-details')
  weatherBody.appendChild(details)

  addWeatherDetail(details, 'Feels like', `${weather.feelsLike}°C`)
  addWeatherDetail(details, 'Humidity', `${weather.humidity}%`)
  addWeatherDetail(details, 'Pressure', `${weather.pressure} hPa`)
  addWeatherDetail(details, 'Wind', `${weather.windSpeed} m/s`)
  addWeatherDetail(details, 'Sunrise', weather.sunrise)
  addWeatherDetail(details, 'Sunset', weather.sunset)
}

/**
 * Adds one weather detail row to the details section.
 * @param {Element} details - The details container.
 * @param {string} label - The label for the weather value.
 * @param {string} value - The weather value.
 */
function addWeatherDetail (details, label, value) {
  const detail = document.createElement('div')
  detail.classList.add('weather-widget-detail')
  details.appendChild(detail)

  const detailLabel = document.createElement('span')
  detailLabel.textContent = label
  detail.appendChild(detailLabel)

  const detailValue = document.createElement('strong')
  detailValue.textContent = value
  detail.appendChild(detailValue)
}
