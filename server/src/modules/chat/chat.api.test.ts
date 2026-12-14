import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionActor: vi.fn(),
  getGeminiKey: vi.fn(),
  interactionsCreate: vi.fn(),
  insertOne: vi.fn(),
  findOne: vi.fn(),
}));

vi.mock("../auth/session.ts", () => ({
  default: { getSessionActor: mocks.getSessionActor },
}));

vi.mock("../../config/env.ts", () => ({
  getGeminiKey: mocks.getGeminiKey,
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    interactions = { create: mocks.interactionsCreate };
  },
}));

vi.mock("./chat.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./chat.model.ts")>();
  return { ...actual, chatsCollection: { insertOne: mocks.insertOne } };
});

vi.mock("../booking/booking.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../booking/booking.model.ts")>();
  return { ...actual, bookingsCollection: { findOne: mocks.findOne } };
});

let app: Express;

beforeAll(async () => {
  process.env.BETTER_AUTH_SECRET = "test-only-secret";
  process.env.BETTER_AUTH_URL = "http://localhost:5000";
  process.env.CLIENT_ORIGIN = "http://localhost:3000";
  const imported = await import("../../app.ts");
  app = imported.default;
});

afterAll(() => {
  delete process.env.BETTER_AUTH_SECRET;
  delete process.env.BETTER_AUTH_URL;
  delete process.env.CLIENT_ORIGIN;
});

beforeEach(() => {
  mocks.getSessionActor.mockReset();
  mocks.getGeminiKey.mockReset();
  mocks.interactionsCreate.mockReset();
  mocks.insertOne.mockReset();
  mocks.findOne.mockReset();
  mocks.findOne.mockResolvedValue(null);
  mocks.getSessionActor.mockResolvedValue({
    id: "user_passenger_1",
    email: "rahim@example.com",
    role: "passenger",
  });
  mocks.getGeminiKey.mockReturnValue({
    gemini_api_key: "test-key",
    gemini_model: "test-model",
  });
  mocks.interactionsCreate.mockResolvedValue({ output_text: "AI answer" });
  mocks.insertOne.mockResolvedValue({ acknowledged: true });
});

function chatRequest(body: Record<string, unknown>, withOrigin = true) {
  const req = request(app).post("/api/v1/chats");
  if (withOrigin) {
    req.set("Origin", "http://localhost:3000");
  }
  return req.send(body);
}

describe("POST /api/v1/chats", () => {
  it("saves the chat and returns the reply for a passenger", async () => {
    const response = await chatRequest({ text: "  Hello  " });

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({ message: "AI answer" });
    expect(typeof response.body.meta.requestId).toBe("string");
    expect(mocks.interactionsCreate).toHaveBeenCalledWith({
      model: "test-model",
      input: "Hello",
    });
    expect(mocks.insertOne).toHaveBeenCalledWith({
      ownerId: "user_passenger_1",
      text: "Hello",
      reply: "AI answer",
      model: "test-model",
      createdAt: expect.any(Date),
    });
  });

  it("rejects a guest", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await chatRequest({ text: "Hello" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.interactionsCreate).not.toHaveBeenCalled();
  });

  it("rejects a non-passenger", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_admin_1",
      email: "admin@example.com",
      role: "admin",
    });

    const response = await chatRequest({ text: "Hello" });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.interactionsCreate).not.toHaveBeenCalled();
  });

  it("rejects empty text before calling Gemini", async () => {
    const response = await chatRequest({ text: "   " });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(mocks.interactionsCreate).not.toHaveBeenCalled();
  });

  it("rejects a request without an allowed Origin", async () => {
    const response = await chatRequest({ text: "Hello" }, false);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_REJECTED");
    expect(mocks.interactionsCreate).not.toHaveBeenCalled();
  });

  it("returns 500 when Gemini is not configured", async () => {
    mocks.getGeminiKey.mockReturnValue({
      gemini_api_key: undefined,
      gemini_model: undefined,
    });

    const response = await chatRequest({ text: "Hello" });

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe("CHAT_NOT_CONFIGURED");
    expect(mocks.interactionsCreate).not.toHaveBeenCalled();
  });

  it("returns 502 and saves nothing when Gemini has no output", async () => {
    mocks.interactionsCreate.mockResolvedValue({ output_text: undefined });

    const response = await chatRequest({ text: "Hello" });

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe("AI_ERROR");
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("sends matching FAQ policy text to Gemini", async () => {
    const response = await chatRequest({ text: "Do you have a refund policy?" });

    expect(response.status).toBe(201);
    expect(mocks.interactionsCreate).toHaveBeenCalledWith({
      model: "test-model",
      input: expect.stringContaining(
        "We do not have a refund policy. Refunds are not supported in this system.",
      ),
    });
  });

  it("sends the raw question when no FAQ matches", async () => {
    const response = await chatRequest({ text: "What is the capital of France?" });

    expect(response.status).toBe(201);
    expect(mocks.interactionsCreate).toHaveBeenCalledWith({
      model: "test-model",
      input: "What is the capital of France?",
    });
  });

  it("answers from the passenger's own latest booking", async () => {
    mocks.findOne.mockResolvedValue({
      reference: "RTB-20261210-ABC234",
      status: "paid",
      trainNumber: "T101",
      journeyDate: "2026-12-10",
      class: "AC",
      seatNumbers: ["11", "13"],
      createdAt: new Date("2026-12-06T06:00:00.000Z"),
    });

    const response = await chatRequest({ text: "What is my latest booking?" });

    expect(response.status).toBe(201);
    expect(mocks.findOne).toHaveBeenCalledWith(
      { ownerId: "user_passenger_1" },
      { projection: { _id: 0 }, sort: { createdAt: -1 } },
    );
    expect(mocks.interactionsCreate).toHaveBeenCalledWith({
      model: "test-model",
      input: expect.stringContaining("RTB-20261210-ABC234"),
    });
  });

  it("says the transaction id is not stored and gives the reference", async () => {
    mocks.findOne.mockResolvedValue({
      reference: "RTB-20261210-ABC234",
      status: "paid",
      trainNumber: "T101",
      journeyDate: "2026-12-10",
      class: "AC",
      seatNumbers: ["11"],
      createdAt: new Date("2026-12-06T06:00:00.000Z"),
    });

    const response = await chatRequest({ text: "Give me my transaction id" });

    expect(response.status).toBe(201);
    expect(mocks.interactionsCreate).toHaveBeenCalledWith({
      model: "test-model",
      input: expect.stringContaining("transaction id is not stored"),
    });
  });

  it("answers that the passenger has no bookings", async () => {
    const response = await chatRequest({ text: "Show my last booking receipt" });

    expect(response.status).toBe(201);
    expect(mocks.interactionsCreate).toHaveBeenCalledWith({
      model: "test-model",
      input: expect.stringContaining("no bookings yet"),
    });
  });
});
