import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleChat } from "./routes/chat";
import { handleDetectLang } from "./routes/detect-lang";
import { handleTranslate } from "./routes/translate";
import { handleTTS } from "./routes/tts";
import { getSoil, getWeather, getInsights } from "./routes/agri";
import { uploadImage, analyzeImage } from "./routes/analyze-image";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  app.post("/api/chat", handleChat);
  app.post("/api/detect-lang", handleDetectLang);
  app.post("/api/translate", handleTranslate);

  // Image analysis (multipart/form-data)
  app.post("/api/analyze-image", uploadImage, analyzeImage);

  // TTS proxy (GET or POST)
  app.get("/api/tts", handleTTS);
  app.post("/api/tts", handleTTS);

  // Agriculture data endpoints
  app.get("/api/agri/soil", getSoil);
  app.get("/api/agri/weather", getWeather);
  app.get("/api/agri/insights", getInsights);

  return app;
}
