import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined in the environment. AI advisor feature will operate in demo/fallback mode.");
}

// Pediatric and Growth advice Chat endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { babyInfo, message, chatHistory } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    // Construct professional, warm, pediatric advice system instructions
    const systemInstruction = `You are a warm, reassuring, and highly knowledgeable Indonesian/WHO pediatric specialist and child development expert.
Your goal is to help modern parents understand their baby's growth and development based on WHO and Indonesian KMS (Kartu Menuju Sehat) standards.
The user is tracking a baby with the following details:
- Name: ${babyInfo?.name || "the baby"}
- Birthdate: ${babyInfo?.birthdate || "Not provided"}
- Current Age: ${babyInfo?.ageText || "Not specified"}
- Current Metrics: Weight: ${babyInfo?.weight || "not tracked"} kg, Length: ${babyInfo?.length || "not tracked"} cm, Head Circumference: ${babyInfo?.headCirc || "not tracked"} cm.

When parents share measurements or ask questions:
1. Reassert if their baby is roughly on track relative to average WHO/KMS benchmarks (e.g. Weight at birth normally doubles in 5 months, trebles in 1 year. Length increases by 25cm in the first year).
2. Give actionable, friendly tips suited to their baby's age and milestones.
3. Keep notifications encouraging and stress-free. Avoid unnecessarily alarmist language, but clearly advise consulting a real pediatrician if measurements are drastically off standard KMS trajectories or if there are red flag symptoms (e.g., severe lethargy, high persistent fever, low stool output, lack of eye contact by 3 months).
4. Since this is an app for Indonesian parents, feel free to friendly reference Kemenkes RI/KMS guidelines or local vaccines (e.g., BCG, Polio, DPT-HB-Hib, PCV, MMR) while maintaining international standards.
5. Keep answers split nicely into structured paragraphs or simple bullet points so it is very easy to read on mobile. Avoid overly dense blocks of text.
6. Speak in a compassionate, loving expert tone (like a supportive doctor/nurse).
`;

    if (!ai) {
      // Offline fallback mode when Gemini key is not set
      return res.json({
        text: `[Advisor Demo Mode] Hello there! To consult the AI pediatric advisor, please configure your GEMINI_API_KEY in the Secrets panel. 

Based on ${babyInfo?.name || "Budi"}'s age (${babyInfo?.ageText || "4 months"}), here is some standard guidance:
1. **Feeding & Growth**: Continue exclusive breastfeeding or formula feeding until 6 months.
2. **Growth Track**: Babies normally gain about 150-200g per week in their first 4 months.
3. **Vaccination**: Ensure BCG, Polio 1-4, and DPT-HB-Hib series are completed on schedule.
4. **Milestone**: At this age, babies usually start holding their head steady, laughing, and reaching for toys.

Let me know if you would like to run a full simulation after configuring the API key!`
      });
    }

    // Convert client chat history to the format Gemini expects or use a prompt wrapper representing history
    const historyPrompt = chatHistory && chatHistory.length > 0
      ? chatHistory.map((h: any) => `${h.sender === "user" ? "User" : "Advisor"}: ${h.text}`).join("\n") + `\nUser: ${message}`
      : message;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: historyPrompt,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error in /api/chat:", error);
    res.status(500).json({ error: "Failed to generate AI advice", details: error.message });
  }
});

// Serve Vite frontend
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express dev server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});

