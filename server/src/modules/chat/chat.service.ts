import { GoogleGenAI } from "@google/genai";

import { getGeminiKey } from "../../config/env.ts";
import { findMatchingFaq } from "./chat.faq.ts";
import { ChatError, chatsCollection, type CreatedChat } from "./chat.model.ts";

const MAX_TEXT_LENGTH = 2000;

const createChat = async (text: string, ownerId: string): Promise<CreatedChat> => {
  const trimmed = text.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_TEXT_LENGTH) {
    throw new ChatError(422, "VALIDATION_FAILED", "Enter a message of 1 to 2000 characters.");
  }

  const config = getGeminiKey();
  if (!config.gemini_api_key || !config.gemini_model) {
    throw new ChatError(500, "CHAT_NOT_CONFIGURED", "Chat is not configured on the server.");
  }

  const ai = new GoogleGenAI({ apiKey: config.gemini_api_key });
  const faq = findMatchingFaq(trimmed);
  const input = faq
    ? `You are the railway ticketing assistant. Answer the passenger's question using only the official FAQ entry below. Do not invent policies or details that are not in the FAQ.\n\nOfficial FAQ question: ${faq.question}\nOfficial FAQ answer: ${faq.answer}\n\nPassenger question: ${trimmed}`
    : trimmed;

  try {
    const result = await ai.interactions.create({
      model: config.gemini_model,
      input,
    });
    const reply = result.output_text?.trim();
    if (!reply) {
      throw new ChatError(502, "AI_ERROR", "The chat service could not answer right now.");
    }

    await chatsCollection.insertOne({
      ownerId,
      text: trimmed,
      reply,
      model: config.gemini_model,
      createdAt: new Date(),
    });

    return { message: reply };
  } catch (error) {
    if (error instanceof ChatError) {
      throw error;
    }
    process.stderr.write(
      `${JSON.stringify({ level: "error", message: "Gemini request failed" })}\n`,
    );
    throw new ChatError(502, "AI_ERROR", "The chat service could not answer right now.");
  }
};

export default { createChat };
