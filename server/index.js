import "dotenv/config";
import cors from "cors";
import express from "express";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const port = process.env.PORT || 3001;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const client = process.env.GITHUB_TOKEN
  ? new OpenAI({
      apiKey: process.env.GITHUB_TOKEN,
      baseURL: "https://models.github.ai/inference",
    })
  : null;

app.post("/api/chat", async (req, res) => {
  if (!client) {
    return res.status(500).json({
      error: "GITHUB_TOKEN is missing. Copy .env.example to .env and add a GitHub token.",
    });
  }

  const { messages = [], code = "", language = "" } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages is required" });
  }

  const systemPrompt = `You are an expert coding assistant. Help the user write, review, debug, and explain code clearly.
Prefer complete, correct, maintainable solutions. Provide code in fenced blocks with the correct language.
If the selected language or code context is supplied, use it.
Do not claim that code was executed unless it was.${language ? ` Selected language: ${language}.` : ""}`;

  try {
    const completion = await client.chat.completions.create({
      model: process.env.GITHUB_MODEL || "openai/gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        ...(code ? [{ role: "user", content: `Current code context:\n\`\`\`${language || ""}\n${code}\n\`\`\`` }] : []),
        ...messages,
      ],
      temperature: 0.2,
      max_tokens: 4096,
    });

    res.json({ reply: completion.choices[0]?.message?.content || "" });
  } catch (error) {
    const message =
      error?.response?.data?.error?.message ||
      error?.error?.message ||
      error?.message ||
      "GitHub Models request failed";
    res.status(502).json({ error: message });
  }
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../client/dist")));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(__dirname, "../client/dist/index.html"));
  });
}

app.listen(port, () => {
  console.log(`coding-ai server listening on http://localhost:${port}`);
});
