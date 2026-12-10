import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";
import { GoogleGenAI } from "@google/genai";

export const chatRouter = Router();

const env = getGeminiKey();

const ai = new GoogleGenAI({ apikey: env.gemini_api_key });

chatRouter.get("/general", async (req, res) => {
  const interactions = await ai.interactions.create({
    model: env.gemini_model,
    input: "Explain how AI works.",
  });
  console.log(interactions.output_text);
  res.send({
    message: interactions.output_text,
  });
});
chatRouter.get("/stream", async (req, res) => {
  const stream = await ai.interactions.create({
    model: env.gemini_model,
    input: "Explain how AI works in one line.",
    stream: true,
  });
  for await (const event of stream) {
    console.log(event);
  }
  res.end();
});
