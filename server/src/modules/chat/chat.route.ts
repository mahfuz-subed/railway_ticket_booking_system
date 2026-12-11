import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import { body, validationResult } from "express-validator";
import { GoogleGenAI } from "@google/genai";

import { getGeminiKey } from "../../config/env.ts";
import requireOrigin from "../../middlewares/require-origin.ts";
import chatController from "./chat.controller.ts";
import { ChatError } from "./chat.model.ts";

export const chatRouter = Router();

function getAi() {
  const config = getGeminiKey();
  if (!config.gemini_api_key || !config.gemini_model) {
    throw new ChatError(500, "CHAT_NOT_CONFIGURED", "Chat is not configured on the server.");
  }
  return {
    ai: new GoogleGenAI({ apiKey: config.gemini_api_key }),
    model: config.gemini_model,
  };
}

function validateRequest(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    next();
    return;
  }

  res.status(422).json({ error: { code: "VALIDATION_FAILED", message: "Invalid request." } });
}

chatRouter.post(
  "/",
  requireOrigin,
  body("text").isString().trim().isLength({ min: 1, max: 2000 }),
  validateRequest,
  chatController.createChat,
);

chatRouter.get("/general", async (req, res, next) => {
  try {
    const { ai, model } = getAi();
    const interaction = await ai.interactions.create({
      model,
      input: "Explain how AI works.",
    });
    process.stdout.write(
      `${JSON.stringify({ level: "info", message: "Chat demo reply", reply: interaction.output_text })}\n`,
    );
    res.send({ message: interaction.output_text });
  } catch (error) {
    next(error);
  }
});

chatRouter.get("/stream", async (req, res, next) => {
  try {
    const { ai, model } = getAi();
    const stream = await ai.interactions.create({
      model,
      input: "Explain how AI works in one line.",
      stream: true,
    });
    for await (const event of stream) {
      process.stdout.write(
        `${JSON.stringify({ level: "info", message: "Chat stream event", event_type: event.event_type })}\n`,
      );
    }
    res.end();
  } catch (error) {
    next(error);
  }
});
