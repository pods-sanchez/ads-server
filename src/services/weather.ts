/**
 * Weather Service con cache
 *
 * Consulta Open-Meteo y cachea los resultados para evitar rate limiting.
 */

// Mar del Plata coordinates
const MAR_DEL_PLATA = {
  lat: -38.0023,
  lon: -57.5575,
};

// Weather codes que indican lluvia
const RAIN_CODES = [
  51, 53, 55, // Drizzle
  56, 57, // Freezing Drizzle
  61, 63, 65, // Rain
  66, 67, // Freezing Rain
  80, 81, 82, // Rain showers
  95, 96, 99, // Thunderstorm
];

const WEATHER_DESCRIPTIONS: Record<number, string> = {
  0: "Despejado",
  1: "Principalmente despejado",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Niebla",
  48: "Niebla con escarcha",
  51: "Llovizna ligera",
  53: "Llovizna moderada",
  55: "Llovizna intensa",
  56: "Llovizna helada ligera",
  57: "Llovizna helada intensa",
  61: "Lluvia ligera",
  63: "Lluvia moderada",
  65: "Lluvia intensa",
  66: "Lluvia helada ligera",
  67: "Lluvia helada intensa",
  71: "Nevada ligera",
  73: "Nevada moderada",
  75: "Nevada intensa",
  77: "Granizo",
  80: "Chubascos ligeros",
  81: "Chubascos moderados",
  82: "Chubascos intensos",
  85: "Nevadas ligeras",
  86: "Nevadas intensas",
  95: "Tormenta",
  96: "Tormenta con granizo ligero",
  99: "Tormenta con granizo intenso",
};

export interface WeatherData {
  isRaining: boolean;
  temperature: number;
  humidity: number;
  weatherCode: number;
  weatherDescription: string;
  windSpeed: number;
  rainIntensity: number;
  windAngle: number;
  lastUpdated: string;
  cached: boolean;
}

export class WeatherService {
  private cache: WeatherData | null = null;
  private cacheTimestamp: number = 0;
  private readonly CACHE_TTL = 10 * 60 * 1000; // 10 minutos
  private requestCount: number = 0;
  private lastRequestTime: number = 0;

  async getWeather(): Promise<WeatherData> {
    const now = Date.now();

    // Usar cache si es válido
    if (this.cache && now - this.cacheTimestamp < this.CACHE_TTL) {
      return { ...this.cache, cached: true };
    }

    try {
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", MAR_DEL_PLATA.lat.toString());
      url.searchParams.set("longitude", MAR_DEL_PLATA.lon.toString());
      url.searchParams.set(
        "current",
        "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m"
      );
      url.searchParams.set("timezone", "America/Argentina/Buenos_Aires");

      const response = await fetch(url.toString());

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      const current = data.current;
      const weatherCode = current.weather_code;

      const weather: WeatherData = {
        isRaining: RAIN_CODES.includes(weatherCode),
        temperature: Math.round(current.temperature_2m),
        humidity: current.relative_humidity_2m,
        weatherCode,
        weatherDescription:
          WEATHER_DESCRIPTIONS[weatherCode] || "Desconocido",
        windSpeed: current.wind_speed_10m,
        rainIntensity: this.getRainIntensity(weatherCode),
        windAngle: this.getWindAngle(current.wind_speed_10m),
        lastUpdated: new Date().toISOString(),
        cached: false,
      };

      // Actualizar cache
      this.cache = weather;
      this.cacheTimestamp = now;
      this.requestCount++;
      this.lastRequestTime = now;

      return weather;
    } catch (error) {
      console.error("Error fetching weather:", error);

      // Si hay cache expirado, usarlo como fallback
      if (this.cache) {
        return { ...this.cache, cached: true };
      }

      // Fallback data
      return {
        isRaining: false,
        temperature: 20,
        humidity: 50,
        weatherCode: 0,
        weatherDescription: "No disponible",
        windSpeed: 0,
        rainIntensity: 0,
        windAngle: 0,
        lastUpdated: new Date().toISOString(),
        cached: false,
      };
    }
  }

  getStatus() {
    return {
      hasCachedData: this.cache !== null,
      cacheAge: this.cache
        ? Math.round((Date.now() - this.cacheTimestamp) / 1000)
        : null,
      cacheTTL: this.CACHE_TTL / 1000,
      totalRequests: this.requestCount,
      lastRequest: this.lastRequestTime
        ? new Date(this.lastRequestTime).toISOString()
        : null,
    };
  }

  private getRainIntensity(weatherCode: number): number {
    if ([51, 56, 61, 66, 80].includes(weatherCode)) return 30;
    if ([53, 57, 63, 67, 81, 95].includes(weatherCode)) return 60;
    if ([55, 65, 82, 96, 99].includes(weatherCode)) return 90;
    return 0;
  }

  private getWindAngle(windSpeed: number): number {
    return Math.min(windSpeed / 2, 20);
  }
}
