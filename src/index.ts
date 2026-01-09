import express from "express";
import cors from "cors";
import { adsRouter } from "./routes/ads.js";
import { weatherRouter } from "./routes/weather.js";

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/ads", adsRouter);
app.use("/api/weather", weatherRouter);

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║  Ads Server running on port ${PORT}          ║
║                                           ║
║  Endpoints:                               ║
║  - GET  /api/ads          (all ads data)  ║
║  - GET  /api/ads/slides   (slides only)   ║
║  - GET  /api/ads/routines (routines only) ║
║  - GET  /api/weather      (Mar del Plata) ║
║  - GET  /health           (health check)  ║
╚═══════════════════════════════════════════╝
  `);
});
