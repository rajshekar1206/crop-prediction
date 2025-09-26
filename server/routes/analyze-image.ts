import type { RequestHandler } from "express";
import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

const GEMINI_MODELS = [
  "gemini-1.5-flash-latest",
  "gemini-1.5-flash",
  "gemini-1.5-flash-8b-latest",
  "gemini-1.0-pro-latest",
  "gemini-pro-vision",
];

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

async function callGeminiImage(apiKey: string, model: string, mimeType: string, base64: string) {
  const instructions =
    "Analyze this image of a plant or soil. Estimate soil pH (0-14 number), soil moisture percentage (0-100), and macronutrient availability (nitrogen, phosphorus, potassium) qualitatively based on visible cues (leaf color/edges, wilting, soil darkness/texture, etc.). If PHOTO is plant canopy, infer soil condition from plant symptoms. Output ONLY strict JSON with fields: ph (number|null), moisture_percent (number|null), nitrogen ('low'|'medium'|'high'|null), phosphorus ('low'|'medium'|'high'|null), potassium ('low'|'medium'|'high'|null), confidence (number 0-1), notes (short string). Values must be primitives (no units). Use null where unsure. No markdown or extra text."

  const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { text: instructions },
            { inlineData: { mimeType, data: base64 } },
          ],
        },
      ],
      generationConfig: { temperature: 0.3, maxOutputTokens: 256 },
    }),
  });
  const text = await response.text();
  const retriable = response.status === 404 || /NOT_FOUND|model/i.test(text) || response.status === 400 || response.status === 429 || response.status >= 500;
  if (!response.ok) return { ok: false as const, retriable, detail: text };
  try {
    const data = JSON.parse(text);
    const raw =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).filter(Boolean).join("\n") ||
      "";
    const jsonText = (() => {
      const trimmed = String(raw).trim();
      if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;
      const m = trimmed.match(/\{[\s\S]*\}/);
      return m ? m[0] : "";
    })();
    let parsed: any = null;
    if (jsonText) parsed = JSON.parse(jsonText);

    // Post-process: attempt extraction if fields missing
    const textBlob = jsonText || String(raw);
    const pickNumber = (re: RegExp, clamp?: [number, number]) => {
      const m = textBlob.match(re);
      if (!m) return null;
      let v = parseFloat(m[1]);
      if (!Number.isFinite(v)) return null;
      if (clamp) v = Math.max(clamp[0], Math.min(clamp[1], v));
      return v;
    };
    const phGuess = pickNumber(/pH\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i, [0, 14]);
    const moistureGuess = pickNumber(/moisture[^0-9%]*([0-9]+(?:\.[0-9]+)?)\s*%/i, [0, 100]);

    const result = {
      ph: parsed?.ph ?? phGuess ?? null,
      moisture_percent: parsed?.moisture_percent ?? moistureGuess ?? null,
      nitrogen: parsed?.nitrogen ?? null,
      phosphorus: parsed?.phosphorus ?? null,
      potassium: parsed?.potassium ?? null,
      confidence: typeof parsed?.confidence === "number" ? parsed.confidence : 0,
      notes: typeof parsed?.notes === "string" && parsed.notes ? parsed.notes : String(raw).slice(0, 600),
    };

    return { ok: true as const, result, model };
  } catch (e) {
    return { ok: false as const, retriable: false, detail: text };
  }
}

export const uploadImage = upload.single("image");

export const analyzeImage: RequestHandler = async (req, res) => {
  try {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: "Server is missing GOOGLE_API_KEY" });
      return;
    }
    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) {
      res.status(400).json({ error: "No image uploaded" });
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    const mime = allowed.includes(file.mimetype) ? file.mimetype : null;
    if (!mime) {
      res.status(400).json({ error: "Unsupported image type" });
      return;
    }
    const base64 = file.buffer.toString("base64");

    let lastDetail = "";
    for (const model of GEMINI_MODELS) {
      const r = await callGeminiImage(apiKey, model, mime, base64);
      if (r.ok) {
        res.json({ analysis: r.result, model });
        return;
      }
      lastDetail = r.detail || lastDetail;
      if (!r.retriable) break;
    }

    res.status(502).json({
      error: "AI analysis failed",
      detail: lastDetail,
    });
  } catch (e) {
    res.status(500).json({ error: "Unexpected server error" });
  }
};
