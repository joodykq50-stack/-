import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "1mb" }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getToneInstruction(
  languageCode: string,
  languageName: string,
  pronounTone?: string
): string {
  const langLine = `Always respond strictly in ${languageName} (language code: ${languageCode}).`;
  if (languageCode.startsWith("ar")) {
    if (pronounTone === "masculine") {
      return `${langLine} Address the user warmly using masculine Arabic grammar (أنتَ، ابدأ، تشعر).`;
    }
    if (pronounTone === "neutral") {
      return `${langLine} Address the user warmly using inclusive/neutral phrasing when natural.`;
    }
    return `${langLine} Address the user warmly using gentle feminine Arabic grammar (أنتِ، ابدئي، تشعرين) matching the supportive tone of the workspace.`;
  }
  return `${langLine} Use a warm, calm, compassionate, non-judgmental tone.`;
}

function handleGeminiError(res: Response, err: unknown) {
  const message =
    err instanceof Error ? err.message : "Unexpected server error while contacting AI service.";
  const status =
    message.includes("API_KEY") || message.includes("GEMINI_API_KEY")
      ? 500
      : message.includes("429") || message.includes("RESOURCE_EXHAUSTED")
        ? 429
        : 502;
  res.status(status).json({ error: message });
}

app.post("/api/split-task", async (req: Request, res: Response) => {
  try {
    const { task, languageName = "Arabic", languageCode = "ar", simplifyStep, pronounTone } =
      req.body ?? {};

    if (!task || typeof task !== "string" || !task.trim()) {
      res.status(400).json({ error: "Task text is required." });
      return;
    }

    const ai = getGeminiClient();
    const toneGuide = getToneInstruction(languageCode, languageName, pronounTone);

    const prompt = simplifyStep
      ? `The user has ADHD and finds this single step still feels too big or overwhelming:
Task context: "${task.trim()}"
Hard step: "${simplifyStep}"

Break ONLY that single step into 3 ultra-tiny, physically concrete 30-second micro-actions that require almost zero mental friction. Keep each action short (under 12 words).`
      : `The user has ADHD and feels overwhelmed by this task:
"${task.trim()}"

Break it down into 4 to 6 tiny, concrete, low-friction steps that can each be started in under 2 minutes. Avoid vague advice; make the very first step ridiculously easy to begin right now. Keep each step concise (1 short sentence).`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction: `You are an empathetic ADHD executive-function coach inside an app called Focus Space (مساحة تركيز). ${toneGuide} Do not lecture or guilt-trip.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            encouragingIntro: {
              type: Type.STRING,
              description: "One short, gentle encouraging sentence (max 14 words).",
            },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of tiny concrete sequential steps.",
            },
          },
          required: ["encouragingIntro", "steps"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    if (!Array.isArray(parsed.steps) || parsed.steps.length === 0) {
      throw new Error("Could not generate task steps. Please try again.");
    }

    res.json({
      encouragingIntro: String(parsed.encouragingIntro || ""),
      steps: parsed.steps.map((s: unknown) => String(s)),
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post("/api/companion", async (req: Request, res: Response) => {
  try {
    const {
      messages = [],
      userMessage,
      languageName = "Arabic",
      languageCode = "ar",
      pronounTone,
    } = req.body ?? {};

    if (!userMessage || typeof userMessage !== "string" || !userMessage.trim()) {
      res.status(400).json({ error: "Message text is required." });
      return;
    }

    const ai = getGeminiClient();
    const toneGuide = getToneInstruction(languageCode, languageName, pronounTone);

    const historyContents = Array.isArray(messages)
      ? messages.slice(-10).map((m: { role?: string; text?: string }) => ({
          role: m.role === "model" ? "model" : "user",
          parts: [{ text: String(m.text || "") }],
        }))
      : [];

    historyContents.push({
      role: "user",
      parts: [{ text: userMessage.trim() }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: historyContents,
      config: {
        systemInstruction: `You are a calm, deeply supportive ADHD companion inside "Focus Space" (مساحة تركيز). ${toneGuide}
Rules for ADHD-friendly responses:
- Validate feelings first without judgment or shame.
- Keep paragraphs short, airy, and easy to scan (never walls of text).
- Offer ONE gentle, tiny next step or soothing grounding option—not an overwhelming checklist.
- Never scold, lecture, or mention productivity guilt.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      throw new Error("Empty response from companion.");
    }

    res.json({ reply });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post("/api/write", async (req: Request, res: Response) => {
  try {
    const {
      rawThoughts,
      mode = "email",
      tone = "friendly",
      languageName = "Arabic",
      languageCode = "ar",
      pronounTone,
    } = req.body ?? {};

    if (!rawThoughts || typeof rawThoughts !== "string" || !rawThoughts.trim()) {
      res.status(400).json({ error: "Please write or dictate your thoughts first." });
      return;
    }

    const ai = getGeminiClient();
    const toneGuide = getToneInstruction(languageCode, languageName, pronounTone);

    const modeInstructions: Record<string, string> = {
      email:
        "Transform the user's raw messy thoughts into a clean, ready-to-send message or email (include a short subject line if appropriate for an email, otherwise direct message).",
      organize:
        "Reorganize these scattered, unfiltered thoughts into clear, coherent, natural prose without losing the user's authentic voice.",
      simplify:
        "Distill this long or overwhelming text into the core summary and the exact action items required from the user in short, crystal-clear bullet points.",
      start:
        "Break blank-page paralysis: provide a tiny 3-part outline plus a ready-to-use warm opening sentence so the user can start writing immediately.",
    };

    const styleInstructions: Record<string, string> = {
      friendly: "Use a warm, polite, friendly tone.",
      formal: "Use a respectful, polished, professional/formal tone.",
      concise: "Keep it ultra-concise, brief, and straight to the point.",
    };

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: rawThoughts.trim(),
      config: {
        systemInstruction: `You are the Writing Companion inside Focus Space (مساحة تركيز), helping people with ADHD turn messy thoughts into clear text. ${toneGuide}
Task mode: ${modeInstructions[mode] ?? modeInstructions.email}
Desired style: ${styleInstructions[tone] ?? styleInstructions.friendly}
Output only the finished helpful text cleanly without meta commentary or preambles.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const result = response.text?.trim();
    if (!result) {
      throw new Error("Could not generate text. Please try again.");
    }

    res.json({ result });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post("/api/translate-ui", async (req: Request, res: Response) => {
  try {
    const { targetLanguageName, targetLanguageCode, strings } = req.body ?? {};

    if (!targetLanguageName || !targetLanguageCode || !strings || typeof strings !== "object") {
      res.status(400).json({ error: "targetLanguageName, targetLanguageCode, and strings are required." });
      return;
    }

    const ai = getGeminiClient();
    const entries = Object.entries(strings as Record<string, string>);

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Translate every value in this JSON dictionary from English/Arabic into natural, warm, concise UI copy in ${targetLanguageName} (${targetLanguageCode}).
Preserve placeholders like {count}, {goal}, {remaining}, {percent}, {step}, {total}, {minutes} verbatim without translating placeholder names inside braces.
Return ONLY a JSON object with the exact same keys.

Input JSON:
${JSON.stringify(Object.fromEntries(entries))}`,
      config: {
        systemInstruction:
          "You are an expert UI/UX localizer for a calm ADHD focus application. Keep button labels very short and natural.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
      },
    });

    const translated = JSON.parse((response.text ?? "{}").trim());
    res.json({ translations: translated });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post("/api/extract-event", async (req: Request, res: Response) => {
  try {
    const {
      text,
      referenceDate,
      timeZone = "UTC",
      languageName = "Arabic",
      languageCode = "ar",
    } = req.body ?? {};

    if (!text || typeof text !== "string" || !text.trim()) {
      res.status(400).json({ error: "Event text is required." });
      return;
    }

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Extract calendar event details from the user's note:
"${text.trim()}"

Current local date/time context: ${referenceDate || new Date().toISOString()} (TimeZone: ${timeZone}).
Return the event summary and description in ${languageName} (${languageCode}).
If no date is mentioned, default to today's date in YYYY-MM-DD format.
If no time is mentioned, default to "09:00" in 24-hour HH:mm format.
Default durationMinutes to 60 if unspecified.`,
      config: {
        systemInstruction:
          "You are a helpful scheduling assistant. Extract clean event details accurately without inventing unrelated info.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Short clear title of the occasion or appointment." },
            date: { type: Type.STRING, description: "Date in YYYY-MM-DD format." },
            startTime: { type: Type.STRING, description: "Start time in 24-hour HH:mm format." },
            durationMinutes: { type: Type.INTEGER, description: "Duration in minutes (e.g. 30, 60, 90)." },
            location: { type: Type.STRING, description: "Location if mentioned, otherwise empty string." },
            description: { type: Type.STRING, description: "Short helpful note or context if any." },
          },
          required: ["summary", "date", "startTime", "durationMinutes"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({
      summary: String(parsed.summary || text.trim()),
      date: String(parsed.date || new Date().toISOString().slice(0, 10)),
      startTime: String(parsed.startTime || "09:00"),
      durationMinutes: Number(parsed.durationMinutes) || 60,
      location: String(parsed.location || ""),
      description: String(parsed.description || ""),
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Focus Space server listening on http://localhost:${PORT}`);
  });
}

startServer();
