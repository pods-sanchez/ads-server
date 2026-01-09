import { Router } from "express";
import { WeatherService } from "../services/weather.js";

export const weatherRouter = Router();

const weatherService = new WeatherService();

// GET /api/weather - Clima actual de Mar del Plata
weatherRouter.get("/", async (req, res) => {
  try {
    const weather = await weatherService.getWeather();
    res.json(weather);
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch weather",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// GET /api/weather/rain - Solo información de lluvia
weatherRouter.get("/rain", async (req, res) => {
  try {
    const weather = await weatherService.getWeather();
    res.json({
      isRaining: weather.isRaining,
      intensity: weather.rainIntensity,
      windAngle: weather.windAngle,
      description: weather.weatherDescription,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch rain data" });
  }
});

// GET /api/weather/status - Estado del servicio
weatherRouter.get("/status", (req, res) => {
  const status = weatherService.getStatus();
  res.json(status);
});
