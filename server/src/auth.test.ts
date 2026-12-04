import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let app: Express;

beforeAll(async () => {
  process.env.BETTER_AUTH_SECRET = "test-only-secret";
  process.env.BETTER_AUTH_URL = "http://localhost:5000";
  const imported = await import("./app.ts");
  app = imported.default;
});

afterAll(() => {
  delete process.env.BETTER_AUTH_SECRET;
  delete process.env.BETTER_AUTH_URL;
});

describe("Better Auth routes", () => {
  it("answers a session lookup without a cookie", async () => {
    const response = await request(app).get("/api/auth/get-session");
    expect(response.status).toBe(200);
  });

  it("rejects a signup with a short password", async () => {
    const response = await request(app).post("/api/auth/sign-up/email").send({
      name: "Test Passenger",
      email: "test-passenger@example.com",
      password: "short",
    });
    expect(response.status).toBe(400);
  });
});
