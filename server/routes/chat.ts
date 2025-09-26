import type { RequestHandler } from "express";

const GEMINI_MODELS = [
  "gemini-1.5-flash-latest",
  "gemini-1.5-flash",
  "gemini-1.5-flash-001",
  "gemini-1.5-flash-8b-latest",
  "gemini-1.0-pro-latest",
  "gemini-pro",
];

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

function cropAdvisorFallback(
  prompt: string,
  context: string | undefined,
): string | null {
  if (!context || !context.includes("[DATA]")) return null;
  const getNum = (label: string): number | null => {
    const re = new RegExp(label + "=([0-9.]+)");
    const m = context.match(re);
    return m ? parseFloat(m[1]) : null;
  };
  const ph = getNum("pH");
  const oc = getNum("OC");
  const cec = getNum("CEC");
  const pAvg = getNum("avg precip");
  const tmax = getNum("avg Tmax");
  const tmin = getNum("avg Tmin");
  let texture = "mixed";
  const txMatch = context.match(
    /Texture:\s*sand=([0-9?.]+)%,\s*silt=([0-9?.]+)%,\s*clay=([0-9?.]+)%/i,
  );
  if (txMatch) {
    const sand = parseFloat(txMatch[1]);
    const clay = parseFloat(txMatch[3]);
    if (Number.isFinite(sand) && sand > 55) texture = "sandy";
    else if (Number.isFinite(clay) && clay > 35) texture = "clayey";
    else texture = "loam";
  }
  const warm = (tmax ?? 30) >= 28;
  const cool = (tmin ?? 15) <= 15;
  const wet = (pAvg ?? 2) >= 5;
  const dry = (pAvg ?? 2) < 2;
  const nearNeutral = ph != null && ph >= 6.0 && ph <= 7.8;
  const alkaline = ph != null && ph > 7.8;
  const acidic = ph != null && ph < 6.0;

  type Option = {
    crop: string;
    reason: string;
    water: "low" | "medium" | "high";
    season: string;
    family: string;
  };
  const options: Option[] = [];

  const push = (o: Option) => options.push(o);
  if (wet && warm && !acidic)
    push({
      crop: "Rice (Paddy)",
      family: "Poaceae",
      water: "high",
      season: "Kharif",
      reason: "High rainfall and warm temps suit rice; flooded fields ok.",
    });
  if (dry && warm)
    push({
      crop: "Sorghum (Jowar)",
      family: "Poaceae",
      water: "low",
      season: "Kharif/Rabi (dryland)",
      reason: "Drought‑tolerant C4 cereal; fits low rainfall.",
    });
  if (dry && warm && nearNeutral && texture !== "clayey")
    push({
      crop: "Pearl Millet (Bajra)",
      family: "Poaceae",
      water: "low",
      season: "Kharif",
      reason: "Performs on sandy/loam soils with low water.",
    });
  if (nearNeutral && !wet)
    push({
      crop: "Chickpea (Gram)",
      family: "Fabaceae",
      water: "low",
      season: "Rabi",
      reason: "Legume improves soil N; low water need.",
    });
  if (nearNeutral && warm && texture === "sandy")
    push({
      crop: "Groundnut (Peanut)",
      family: "Fabaceae",
      water: "medium",
      season: "Kharif/Rabi",
      reason: "Prefers sandy loam; warm climate.",
    });
  if (cool && nearNeutral)
    push({
      crop: "Wheat",
      family: "Poaceae",
      water: "medium",
      season: "Rabi",
      reason: "Cool season cereal; neutral pH best.",
    });
  if (warm && nearNeutral && !dry)
    push({
      crop: "Maize",
      family: "Poaceae",
      water: "medium",
      season: "Kharif/Rabi",
      reason: "Wide adaptability; needs moderate water.",
    });
  if (warm && (nearNeutral || alkaline))
    push({
      crop: "Cotton",
      family: "Malvaceae",
      water: "medium",
      season: "Kharif",
      reason: "Warm temps and neutral‑alkaline soils suit cotton.",
    });
  if (acidic)
    push({
      crop: "Potato",
      family: "Solanaceae",
      water: "medium",
      season: "Rabi/hills Kharif",
      reason: "Tolerates slightly acidic soils.",
    });

  const unique: Record<string, Option> = {};
  for (const o of options) unique[o.crop] = unique[o.crop] || o;
  const uniqList = Object.values(unique);
  if (!uniqList.length)
    uniqList.push({
      crop: "Maize",
      family: "Poaceae",
      water: "medium",
      season: "Kharif/Rabi",
      reason: "Robust across conditions.",
    });

  const top = uniqList.slice(0, 3);

  const sustainScore = (o: Option) => {
    let s = 70;
    if (o.family === "Fabaceae") s += 15;
    if (o.water === "high" && dry) s -= 20;
    if (o.water === "low" && dry) s += 10;
    if (oc != null && oc < 10) s -= 5;
    if (cec != null && cec > 30) s += 5;
    return Math.max(40, Math.min(95, s));
  };

  const opsPlan = (o: Option) =>
    `Sowing: proper field prep; seed rate per local guide; spacing typical for ${o.crop}. Basal fertilizer: NPK 20:20:0 at sowing; topdress N in 2 splits. Irrigation: ${o.water === "low" ? "only at establishment/critical stages" : o.water === "medium" ? "every 7–10 days if no rain" : "keep field moist/pooled water"}. Pest watch: monitor regional advisories.`;

  const lines = [
    "Top 3 crop options (ranked):",
    ...top.map(
      (o, i) =>
        `${i + 1}. ${o.crop} – ${o.reason} (Water: ${o.water}, Season: ${o.season}). Sustainability: ${sustainScore(o)} / 100.`,
    ),
    "",
    "Sowing window & field operations:",
    ...top.map((o) => `• ${o.crop}: ${opsPlan(o)}`),
    "",
    "Water schedule:",
    dry
      ? "• Low rainfall: prioritize drought‑tolerant crops; mulch; irrigate at critical stages."
      : wet
        ? "• High rainfall: ensure drainage; avoid waterlogging for sensitive crops."
        : "• Moderate rainfall: irrigate as per soil moisture; avoid over‑watering.",
    "",
    "Notes:",
    acidic
      ? "• Soil is acidic: avoid highly alkaline‑preferring crops; consider liming if pH < 5.5."
      : alkaline
        ? "• Soil is alkaline: avoid acid‑loving crops; add organic matter to improve structure."
        : "• Soil pH near neutral: broad crop choice possible.",
  ];
  return lines.join("\n");
}

async function callGemini(
  apiKey: string,
  model: string,
  fullPrompt: string,
  fast: boolean,
) {
  const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: fullPrompt }],
        },
      ],
      ...(fast
        ? {
            generationConfig: {
              maxOutputTokens: 128,
              temperature: 0.7,
              topP: 0.95,
              topK: 40,
            },
          }
        : {}),
    }),
  });

  const text = await response.text();
  if (!response.ok) {
    const notFound =
      /NOT_FOUND|was not found|model/i.test(text) || response.status === 404;
    const invalid = response.status === 400 || /invalid/i.test(text);
    return { ok: false as const, retriable: notFound || invalid, detail: text };
  }
  try {
    const data = JSON.parse(text);
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      data?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text)
        .filter(Boolean)
        .join("\n") ??
      "";
    return { ok: true as const, reply };
  } catch {
    return { ok: false as const, retriable: false, detail: text };
  }
}

export const handleChat: RequestHandler = async (req, res) => {
  try {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      res.json({
        reply:
          "Server is missing GOOGLE_API_KEY. Please set it in the environment.",
      });
      return;
    }

    const prompt: unknown = req.body?.prompt;
    const context: unknown = req.body?.context;
    if (typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "Invalid prompt" });
      return;
    }

    const fullPrompt =
      typeof context === "string" && context.trim()
        ? `${context.trim()}\n\nUser: ${prompt}`
        : prompt;

    const fast = Boolean(req.body?.fast);

    // Try models in order until one succeeds
    let lastDetail = "";
    for (const model of GEMINI_MODELS) {
      const r = await callGemini(apiKey, model, fullPrompt, fast);
      if (r.ok) {
        const reply =
          typeof r.reply === "string" && r.reply.trim() ? r.reply : "";
        if (reply) {
          res.json({ reply, model });
          return;
        }
      }
      lastDetail = r.detail || lastDetail;
      if (!r.retriable) break;
    }

    const fb = cropAdvisorFallback(
      String(prompt || ""),
      typeof context === "string" ? context : undefined,
    );
    if (fb) {
      res.json({ reply: fb, fallback: true });
      return;
    }

    const friendly =
      "I couldn't reach the AI model right now. Please try again later, or switch to the Crop Advisor preset for an offline recommendation.";
    res.json({ reply: friendly, detail: lastDetail });
  } catch {
    res.json({ reply: "Temporary server issue. Please try again." });
  }
};
