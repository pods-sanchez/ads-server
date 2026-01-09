import { Router } from "express";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const adsRouter = Router();

// Path al archivo de datos (en el proyecto horizontal)
const ADS_DATA_PATH = join(
  __dirname,
  "../../../horizontal/src/data/ads.json"
);

// Cache en memoria
let adsCache: any = null;
let cacheTimestamp: number = 0;
const CACHE_TTL = 60 * 1000; // 1 minuto

function loadAdsData() {
  const now = Date.now();

  // Usar cache si es válido
  if (adsCache && now - cacheTimestamp < CACHE_TTL) {
    return adsCache;
  }

  try {
    if (!existsSync(ADS_DATA_PATH)) {
      throw new Error(`Ads data file not found: ${ADS_DATA_PATH}`);
    }

    const data = readFileSync(ADS_DATA_PATH, "utf-8");
    adsCache = JSON.parse(data);
    cacheTimestamp = now;
    return adsCache;
  } catch (error) {
    console.error("Error loading ads data:", error);
    throw error;
  }
}

// GET /api/ads - Todos los datos
adsRouter.get("/", (req, res) => {
  try {
    const data = loadAdsData();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: "Failed to load ads data",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// GET /api/ads/slides - Solo slides
adsRouter.get("/slides", (req, res) => {
  try {
    const data = loadAdsData();
    res.json(data.slides);
  } catch (error) {
    res.status(500).json({ error: "Failed to load slides" });
  }
});

// GET /api/ads/routines - Solo rutinas
adsRouter.get("/routines", (req, res) => {
  try {
    const data = loadAdsData();
    res.json(data.routines);
  } catch (error) {
    res.status(500).json({ error: "Failed to load routines" });
  }
});

// GET /api/ads/config - Solo configuración
adsRouter.get("/config", (req, res) => {
  try {
    const data = loadAdsData();
    res.json(data.config);
  } catch (error) {
    res.status(500).json({ error: "Failed to load config" });
  }
});

// GET /api/ads/slide/:id - Slide específico
adsRouter.get("/slide/:id", (req, res) => {
  try {
    const data = loadAdsData();
    const slide = data.slides.find((s: any) => s.id === req.params.id);

    if (!slide) {
      return res.status(404).json({ error: "Slide not found" });
    }

    res.json(slide);
  } catch (error) {
    res.status(500).json({ error: "Failed to load slide" });
  }
});

// POST /api/ads/reload - Forzar recarga del cache
adsRouter.post("/reload", (req, res) => {
  adsCache = null;
  cacheTimestamp = 0;

  try {
    const data = loadAdsData();
    res.json({
      success: true,
      message: "Cache reloaded",
      slidesCount: data.slides.length,
      routinesCount: data.routines.length,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to reload cache" });
  }
});
