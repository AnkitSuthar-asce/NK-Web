import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_MODES = new Set(["identify", "count", "ocr"]);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function buildVisionPrompt(mode: string, notes: string): {
  systemInstruction: string;
  userPrompt: string;
  schema: Record<string, unknown>;
} {
  const extraContext = notes
    ? `Additional yard context from the user: "${notes}".`
    : "No extra notes provided.";

  if (mode === "count") {
    return {
      systemInstruction:
        "You are a veteran timber yard measurer and lumber inspector. Carefully count every visible round log end-face, plank, or plywood sheet in the photo. Group rows mentally from top to bottom or left to right so you do not double-count or miss edge pieces. Return strictly valid JSON matching the schema.",
      userPrompt: `Inspect this timber stack photograph and count the visible logs, planks, or sheets. Report row-by-row breakdown in rowBreakdown (e.g. "Row 1 (top): 4 logs"), estimate visible end-face species/condition, note any obvious checks/cracks/rot, and suggest realistic unit handling notes. ${extraContext}`,
      schema: {
        type: "object",
        properties: {
          mode: { type: "string" },
          summary: { type: "string" },
          species: { type: "string" },
          grade: { type: "string" },
          confidence: { type: "string", enum: ["High", "Medium", "Low"] },
          estimatedCount: { type: "integer" },
          unitLabel: { type: "string" },
          rowBreakdown: { type: "array", items: { type: "string" } },
          defects: { type: "array", items: { type: "string" } },
          surfaceCondition: { type: "string" },
          recommendedUses: { type: "array", items: { type: "string" } },
          suggestedRateNote: { type: "string" },
          extractedItems: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                kind: { type: "string", enum: ["log", "sawn", "sheet"] },
                thicknessIn: { type: "number" },
                widthIn: { type: "number" },
                girthIn: { type: "number" },
                lengthFt: { type: "number" },
                qty: { type: "number" },
                rate: { type: "number" },
              },
              required: ["label", "kind", "qty"],
            },
          },
        },
        required: [
          "mode",
          "summary",
          "species",
          "grade",
          "confidence",
          "estimatedCount",
          "unitLabel",
          "rowBreakdown",
          "defects",
          "surfaceCondition",
          "recommendedUses",
          "suggestedRateNote",
          "extractedItems",
        ],
      },
    };
  }

  if (mode === "ocr") {
    return {
      systemInstruction:
        "You are an expert OCR reader specializing in sawmill and timber yard handwritten measurement slips, tally sheets, and carpenter bills. Extract every readable measurement row accurately. Convert fractions carefully to decimals. Do not invent measurements that are not visible. Return strictly valid JSON matching the schema.",
      userPrompt: `Read this measurement slip, tally book, or lumber invoice image. Extract each wood item row into extractedItems using kind='log' (when girth is listed), 'sawn' (when thickness x width x length is listed), or 'sheet' (for plywood/flush door sizes in ft). If dimensions are unreadable, put what you can read in summary and rowBreakdown. ${extraContext}`,
      schema: {
        type: "object",
        properties: {
          mode: { type: "string" },
          summary: { type: "string" },
          species: { type: "string" },
          grade: { type: "string" },
          confidence: { type: "string", enum: ["High", "Medium", "Low"] },
          estimatedCount: { type: "integer" },
          unitLabel: { type: "string" },
          rowBreakdown: { type: "array", items: { type: "string" } },
          defects: { type: "array", items: { type: "string" } },
          surfaceCondition: { type: "string" },
          recommendedUses: { type: "array", items: { type: "string" } },
          suggestedRateNote: { type: "string" },
          extractedItems: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                kind: { type: "string", enum: ["log", "sawn", "sheet"] },
                thicknessIn: { type: "number" },
                widthIn: { type: "number" },
                girthIn: { type: "number" },
                lengthFt: { type: "number" },
                qty: { type: "number" },
                rate: { type: "number" },
              },
              required: ["label", "kind", "qty"],
            },
          },
        },
        required: [
          "mode",
          "summary",
          "species",
          "grade",
          "confidence",
          "estimatedCount",
          "unitLabel",
          "rowBreakdown",
          "defects",
          "surfaceCondition",
          "recommendedUses",
          "suggestedRateNote",
          "extractedItems",
        ],
      },
    };
  }

  return {
    systemInstruction:
      "You are a senior wood anatomist and timber grading specialist for sawmills and carpentry workshops. Examine grain figure, heartwood/sapwood color, pore texture, knots, checks, warping, borer holes, or finishing condition. If multiple distinct planks/species appear side-by-side, list each plank in rowBreakdown. Return strictly valid JSON matching the schema.",
    userPrompt: `Identify the wood species shown in this image (if multiple planks are shown, name the group in species and list each individual plank in rowBreakdown). Assess lumber grade, visible defects (knots, splits, sapwood, checks, decay), surface condition, best woodworking applications, and practical pricing notes. ${extraContext}`,
    schema: {
      type: "object",
      properties: {
        mode: { type: "string" },
        summary: { type: "string" },
        species: { type: "string" },
        grade: { type: "string" },
        confidence: { type: "string", enum: ["High", "Medium", "Low"] },
        estimatedCount: { type: "integer" },
        unitLabel: { type: "string" },
        rowBreakdown: { type: "array", items: { type: "string" } },
        defects: { type: "array", items: { type: "string" } },
        surfaceCondition: { type: "string" },
        recommendedUses: { type: "array", items: { type: "string" } },
        suggestedRateNote: { type: "string" },
        extractedItems: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              kind: { type: "string", enum: ["log", "sawn", "sheet"] },
              thicknessIn: { type: "number" },
              widthIn: { type: "number" },
              girthIn: { type: "number" },
              lengthFt: { type: "number" },
              qty: { type: "number" },
              rate: { type: "number" },
            },
            required: ["label", "kind", "qty"],
          },
        },
      },
      required: [
        "mode",
        "summary",
        "species",
        "grade",
        "confidence",
        "estimatedCount",
        "unitLabel",
        "rowBreakdown",
        "defects",
        "surfaceCondition",
        "recommendedUses",
        "suggestedRateNote",
        "extractedItems",
      ],
    },
  };
}

function normalizeMimeType(mime: string): string {
  const lowered = mime.toLowerCase().trim();
  return lowered === "image/jpg" ? "image/jpeg" : lowered;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("400") && raw.toLowerCase().includes("api key")) {
    return {
      status: 400,
      message: "The server GEMINI_API_KEY appears invalid. Check your key in Settings > Secrets or your local .env file.",
    };
  }
  if (raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "Permission denied for the configured Gemini API key. Verify key access in Settings > Secrets or your .env file.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "API quota exceeded. Wait briefly and try again, or verify your Gemini billing quota.",
    };
  }
  return {
    status: 500,
    message: `AI vision analysis failed: ${raw.slice(0, 220)}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "16mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      visionConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post("/api/vision/analyze", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "AI Vision is not configured on this server. Add GEMINI_API_KEY to your .env file (or Settings > Secrets when hosted) and restart.",
      });
      return;
    }

    const body = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      mode?: unknown;
      notes?: unknown;
    };

    const imageBase64 = typeof body?.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const rawMime = typeof body?.mimeType === "string" ? body.mimeType : "image/jpeg";
    const mimeType = normalizeMimeType(rawMime);
    const mode = typeof body?.mode === "string" ? body.mode.trim() : "identify";
    const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 500) : "";

    if (!imageBase64 || imageBase64.length < 64) {
      res.status(400).json({ error: "Please upload or capture a valid image before analyzing." });
      return;
    }
    if (imageBase64.length > 14_000_000) {
      res.status(413).json({ error: "Image is too large. Please use an image under 10 MB." });
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(rawMime.toLowerCase().trim())) {
      res.status(400).json({ error: "Unsupported image format. Use JPEG, PNG, WebP, or GIF." });
      return;
    }
    if (!ALLOWED_MODES.has(mode)) {
      res.status(400).json({ error: "Invalid analysis mode selected." });
      return;
    }

    const cleanedBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
    const { systemInstruction, userPrompt, schema } = buildVisionPrompt(mode, notes);

    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data: cleanedBase64,
          },
          {
            type: "text",
            text: userPrompt,
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema,
        },
        store: false,
      });

      const outputText = interaction.output_text?.trim();
      if (!outputText) {
        res.status(502).json({
          error: "The vision model returned an empty response. Try a clearer, well-lit image.",
        });
        return;
      }

      const parsed = JSON.parse(outputText) as Record<string, unknown>;
      res.json({
        result: {
          ...parsed,
          mode,
          analyzedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (req, res, next) => {
        if (req.path.startsWith("/api/")) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`NK Wood server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start NK Wood server:", err);
  process.exit(1);
});
