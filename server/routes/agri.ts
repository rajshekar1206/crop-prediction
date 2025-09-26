import type { RequestHandler } from "express";

const SOILGRIDS_BASE = "https://rest.isric.org/soilgrids/v2.0/properties/query";
const OPEN_METEO_BASE = "https://api.open-meteo.com/v1/forecast";

async function jsonSafe(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function extractSoilValue(layer: any): number | null {
  try {
    const depths = layer?.depths || layer?.soilDepths || [];
    const d0 = depths[0];
    const values = d0?.values || {};
    const val =
      values?.mean ?? values?.Mean ?? values?.median ?? values?.Median ?? null;
    return typeof val === "number" ? val : null;
  } catch {
    return null;
  }
}

export const getSoil: RequestHandler = async (req, res) => {
  try {
    const lat = parseFloat(String(req.query.lat));
    const lon = parseFloat(String(req.query.lon));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: "lat/lon required" });
      return;
    }
    const url = new URL(SOILGRIDS_BASE);
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lon));
    ["phh2o", "soc", "cec", "sand", "silt", "clay"].forEach((p) =>
      url.searchParams.append("property", p),
    );
    url.searchParams.set("depth", "0-5cm");
    url.searchParams.set("value", "mean");

    const upstream = await fetch(url.toString());
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      res
        .status(502)
        .json({ error: "SoilGrids error", status: upstream.status, detail });
      return;
    }
    const data: any = await upstream.json();
    const props = data?.properties || {};

    const get = (key: string) => {
      try {
        const layers = props[key]?.layers || [];
        return layers.length ? extractSoilValue(layers[0]) : null;
      } catch {
        return null;
      }
    };

    const result = {
      ph: get("phh2o"),
      organicCarbon_gkg: get("soc"),
      cec_cmolkg: get("cec"),
      texture_pct: {
        sand: get("sand"),
        silt: get("silt"),
        clay: get("clay"),
      },
    };

    res.json({ lat, lon, soil: result, raw: props });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch soil data" });
  }
};

export const getWeather: RequestHandler = async (req, res) => {
  try {
    const lat = parseFloat(String(req.query.lat));
    const lon = parseFloat(String(req.query.lon));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: "lat/lon required" });
      return;
    }

    const url = new URL(OPEN_METEO_BASE);
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set(
      "daily",
      "temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max",
    );
    url.searchParams.set(
      "hourly",
      "soil_moisture_0_to_7cm,soil_moisture_7_to_28cm",
    );
    url.searchParams.set("forecast_days", "10");
    url.searchParams.set("timezone", "auto");

    const upstream = await fetch(url.toString());
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      res
        .status(502)
        .json({ error: "Weather error", status: upstream.status, detail });
      return;
    }
    const data: any = await upstream.json();

    res.json({ lat, lon, weather: data });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch weather" });
  }
};

export const getInsights: RequestHandler = async (req, res) => {
  try {
    const lat = parseFloat(String(req.query.lat));
    const lon = parseFloat(String(req.query.lon));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: "lat/lon required" });
      return;
    }

    const [soilRes, weatherRes] = await Promise.all([
      fetch(
        `${req.protocol}://${req.get("host")}/api/agri/soil?lat=${lat}&lon=${lon}`,
      ),
      fetch(
        `${req.protocol}://${req.get("host")}/api/agri/weather?lat=${lat}&lon=${lon}`,
      ),
    ]);

    const soil = soilRes.ok ? await soilRes.json() : null;
    const weather = weatherRes.ok ? await weatherRes.json() : null;

    res.json({ lat, lon, soil, weather });
  } catch (e) {
    res.status(500).json({ error: "Failed to build insights" });
  }
};
