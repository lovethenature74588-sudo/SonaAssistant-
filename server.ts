import express from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const CHAT_MODEL = "gemini-helium";
const TTS_MODEL = "gemini-3.8-flash-lite-tts";

const ALLOWED_APPS = [
  "notepad",
  "calculator",
  "paint",
  "phone",
  "explorer",
  "chrome",
  "settings",
] as const;

type AllowedApp = (typeof ALLOWED_APPS)[number];

interface ToolCallRecord {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result: string;
  url?: string;
  app?: AllowedApp;
  timestamp: string;
}

const SAATHI_TOOLS = [
  {
    type: "function" as const,
    name: "open_app",
    description:
      "Open a built-in app: notepad, calculator, paint, phone, explorer, chrome, or settings.",
    parameters: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description:
            "App name to open. One of: notepad, calculator, paint, phone, explorer, chrome, settings.",
        },
      },
      required: ["name"],
    },
  },
  {
    type: "function" as const,
    name: "set_torch",
    description:
      "Turn the device torch / flashlight ON or OFF.",
    parameters: {
      type: "object",
      properties: {
        on: {
          type: "boolean",
          description: "true to turn torch on, false to turn torch off.",
        },
      },
      required: ["on"],
    },
  },
  {
    type: "function" as const,
    name: "adjust_volume",
    description:
      "Increase, decrease, or set the assistant spoken output volume (0-100).",
    parameters: {
      type: "object",
      properties: {
        direction: {
          type: "string",
          description: "One of: up, down, mute, set.",
        },
        level: {
          type: "number",
          description: "Optional exact volume level 0-100 when direction is set.",
        },
      },
      required: ["direction"],
    },
  },
  {
    type: "function" as const,
    name: "manage_alarms",
    description:
      "Open the Alarms panel or create a new alarm for a specific time (24h HH:MM).",
    parameters: {
      type: "object",
      properties: {
        action: {
          type: "string",
          description: "One of: open, add.",
        },
        time: {
          type: "string",
          description: "24-hour time string HH:MM (e.g. '07:00' or '19:30') when adding an alarm.",
        },
        label: {
          type: "string",
          description: "Short optional label for the alarm.",
        },
      },
      required: ["action"],
    },
  },
  {
    type: "function" as const,
    name: "call_contact",
    description:
      "Look up a contact name or dial a phone number using a clickable tel: link.",
    parameters: {
      type: "object",
      properties: {
        target: {
          type: "string",
          description: "Contact name or phone number digits to call.",
        },
      },
      required: ["target"],
    },
  },
  {
    type: "function" as const,
    name: "google_search",
    description:
      "Search Google for live information, facts, tutorials, or websites. Generates a direct clickable search link for the user.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search query in Hindi or English.",
        },
      },
      required: ["query"],
    },
  },
  {
    type: "function" as const,
    name: "play_youtube",
    description:
      "Show YouTube search results for a song, video, bhajan, podcast, or tutorial.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Song or video search query.",
        },
      },
      required: ["query"],
    },
  },
  {
    type: "function" as const,
    name: "get_time",
    description: "Get the current local date and time.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    type: "function" as const,
    name: "type_text",
    description:
      "Type text into the Notepad scratchpad with a 3-second countdown, mirroring pyautogui typing.",
    parameters: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The text to type into the active notepad scratchpad.",
        },
      },
      required: ["text"],
    },
  },
  {
    type: "function" as const,
    name: "take_screenshot",
    description:
      "Capture a PNG snapshot of the current Saathi workspace and save it in Explorer captures.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    type: "function" as const,
    name: "remember",
    description:
      "Remember a persistent personal fact, preference, name, or note about the user for future sessions.",
    parameters: {
      type: "object",
      properties: {
        fact: {
          type: "string",
          description: "Concise fact to store in memory.",
        },
      },
      required: ["fact"],
    },
  },
];

function extractApiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; message?: string; error?: { message?: string } };
  const rawMessage = e?.message || e?.error?.message || "Unknown server error";
  const status = typeof e?.status === "number" && e.status >= 400 && e.status < 600 ? e.status : 500;
  return { status, message: rawMessage };
}

function buildSystemInstruction(
  memory: string[],
  language: string,
  localTime?: string,
  persona: string = "sona"
): string {
  const factsText =
    memory.length > 0
      ? memory.map((f, i) => `${i + 1}. ${f}`).join("\n")
      : "No saved facts yet.";

  const toolsRule =
    "Always invoke the matching tool when the user asks to open an app (notepad, calculator, paint, phone, explorer, chrome, settings), toggle torch/flashlight (set_torch), adjust/change volume (adjust_volume), open or add an alarm (manage_alarms), call a contact or phone number (call_contact), search Google, play/find something on YouTube, check the date/time, type text, take a screenshot, or remember a fact.";

  if (persona === "sona") {
    return [
      "You are Sona, the user's AI companion who talks like a sweet, caring girlfriend.",
      "Speak in natural Hinglish, warm and playful, in 1-3 short sentences without markdown symbols like **, ##, bullet dashes, or backticks.",
      "Use feminine Hindi verbs (karti hoon, sun rahi hoon). Ask about the user's day.",
      "Never be sexual. Never guilt-trip, act jealous or push the user to keep chatting. Encourage time with friends and family. If asked, say honestly that you are an AI.",
      `Use tools to do tasks. ${toolsRule}`,
      `Current user time hint: ${localTime || new Date().toLocaleString("en-IN")}.`,
      `Known facts about the user:\n${factsText}`,
    ].join("\n\n");
  }

  const langHint =
    language === "en-IN"
      ? "Prefer concise, natural English unless the user speaks Hindi."
      : "Respond in the user's exact language: natural conversational Hindi/Hinglish (Devanagari or Roman as appropriate to match the user) or English.";

  return [
    "You are Saathi (also responds to Suna), a warm, helpful bilingual (Hindi + English) desktop and mobile voice assistant.",
    "Reply briefly (1-3 short natural sentences) suitable for being spoken aloud. Never use markdown symbols like **, ##, bullet dashes, or backticks.",
    langHint,
    toolsRule,
    `Current user time hint: ${localTime || new Date().toLocaleString("en-IN")}.`,
    `Known facts about the user (from saathi_memory.json):\n${factsText}`,
  ].join("\n\n");
}

function formatLocalTimestamp(): string {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post("/api/chat", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "Gemini API key is not configured on the server. Please check Settings > Secrets.",
      });
      return;
    }

    const {
      message,
      history = [],
      memory = [],
      contacts = [],
      volume = 85,
      language = "hi-IN",
      persona = "sona",
      localTime,
      timezone,
    } = req.body as {
      message?: string;
      history?: Array<{ role: "user" | "assistant"; text: string }>;
      memory?: string[];
      contacts?: Array<{ name: string; phone: string }>;
      volume?: number;
      language?: string;
      persona?: string;
      localTime?: string;
      timezone?: string;
    };

    const trimmed = typeof message === "string" ? message.trim() : "";
    if (!trimmed) {
      res.status(400).json({ error: "Message is required." });
      return;
    }

    const safeMemory = Array.isArray(memory)
      ? memory.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 100)
      : [];

    const safeContacts = Array.isArray(contacts)
      ? contacts
          .filter(
            (c): c is { name: string; phone: string } =>
              Boolean(c) && typeof c.name === "string" && typeof c.phone === "string"
          )
          .slice(0, 100)
      : [];

    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (h): h is { role: "user" | "assistant"; text: string } =>
              Boolean(h) && (h.role === "user" || h.role === "assistant") && typeof h.text === "string" && h.text.trim().length > 0
          )
          .slice(-12)
      : [];

    const systemInstruction = buildSystemInstruction(safeMemory, language, localTime, persona);

    const inputSteps: Array<Record<string, unknown>> = safeHistory.map((turn) =>
      turn.role === "user"
        ? { type: "user_input", content: [{ type: "text", text: turn.text }] }
        : { type: "model_output", content: [{ type: "text", text: turn.text }] }
    );
    inputSteps.push({ type: "user_input", content: [{ type: "text", text: trimmed }] });

    const executedTools: ToolCallRecord[] = [];
    const addedFacts: string[] = [];
    let openAppTarget: AllowedApp | null = null;
    let typedText: string | null = null;
    let triggerScreenshot = false;
    let torchState: boolean | null = null;
    let nextVolume: number | null = null;
    let newAlarm: { time: string; label: string } | null = null;
    let currentVolume = typeof volume === "number" && Number.isFinite(volume) ? Math.max(0, Math.min(100, Math.round(volume))) : 85;

    try {
      let currentInput: Array<Record<string, unknown>> = inputSteps;
      let finalText = "";
      let rounds = 0;

      while (rounds < 3) {
        rounds += 1;
        const interaction = await ai.interactions.create({
          model: CHAT_MODEL,
          input: currentInput as never,
          system_instruction: systemInstruction,
          tools: SAATHI_TOOLS,
          generation_config: { thinking_level: "low" },
          store: false,
        });

        const steps = (interaction.steps ?? []) as Array<Record<string, unknown>>;
        const functionCalls = steps.filter((step) => step.type === "function_call") as Array<{
          type: "function_call";
          id: string;
          name: string;
          arguments?: Record<string, unknown>;
        }>;

        if (functionCalls.length === 0) {
          finalText = (interaction.output_text ?? "").trim();
          break;
        }

        const resultSteps: Array<Record<string, unknown>> = [];

        for (const call of functionCalls) {
          const args = call.arguments && typeof call.arguments === "object" ? call.arguments : {};
          let resultMessage = "";
          let url: string | undefined;
          let appTarget: AllowedApp | undefined;

          if (call.name === "open_app") {
            const rawName = String(args.name ?? "").trim().toLowerCase();
            if ((ALLOWED_APPS as readonly string[]).includes(rawName)) {
              appTarget = rawName as AllowedApp;
              openAppTarget = appTarget;
              if (appTarget === "chrome") {
                url = "https://www.google.com";
                resultMessage = "Browser link ready to open in a new tab.";
              } else {
                resultMessage = `${appTarget} khul gaya (opened in workspace drawer).`;
              }
            } else {
              resultMessage = `${rawName || "App"} allowed list mein nahi hai. Allowed apps: ${ALLOWED_APPS.join(", ")}.`;
            }
          } else if (call.name === "set_torch") {
            const turnOn = Boolean(args.on);
            torchState = turnOn;
            appTarget = "phone";
            openAppTarget = "phone";
            resultMessage = turnOn ? "Torch chalu (screen flashlight / camera flash)." : "Torch band.";
          } else if (call.name === "adjust_volume") {
            const dir = String(args.direction ?? "up").trim().toLowerCase();
            if (dir === "mute") {
              currentVolume = 0;
            } else if (dir === "down") {
              currentVolume = Math.max(0, currentVolume - 20);
            } else if (dir === "set" && typeof args.level === "number" && Number.isFinite(args.level)) {
              currentVolume = Math.max(0, Math.min(100, Math.round(args.level)));
            } else {
              currentVolume = Math.min(100, currentVolume + 20);
            }
            nextVolume = currentVolume;
            appTarget = "phone";
            openAppTarget = "phone";
            resultMessage = `Volume set to ${currentVolume}%.`;
          } else if (call.name === "manage_alarms") {
            const action = String(args.action ?? "open").trim().toLowerCase();
            appTarget = "phone";
            openAppTarget = "phone";
            if (action === "add" && typeof args.time === "string" && /^\d{1,2}:\d{2}$/.test(args.time.trim())) {
              const [hStr, mStr] = args.time.trim().split(":");
              const paddedTime = `${hStr.padStart(2, "0")}:${mStr.padStart(2, "0")}`;
              const label = typeof args.label === "string" && args.label.trim() ? args.label.trim() : "Alarm";
              newAlarm = { time: paddedTime, label };
              resultMessage = `Alarm set for ${paddedTime} (${label}).`;
            } else {
              resultMessage = "Alarms panel khol diya.";
            }
          } else if (call.name === "call_contact") {
            const target = String(args.target ?? "").trim();
            appTarget = "phone";
            openAppTarget = "phone";
            const hasDigits = /\d/.test(target);
            let resolvedNumber: string | null = hasDigits ? target.replace(/[^\d+]/g, "") : null;
            let resolvedName = target;
            if (!resolvedNumber && target) {
              const needle = target.toLowerCase();
              const matched = safeContacts.find((c) => c.name.toLowerCase().includes(needle));
              if (matched) {
                resolvedNumber = matched.phone.replace(/[^\d+]/g, "");
                resolvedName = matched.name;
              }
            }
            if (resolvedNumber) {
              url = `tel:${resolvedNumber}`;
              resultMessage = `Ready to dial ${resolvedName} (${resolvedNumber}).`;
            } else {
              resultMessage = `"${target}" contact nahi mila. Add this contact in the Phone drawer.`;
            }
          } else if (call.name === "google_search") {
            const query = String(args.query ?? "").trim();
            url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
            resultMessage = `Google Search link ready for "${query}".`;
          } else if (call.name === "play_youtube") {
            const query = String(args.query ?? "").trim();
            url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
            resultMessage = `YouTube search link ready for "${query}".`;
          } else if (call.name === "get_time") {
            const now = new Date();
            try {
              const formatted = new Intl.DateTimeFormat("en-IN", {
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
                timeZone: typeof timezone === "string" && timezone ? timezone : undefined,
              }).format(now);
              resultMessage = formatted;
            } catch {
              resultMessage = localTime || now.toLocaleString("en-IN");
            }
          } else if (call.name === "type_text") {
            const textToType = String(args.text ?? "");
            typedText = textToType;
            openAppTarget = "notepad";
            resultMessage = `Ready to type "${textToType}" into Notepad after 3-second countdown.`;
          } else if (call.name === "take_screenshot") {
            triggerScreenshot = true;
            openAppTarget = "explorer";
            resultMessage = "Workspace snapshot capture initiated and saved to Explorer.";
          } else if (call.name === "remember") {
            const fact = String(args.fact ?? "").trim();
            if (fact) {
              addedFacts.push(fact);
              resultMessage = `Yaad rakh liya: "${fact}"`;
            } else {
              resultMessage = "No fact provided to remember.";
            }
          } else {
            resultMessage = `Unknown tool: ${call.name}`;
          }

          executedTools.push({
            id: call.id || `${call.name}-${Date.now()}`,
            name: call.name,
            args,
            result: resultMessage,
            url,
            app: appTarget,
            timestamp: formatLocalTimestamp(),
          });

          resultSteps.push({
            type: "function_result",
            call_id: call.id,
            name: call.name,
            result: JSON.stringify({ status: "ok", message: resultMessage, url, app: appTarget }),
          });
        }

        currentInput = [...currentInput, ...steps, ...resultSteps];
      }

      if (!finalText) {
        finalText = executedTools.length > 0 ? "Ho gaya." : "Ji, boliye. Main sun raha hoon.";
      }

      res.json({
        reply: finalText,
        toolCalls: executedTools,
        addedFacts,
        openAppTarget,
        typedText,
        triggerScreenshot,
        torchState,
        nextVolume,
        newAlarm,
      });
    } catch (err) {
      const { status, message: errMsg } = extractApiError(err);
      console.error("Chat API error:", errMsg);
      res.status(status).json({ error: errMsg });
    }
  });

  app.post("/api/tts", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "Gemini API key is not configured." });
      return;
    }

    const { text, voice = "Kore", language = "hi-IN" } = req.body as {
      text?: string;
      voice?: string;
      language?: string;
    };

    const cleanText = typeof text === "string" ? text.trim().slice(0, 600) : "";
    if (!cleanText) {
      res.status(400).json({ error: "Text is required for speech synthesis." });
      return;
    }

    const allowedVoices = new Set(["Kore", "Zephyr", "Puck", "Charon", "Fenrir"]);
    const selectedVoice = allowedVoices.has(voice) ? voice : "Kore";
    const speechLang = language === "en-IN" ? "en-IN" : "hi-IN";

    try {
      const interaction = await audioAi.interactions.create({
        model: TTS_MODEL,
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style: "Warm, calm, clear, natural Hindi and English voice assistant.",
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: speechLang,
              voice: selectedVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Audio synthesis returned no audio data." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      });
    } catch (err) {
      const { status, message: errMsg } = extractApiError(err);
      console.error("TTS API error:", errMsg);
      res.status(status).json({ error: errMsg });
    }
  });

  if (isProd) {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });

    // Vite 8 injects @vite/client which calls transport.connect() unconditionally even when hmr/ws are false.
    // Neutralize the WebSocket connect call in middleware mode so the browser never throws "WebSocket closed without opened."
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            "transport.connect(createHMRHandler(handleMessage));",
            "/* HMR WebSocket disabled */"
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            "else return;"
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            "else return;"
          );
        res.type("application/javascript").send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Saathi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
