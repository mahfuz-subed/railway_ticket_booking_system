import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionActor: vi.fn(),
  insertOne: vi.fn(),
  find: vi.fn(),
  toArray: vi.fn(),
  stationFind: vi.fn(),
  stationToArray: vi.fn(),
}));

vi.mock("../auth/session.ts", () => ({
  default: { getSessionActor: mocks.getSessionActor },
}));

vi.mock("./train.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./train.model.ts")>();
  return {
    ...actual,
    trainCollection: {
      insertOne: mocks.insertOne,
      find: mocks.find,
    },
    stationsCollection: {
      find: mocks.stationFind,
    },
  };
});

let app: Express;

beforeAll(async () => {
  process.env.BETTER_AUTH_SECRET = "test-only-secret";
  process.env.BETTER_AUTH_URL = "http://localhost:5000";
  const imported = await import("../../app.ts");
  app = imported.default;
});

afterAll(() => {
  delete process.env.BETTER_AUTH_SECRET;
  delete process.env.BETTER_AUTH_URL;
});

beforeEach(() => {
  mocks.getSessionActor.mockReset();
  mocks.insertOne.mockReset();
  mocks.find.mockReset();
  mocks.toArray.mockReset();
  mocks.stationFind.mockReset();
  mocks.stationToArray.mockReset();
  mocks.find.mockReturnValue({ toArray: mocks.toArray });
  mocks.stationFind.mockReturnValue({ toArray: mocks.stationToArray });
  mocks.stationToArray.mockResolvedValue([]);

  mocks.getSessionActor.mockResolvedValue({
    id: "user_operator_1",
    email: "operator@example.com",
    role: "operator",
  });
  mocks.insertOne.mockResolvedValue({ acknowledged: true });
});

const validBody = {
  number: "T101",
  name: "Intercity 101",
  acFareBdt: "325.00",
  nonAcFareBdt: "250.00",
  stops: [
    { stationCode: "DAC", departureTime: "08:00" },
    { stationCode: "CHT", arrivalTime: "11:40", departureTime: "12:05" },
  ],
};

const createTrainRequest = (
  body: Record<string, unknown> = validBody,
  origin: string | null = "http://localhost:3000",
) => {
  const req = request(app).post("/api/v1/trains");
  if (origin !== null) {
    req.set("Origin", origin);
  }
  return req.send(body);
};

describe("POST /api/v1/trains", () => {
  it("creates a train for an operator, sets Location, and ignores client createdBy", async () => {
    const response = await createTrainRequest({
      ...validBody,
      createdBy: "attacker_id",
      timezone: "UTC",
    });

    expect(response.status).toBe(201);
    expect(response.headers.location).toBe("/api/v1/trains/T101");
    expect(response.body.data).toMatchObject({
      number: "T101",
      name: "Intercity 101",
      timezone: "Asia/Dhaka",
      utcOffset: "+06:00",
      classes: [
        { class: "AC", fareBdtMinor: 32500 },
        { class: "NON_AC", fareBdtMinor: 25000 },
      ],
      stops: [
        { stationCode: "DAC", order: 1, departureTime: "08:00" },
        { stationCode: "CHT", order: 2, arrivalTime: "11:40", departureTime: "12:05" },
      ],
      createdBy: "user_operator_1",
    });
    expect("_id" in response.body.data).toBe(false);
    expect(typeof response.body.meta.requestId).toBe("string");
  });

  it("allows an admin to create a train", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_admin_1",
      email: "admin@example.com",
      role: "admin",
    });

    const response = await createTrainRequest();

    expect(response.status).toBe(201);
    expect(response.body.data.createdBy).toBe("user_admin_1");
  });

  it("rejects an unauthenticated request with 401 AUTH_REQUIRED", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await createTrainRequest();

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("rejects a passenger with 403 ROLE_FORBIDDEN", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_passenger_1",
      email: "passenger@example.com",
      role: "passenger",
    });

    const response = await createTrainRequest();

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("rejects a request without an allowed Origin header with 403 CSRF_REJECTED", async () => {
    const response = await createTrainRequest(validBody, null);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_REJECTED");
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("returns 409 TRAIN_NUMBER_TAKEN on duplicate train number", async () => {
    mocks.insertOne.mockRejectedValue({ code: 11000 });

    const response = await createTrainRequest();

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("TRAIN_NUMBER_TAKEN");
  });

  it("returns 422 VALIDATION_FAILED for invalid train number", async () => {
    const response = await createTrainRequest({ ...validBody, number: "bad" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("returns 422 VALIDATION_FAILED for fewer than two stops or duplicate stations", async () => {
    const tooFew = await createTrainRequest({
      ...validBody,
      stops: [{ stationCode: "DAC", departureTime: "08:00" }],
    });
    expect(tooFew.status).toBe(422);
    expect(tooFew.body.error.code).toBe("VALIDATION_FAILED");

    const duplicate = await createTrainRequest({
      ...validBody,
      stops: [
        { stationCode: "DAC", departureTime: "08:00" },
        { stationCode: "DAC", arrivalTime: "10:00" },
      ],
    });
    expect(duplicate.status).toBe(422);
    expect(duplicate.body.error.code).toBe("VALIDATION_FAILED");
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("returns 422 VALIDATION_FAILED for negative fares", async () => {
    const response = await createTrainRequest({ ...validBody, acFareBdt: "-5" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/trains", () => {
  it("returns filtered trains matching origin before destination", async () => {
    mocks.toArray.mockResolvedValue([
      {
        number: "T101",
        name: "Subarna Express",
        timezone: "Asia/Dhaka",
        utcOffset: "+06:00",
        classes: [{ class: "AC", fareBdtMinor: 45000 }],
        stops: [
          { stationCode: "DAC", order: 1, departureTime: "07:00" },
          { stationCode: "CHT", order: 2, arrivalTime: "12:20" },
        ],
      },
      {
        number: "T102",
        name: "Sonar Bangla Express",
        timezone: "Asia/Dhaka",
        utcOffset: "+06:00",
        classes: [{ class: "AC", fareBdtMinor: 46000 }],
        stops: [
          { stationCode: "CHT", order: 1, departureTime: "17:00" },
          { stationCode: "DAC", order: 2, arrivalTime: "22:15" },
        ],
      },
    ]);

    const response = await request(app).get(
      "/api/v1/trains?origin=dac&destination=cht&date=2026-12-10",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].number).toBe("T101");
  });

  it("supports partial station name and origin-only queries", async () => {
    mocks.stationToArray.mockResolvedValue([{ code: "DAC" }]);
    mocks.toArray.mockResolvedValue([
      {
        number: "T101",
        name: "Subarna Express",
        timezone: "Asia/Dhaka",
        utcOffset: "+06:00",
        classes: [{ class: "AC", fareBdtMinor: 45000 }],
        stops: [
          { stationCode: "DAC", order: 1, departureTime: "07:00" },
          { stationCode: "CHT", order: 2, arrivalTime: "12:20" },
        ],
      },
      {
        number: "T105",
        name: "Padma Express",
        timezone: "Asia/Dhaka",
        utcOffset: "+06:00",
        classes: [{ class: "AC", fareBdtMinor: 41000 }],
        stops: [
          { stationCode: "RAJ", order: 1, departureTime: "07:40" },
          { stationCode: "ISH", order: 2, arrivalTime: "09:15" },
        ],
      },
    ]);

    const response = await request(app).get("/api/v1/trains?origin=Dhaka");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].number).toBe("T101");
  });

  it("returns 422 VALIDATION_FAILED when origin and destination are the same", async () => {
    const response = await request(app).get("/api/v1/trains?origin=DAC&destination=DAC");

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
  });
});
