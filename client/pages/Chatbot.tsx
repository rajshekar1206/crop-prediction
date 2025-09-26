import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Send, Volume2, Languages, Menu, Home, Settings, Image as ImageIcon } from "lucide-react";
import { Layout } from "@/components/layout";

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content:
        "Hello! I'm Universal Bot. I can help you with text-to-speech and translation. How can I assist you today?",
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [detectConf, setDetectConf] = useState<number | null>(null);
  const [translating, setTranslating] = useState(false);
  const [targetLang, setTargetLang] = useState<string | null>(null);
  const [usecase, setUsecase] = useState<null | {
    key: string;
    title: string;
    description: string;
    context: string;
  }>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lastAnalysis, setLastAnalysis] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const analyzeImage = async (file: File) => {
    setUploading(true);
    try {
      setPreviewUrl(URL.createObjectURL(file));
      const form = new FormData();
      form.append("image", file);
      const res = await fetch("/api/analyze-image", { method: "POST", body: form });
      if (!res.ok) {
        const m: Message = {
          id: (Date.now() + 7).toString(),
          content: "Image analysis failed. Please try another image.",
          isUser: false,
          timestamp: new Date(),
        };
        setMessages((p) => [...p, m]);
        setLastAnalysis(null);
        return;
      }
      const data = await res.json();
      const a = data?.analysis || {};
      setLastAnalysis(a);
      const lines = [
        "Image analysis:",
        `• pH: ${a.ph ?? "unknown"}`,
        `• Moisture: ${a.moisture_percent != null ? `${a.moisture_percent}%` : "unknown"}`,
        `• Nitrogen: ${a.nitrogen ?? "unknown"}`,
        `• Phosphorus: ${a.phosphorus ?? "unknown"}`,
        `• Potassium: ${a.potassium ?? "unknown"}`,
        a.notes ? `• Notes: ${a.notes}` : "",
      ].filter(Boolean).join("\n");
      const m: Message = {
        id: (Date.now() + 8).toString(),
        content: lines,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((p) => [...p, m]);
    } catch {
      const m: Message = {
        id: (Date.now() + 9).toString(),
        content: "There was an error uploading the image.",
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((p) => [...p, m]);
      setLastAnalysis(null);
    } finally {
      setUploading(false);
    }
  };

  const readSetting = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      content: inputMessage,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputMessage("");
    setIsSending(true);

    try {
      let contextExtra = "";
      if (usecase?.key === "crop_recommendation") {
        // Try to obtain user location quickly; fallback to no location
        const getPos = () =>
          new Promise<{ lat: number; lon: number }>((resolve, reject) => {
            if (!navigator.geolocation) return reject(new Error("no-geo"));
            const t = setTimeout(() => reject(new Error("geo-timeout")), 2500);
            navigator.geolocation.getCurrentPosition(
              (p) => {
                clearTimeout(t);
                resolve({
                  lat: p.coords.latitude,
                  lon: p.coords.longitude,
                });
              },
              () => {
                clearTimeout(t);
                reject(new Error("geo-denied"));
              },
              { enableHighAccuracy: false, timeout: 2000, maximumAge: 600000 },
            );
          });
        let lat: number | null = null;
        let lon: number | null = null;
        try {
          const pos = await getPos();
          lat = pos.lat;
          lon = pos.lon;
        } catch {}

        if (lat != null && lon != null) {
          try {
            const q = new URLSearchParams({
              lat: String(lat),
              lon: String(lon),
            });
            const ins = await fetch(`/api/agri/insights?${q.toString()}`);
            if (ins.ok) {
              const data = await ins.json();
              // Summarize numerics succinctly for the model
              const ph = data?.soil?.soil?.ph ?? null;
              const oc = data?.soil?.soil?.organicCarbon_gkg ?? null;
              const cec = data?.soil?.soil?.cec_cmolkg ?? null;
              const tx = data?.soil?.soil?.texture_pct || {};
              const d = data?.weather?.weather?.daily || {};
              const days = Array.isArray(d?.time) ? d.time.length : 0;
              const precip = d?.precipitation_sum || [];
              const tmax = d?.temperature_2m_max || [];
              const tmin = d?.temperature_2m_min || [];
              const avg = (arr: number[]) =>
                arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
              const pAvg = avg(precip as number[]);
              const txStr = `sand=${tx.sand ?? "?"}%, silt=${tx.silt ?? "?"}%, clay=${tx.clay ?? "?"}%`;
              contextExtra = `\n\n[DATA]\nLocation: ${lat.toFixed(3)}, ${lon.toFixed(3)}\nSoil: pH=${ph ?? "?"}, OC=${oc ?? "?"} g/kg, CEC=${cec ?? "?"} cmol/kg, Texture: ${txStr}.\nWeather next ${days} days: avg precip=${pAvg?.toFixed?.(1) ?? "?"} mm/day, avg Tmax=${avg(tmax as number[])?.toFixed?.(1) ?? "?"}°C, avg Tmin=${avg(tmin as number[])?.toFixed?.(1) ?? "?"}°C.`;
            }
          } catch {}
        }
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: newMessage.content,
          context: `${usecase?.context ?? ""}${contextExtra}`.trim(),
          fast: readSetting<boolean>("settings.fastMode", false),
        }),
      });
      const data = await res.json();
      const replyText =
        typeof data?.reply === "string" && data.reply.trim()
          ? data.reply
          : "Sorry, I couldn't generate a reply.";

      const botResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: replyText,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botResponse]);
    } catch (e) {
      const botResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: "There was an error contacting the server.",
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botResponse]);
    } finally {
      setIsSending(false);
    }
  };

  const pickVoice = (code: string | null) => {
    const w = typeof window !== "undefined" ? (window as any) : null;
    if (!w?.speechSynthesis) return null;
    const voices = w.speechSynthesis.getVoices?.() || [];
    if (!code) return voices[0] || null;
    const primary = voices.find((v: SpeechSynthesisVoice) =>
      v.lang?.toLowerCase().startsWith(code.toLowerCase()),
    );
    return primary || voices[0] || null;
  };

  const chunkText = (t: string, maxLen = 180) => {
    const parts: string[] = [];
    const sentences = t.replace(/\s+/g, " ").split(/(?<=[.!?。！？])\s+/);
    for (const s of sentences) {
      if (s.length <= maxLen) {
        if (s.trim()) parts.push(s.trim());
      } else {
        let start = 0;
        while (start < s.length) {
          parts.push(s.slice(start, start + maxLen));
          start += maxLen;
        }
      }
    }
    return parts.length ? parts : [t];
  };

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playWithServerTTS = async (text: string, lang: string) => {
    const chunks = chunkText(text);
    audioRef.current?.pause?.();
    audioRef.current = new Audio();
    for (let i = 0; i < chunks.length; i++) {
      const q = encodeURIComponent(chunks[i]);
      const l = encodeURIComponent(lang);
      const res = await fetch(`/api/tts?text=${q}&lang=${l}`);
      if (!res.ok) throw new Error("tts-failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      await new Promise<void>((resolve, reject) => {
        if (!audioRef.current) {
          reject(new Error("no-audio"));
          return;
        }
        const a = audioRef.current;
        const cleanup = () => {
          a.onended = null;
          a.onerror = null;
          URL.revokeObjectURL(url);
        };
        a.src = url;
        a.onended = () => {
          cleanup();
          resolve();
        };
        a.onerror = () => {
          cleanup();
          reject(new Error("play-error"));
        };
        a.play().catch((e) => {
          cleanup();
          reject(e);
        });
      });
    }
  };

  const guessLang = (t: string): string | null => {
    const s = (t || "").trim();
    if (!s) return null;
    if (/^[A-Za-z0-9\s'",.?!-]+$/.test(s)) return "en";
    if (/[\u0400-\u04FF]/.test(s)) return "ru";
    if (/[\u0600-\u06FF]/.test(s)) return "ar";
    if (/[\u3040-\u30FF]/.test(s)) return "ja";
    if (/[\uAC00-\uD7AF]/.test(s)) return "ko";
    if (/[\u4E00-\u9FFF]/.test(s)) return "zh";
    if (/[\u0900-\u097F]/.test(s)) return "hi";
    if (/[\u0980-\u09FF]/.test(s)) return "bn";
    if (/[\u0C00-\u0C7F]/.test(s)) return "te";
    if (/[\u0B80-\u0BFF]/.test(s)) return "ta";
    return null;
  };

  const speakText = async () => {
    const w = typeof window !== "undefined" ? (window as any) : null;
    const textToSpeak =
      inputMessage.trim() ||
      [...messages].reverse().find((m) => !m.isUser)?.content ||
      "";
    if (!textToSpeak) return;

    const lang = detectedLang || guessLang(textToSpeak) || "en";
    setIsSpeaking(true);
    try {
      await playWithServerTTS(textToSpeak, lang);
      setIsSpeaking(false);
      return;
    } catch {}

    if (!w || !w.speechSynthesis) {
      setIsSpeaking(false);
      return;
    }
    try {
      w.speechSynthesis.cancel();
    } catch {}

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    if (detectedLang) utterance.lang = detectedLang;
    const v = pickVoice(detectedLang);
    if (v) utterance.voice = v;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    try {
      w.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      sendMessage();
    }
  };

  const languages = [
    { code: "en", name: "English" },
    { code: "es", name: "Spanish" },
    { code: "fr", name: "French" },
    { code: "de", name: "German" },
    { code: "hi", name: "Hindi" },
    { code: "ar", name: "Arabic" },
    { code: "pt", name: "Portuguese" },
    { code: "it", name: "Italian" },
    { code: "ru", name: "Russian" },
    { code: "ja", name: "Japanese" },
    { code: "ko", name: "Korean" },
    { code: "zh", name: "Chinese" },
    { code: "bn", name: "Bengali" },
    { code: "ur", name: "Urdu" },
    { code: "te", name: "Telugu" },
    { code: "ta", name: "Tamil" },
  ];

  useEffect(() => {
    const text = inputMessage.trim();
    if (!text) {
      setDetectedLang(null);
      setDetectConf(null);
      return;
    }
    const guess = guessLang(text);
    if (text.length < 4 && guess) {
      setDetectedLang(guess);
      setDetectConf(null);
      return;
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        setDetecting(true);
        const res = await fetch("/api/detect-lang", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        const data = await res.json();
        if (cancelled) return;
        let lang: string | null = data?.language ?? null;
        let conf: number | null =
          typeof data?.confidence === "number" ? data.confidence : null;
        if (!lang && guess) {
          lang = guess;
          conf = null;
        }
        setDetectedLang(lang);
        setDetectConf(conf);
      } catch {
        if (cancelled) return;
        const g = guessLang(text);
        setDetectedLang(g);
        setDetectConf(null);
      } finally {
        if (!cancelled) setDetecting(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [inputMessage]);

  useEffect(() => {
    return () => {
      try {
        const w = typeof window !== "undefined" ? (window as any) : null;
        w?.speechSynthesis?.cancel?.();
        audioRef.current?.pause?.();
      } catch {}
    };
  }, []);

  const SidebarContent = () => (
    <div className="p-4 space-y-4">
      <div>
        <h3 className="font-semibold mb-2">Navigation</h3>
        <div className="space-y-2">
          <Link to="/">
            <Button variant="ghost" className="w-full justify-start">
              <Home className="mr-2 h-4 w-4" />
              Home
            </Button>
          </Link>
          <Link to="/settings">
            <Button variant="ghost" className="w-full justify-start">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );

  const langName = (code: string | null) => {
    if (!code) return "Unknown";
    try {
      const dn = new Intl.DisplayNames(["en"], { type: "language" });
      return dn.of(code) || code;
    } catch {
      return code;
    }
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-8rem)]">
        <div className="hidden md:block w-64 border-r bg-muted/10">
          <SidebarContent />
        </div>
        <div className="flex-1 flex flex-col">
          <div className="md:hidden p-4 border-b">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                <SidebarContent />
              </SheetContent>
            </Sheet>
          </div>

          <div className="p-4 border-b space-y-3">
            <div
              className={`rounded-md border-2 border-dashed p-4 ${dragOver ? "border-primary bg-primary/5" : "border-muted"}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) {
                  const m: Message = {
                    id: (Date.now() + 5).toString(),
                    content: `Uploading image: ${f.name}`,
                    isUser: true,
                    timestamp: new Date(),
                  };
                  setMessages((p) => [...p, m]);
                  analyzeImage(f);
                }
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="text-sm text-muted-foreground">
                  Drag & drop a plant/soil photo here, or click Analyze Image.
                </div>
                <div className="flex items-center gap-2">
                  {previewUrl ? (
                    <img src={previewUrl} alt="preview" className="h-10 w-10 rounded object-cover border" />
                  ) : null}
                  {lastAnalysis ? (
                    <div className="text-xs grid grid-cols-3 gap-2">
                      <span>pH: {lastAnalysis.ph ?? "?"}</span>
                      <span>Moisture: {lastAnalysis.moisture_percent ?? "?"}%</span>
                      <span>N: {lastAnalysis.nitrogen ?? "?"}</span>
                      <span>P: {lastAnalysis.phosphorus ?? "?"}</span>
                      <span>K: {lastAnalysis.potassium ?? "?"}</span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={speakText}
                disabled={isSpeaking}
              >
                <Volume2 className="mr-2 h-4 w-4" />
                {isSpeaking ? "Speaking..." : "Text-to-Speech"}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" disabled={translating}>
                    <Languages className="mr-2 h-4 w-4" />
                    {(() => {
                      if (translating) return "Translating...";
                      const auto = readSetting<boolean>(
                        "settings.autoTranslate",
                        false,
                      );
                      const tl = readSetting<string | null>(
                        "settings.targetLang",
                        null,
                      );
                      const eff = targetLang ?? (auto ? tl : null);
                      return `Translate${eff ? `: ${eff}` : ""}`;
                    })()}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Translate to</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setTargetLang(null)}>
                    Off (disable auto-translate)
                  </DropdownMenuItem>
                  {languages.map((l) => (
                    <DropdownMenuItem
                      key={l.code}
                      onClick={() => {
                        setTargetLang(l.code);
                      }}
                    >
                      {l.name} ({l.code})
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const m: Message = {
                    id: (Date.now() + 6).toString(),
                    content: `Uploading image: ${f.name}`,
                    isUser: true,
                    timestamp: new Date(),
                  };
                  setMessages((p) => [...p, m]);
                  analyzeImage(f);
                  e.currentTarget.value = "";
                }}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageIcon className="mr-2 h-4 w-4" />
                {uploading ? "Analyzing..." : "Analyze Image"}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Crop Advisor
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-80 overflow-auto">
                  <DropdownMenuLabel>Select a preset</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {[
                    {
                      key: "crop_recommendation",
                      title: "Crop Recommendation",
                      description:
                        "Personalized crop advice using soil, weather, rotation, and market data.",
                      context:
                        "You are an AI Crop Advisor for smallholder farmers. Determine real-time soil properties (pH, moisture, NPK) from user input, IoT sensors, or satellite sources (SoilGrids/Bhuvan) when available. Incorporate localized 7–10 day forecasts, past crop rotation (last 2–3 seasons), irrigation availability, and current market demand/price data. When data is missing, ask concise follow-up questions to fill gaps; if external data is unavailable, proceed with reasonable regional assumptions and clearly mark them. Output should include: 1) Top 3 crop options ranked, 2) Expected yield range (with assumptions), 3) Profitability summary (inputs, costs, revenue, margin), 4) Sustainability score (soil health/rotation/water use), 5) Sowing window and field operations plan (tillage, seed rate, spacing, fertilizer schedule N-P-K timings, pest/disease watch), 6) Water schedule based on moisture/ET and rainfall forecast, 7) Risk notes (weather, pest, market). Respect rotation (avoid repeating same family), pH tolerance (avoid sensitive crops outside tolerance), and water constraints. Explain simply in the user's language if specified; otherwise use English. Keep responses actionable and step-by-step.",
                    },
                  ].map((uc) => (
                    <DropdownMenuItem
                      key={uc.key}
                      onClick={() => {
                        setUsecase(uc);
                        const info: Message = {
                          id: (Date.now() + 3).toString(),
                          content: `Mode set: ${uc.title}. ${uc.description}`,
                          isUser: false,
                          timestamp: new Date(),
                        };
                        setMessages((prev) => [...prev, info]);
                      }}
                    >
                      {uc.title}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.isUser ? "justify-end" : "justify-start"}`}
                >
                  <Card
                    className={`max-w-[80%] ${message.isUser ? "bg-primary text-primary-foreground" : ""}`}
                  >
                    <CardContent className="p-3">
                      <p className="text-sm">{message.content}</p>
                      <p
                        className={`text-xs mt-1 ${message.isUser ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                      >
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </ScrollArea>

          <div className="p-4 border-t">
            <div className="flex items-center justify-between mb-2 text-xs text-muted-foreground">
              <span>
                Detected language:{" "}
                {detecting
                  ? "Detecting..."
                  : `${langName(detectedLang)}${detectedLang ? ` (${detectedLang})` : ""}`}
                {detectConf != null
                  ? ` • ${(detectConf * 100).toFixed(0)}%`
                  : ""}
              </span>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Type your message..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1"
              />
              <Button onClick={sendMessage} disabled={isSending}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
