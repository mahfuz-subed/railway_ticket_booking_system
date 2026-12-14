import { GoogleGenAI } from "@google/genai";

import { getGeminiKey } from "../../config/env.ts";
import { bookingsCollection } from "../booking/booking.model.ts";
import { findMatchingFaq } from "./chat.faq.ts";
import { detectBookingIntent } from "./chat.intent.ts";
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
  let input: string;

  if (detectBookingIntent(trimmed)) {
    const booking = await bookingsCollection.findOne(
      { ownerId },
      { projection: { _id: 0 }, sort: { createdAt: -1 } },
    );
    input = booking
      ? `You are the railway ticketing assistant. Answer using only this passenger's latest booking record. Do not invent facts about other bookings.\nLatest booking: ${JSON.stringify({ reference: booking.reference, status: booking.status, trainNumber: booking.trainNumber, journeyDate: booking.journeyDate, class: booking.class, seatNumbers: booking.seatNumbers, createdAt: booking.createdAt.toISOString() })}\nIf the passenger asks for a transaction id, say that the gateway transaction id is not stored by the system and give the booking reference instead.\nPassenger question: ${trimmed}`
      : `You are the railway ticketing assistant. The passenger has no bookings yet. Answer briefly and do not invent a booking.\nPassenger question: ${trimmed}`;
  } else {
    const faq = findMatchingFaq(trimmed);
    input = faq
      ? `You are the railway ticketing assistant. Answer the passenger's question using only the official FAQ entry below. Do not invent policies or details that are not in the FAQ.\n\nOfficial FAQ question: ${faq.question}\nOfficial FAQ answer: ${faq.answer}\n\nPassenger question: ${trimmed}`
      : trimmed;
  }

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
