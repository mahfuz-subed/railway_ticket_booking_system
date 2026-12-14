import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionActor: vi.fn(),
  insertOne: vi.fn(),
  findOne: vi.fn(),
  find: vi.fn(),
  sort: vi.fn(),
  toArray: vi.fn(),
}));

vi.mock("../auth/session.ts", () => ({
  default: { getSessionActor: mocks.getSessionActor },
}));

vi.mock("./booking.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./booking.model.ts")>();
  return {
    ...actual,
    bookingsCollection: {
      insertOne: mocks.insertOne,
      findOne: mocks.findOne,
      find: mocks.find,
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
  mocks.findOne.mockReset();
  mocks.find.mockReset();
  mocks.sort.mockReset();
  mocks.toArray.mockReset();
  mocks.find.mockReturnValue({ sort: mocks.sort });
  mocks.sort.mockReturnValue({ toArray: mocks.toArray });
  mocks.toArray.mockResolvedValue([
    {
      reference: "RTB-20261210-ABC234",
      ownerId: "user_passenger_1",
      trainNumber: "T101",
      journeyDate: "2026-12-10",
      class: "AC",
      seatNumbers: ["11", "13"],
      status: "paid",
      createdAt: new Date("2026-12-06T06:00:00.000Z"),
      updatedAt: new Date("2026-12-07T09:00:00.000Z"),
    },
    {
      reference: "RTB-20261205-ABC235",
      ownerId: "user_passenger_1",
      trainNumber: "T102",
      journeyDate: "2026-12-05",
      class: "NON_AC",
      seatNumbers: ["4"],
      status: "unpaid",
      createdAt: new Date("2026-12-05T06:00:00.000Z"),
      updatedAt: new Date("2026-12-05T06:00:00.000Z"),
    },
  ]);
  mocks.getSessionActor.mockResolvedValue({
    id: "user_passenger_1",
    email: "passenger@example.com",
    role: "passenger",
  });
  mocks.insertOne.mockResolvedValue({ acknowledged: true });
  mocks.findOne.mockResolvedValue({
    reference: "RTB-20261210-ABC234",
    ownerId: "user_passenger_1",
    trainNumber: "T101",
    journeyDate: "2026-12-10",
    class: "AC",
    seatNumbers: ["11", "13"],
    status: "unpaid",
    createdAt: new Date("2026-12-06T06:00:00.000Z"),
    updatedAt: new Date("2026-12-06T06:00:00.000Z"),
  });
});

describe("POST /api/v1/bookings", () => {
  it("saves the booking as unpaid with server-derived identity and reference", async () => {
    const response = await request(app)
      .post("/api/v1/bookings")
      .set("Origin", "http://localhost:3000")
      .send({
        trainNumber: "t101",
        journeyDate: "2026-12-10",
        class: "AC",
        seatNumbers: ["11", "13"],
        status: "paid",
        ownerId: "attacker_id",
        reference: "RTB-20261210-AAAAAA",
      });

    expect(response.status).toBe(201);
    expect(response.headers.location).toMatch(/^\/api\/v1\/bookings\/RTB-20261210-[A-Z2-9]{6}$/);
    expect(response.body.data).toMatchObject({
      status: "unpaid",
      trainNumber: "T101",
      journeyDate: "2026-12-10",
      class: "AC",
      seatNumbers: ["11", "13"],
    });
    expect(response.body.data.reference).toMatch(/^RTB-20261210-[A-Z2-9]{6}$/);
    expect(response.body.data.ownerId).toBeUndefined();
    expect("_id" in response.body.data).toBe(false);
    expect(typeof response.body.meta.requestId).toBe("string");
    expect(mocks.insertOne).toHaveBeenCalledTimes(1);
  });

  it("accepts a legacy numeric-only train number", async () => {
    const response = await request(app)
      .post("/api/v1/bookings")
      .set("Origin", "http://localhost:3000")
      .send({
        trainNumber: "701",
        journeyDate: "2026-12-10",
        class: "AC",
        seatNumbers: ["1"],
      });

    expect(response.status).toBe(201);
    expect(response.body.data.trainNumber).toBe("701");
    expect(mocks.insertOne).toHaveBeenCalledTimes(1);
  });
});

describe("GET /api/v1/bookings/:reference", () => {
  it("returns the passenger's own booking without internal fields", async () => {
    const response = await request(app).get("/api/v1/bookings/RTB-20261210-ABC234");

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      reference: "RTB-20261210-ABC234",
      status: "unpaid",
      trainNumber: "T101",
      journeyDate: "2026-12-10",
      class: "AC",
      seatNumbers: ["11", "13"],
      createdAt: "2026-12-06T06:00:00.000Z",
    });
    expect(response.body.data.ownerId).toBeUndefined();
    expect("_id" in response.body.data).toBe(false);
    expect(mocks.findOne).toHaveBeenCalledWith(
      { reference: "RTB-20261210-ABC234", ownerId: "user_passenger_1" },
      { projection: { _id: 0 } },
    );
  });

  it("returns 404 for an unknown or another passenger's booking", async () => {
    mocks.findOne.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/bookings/RTB-20261210-ABC234");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 401 without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/bookings/RTB-20261210-ABC234");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("returns 422 for a malformed reference", async () => {
    const response = await request(app).get("/api/v1/bookings/not-a-reference");

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(mocks.findOne).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/bookings", () => {
  it("returns only the passenger's own bookings, newest first", async () => {
    const response = await request(app).get("/api/v1/bookings");

    expect(response.status).toBe(200);
    expect(
      response.body.data.map((booking: { reference: string }) => booking.reference),
    ).toEqual(["RTB-20261210-ABC234", "RTB-20261205-ABC235"]);
    expect(response.body.meta.count).toBe(2);
    expect(typeof response.body.meta.requestId).toBe("string");
    expect(response.body.data[0].ownerId).toBeUndefined();
    expect("_id" in response.body.data[0]).toBe(false);
    expect(mocks.find).toHaveBeenCalledWith(
      { ownerId: "user_passenger_1" },
      { projection: { _id: 0 } },
    );
    expect(mocks.sort).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it("returns an empty list with count zero when the passenger has no bookings", async () => {
    mocks.toArray.mockResolvedValue([]);

    const response = await request(app).get("/api/v1/bookings");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.count).toBe(0);
  });

  it("returns 401 without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/bookings");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it("returns 403 for a signed-in non-passenger", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_operator_1",
      email: "op@example.com",
      role: "operator",
    });

    const response = await request(app).get("/api/v1/bookings");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.find).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/bookings/train/:trainNumber", () => {
  const trainBooking = {
    reference: "RTB-20261210-ABC234",
    ownerId: "user_passenger_1",
    trainNumber: "T101",
    journeyDate: "2026-12-10",
    class: "AC",
    seatNumbers: ["11", "13"],
    status: "paid",
    createdAt: new Date("2026-12-06T06:00:00.000Z"),
    updatedAt: new Date("2026-12-07T09:00:00.000Z"),
  };

  it("shows the requested train's bookings to an operator", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_operator_1",
      email: "op@example.com",
      role: "operator",
    });
    mocks.toArray.mockResolvedValue([trainBooking]);

    const response = await request(app).get("/api/v1/bookings/train/t101");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({
      reference: "RTB-20261210-ABC234",
      trainNumber: "T101",
      status: "paid",
    });
    expect(response.body.data[0].ownerId).toBeUndefined();
    expect("_id" in response.body.data[0]).toBe(false);
    expect(response.body.meta.count).toBe(1);
    expect(mocks.find).toHaveBeenCalledWith(
      { trainNumber: "T101" },
      { projection: { _id: 0 } },
    );
    expect(mocks.sort).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it("returns an empty list with count zero when the train has no bookings", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_operator_1",
      email: "op@example.com",
      role: "operator",
    });
    mocks.toArray.mockResolvedValue([]);

    const response = await request(app).get("/api/v1/bookings/train/T101");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.count).toBe(0);
  });

  it("allows an admin", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_admin_1",
      email: "admin@example.com",
      role: "admin",
    });

    const response = await request(app).get("/api/v1/bookings/train/T101");

    expect(response.status).toBe(200);
  });

  it("returns 403 for a passenger", async () => {
    const response = await request(app).get("/api/v1/bookings/train/T101");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it("returns 401 without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/bookings/train/T101");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it("returns 422 for a malformed train number", async () => {
    const response = await request(app).get("/api/v1/bookings/train/not-a-train");

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(mocks.find).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/bookings/all", () => {
  it("returns every booking to an operator, newest first", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_operator_1",
      email: "op@example.com",
      role: "operator",
    });

    const response = await request(app).get("/api/v1/bookings/all");

    expect(response.status).toBe(200);
    expect(
      response.body.data.map((booking: { reference: string }) => booking.reference),
    ).toEqual(["RTB-20261210-ABC234", "RTB-20261205-ABC235"]);
    expect(response.body.meta.count).toBe(2);
    expect(typeof response.body.meta.requestId).toBe("string");
    expect(response.body.data[0].ownerId).toBeUndefined();
    expect("_id" in response.body.data[0]).toBe(false);
    expect(mocks.find).toHaveBeenCalledWith({}, { projection: { _id: 0 } });
    expect(mocks.sort).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it("allows an admin", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_admin_1",
      email: "admin@example.com",
      role: "admin",
    });

    const response = await request(app).get("/api/v1/bookings/all");

    expect(response.status).toBe(200);
    expect(response.body.meta.count).toBe(2);
  });

  it("returns an empty list with count zero when there are no bookings", async () => {
    mocks.getSessionActor.mockResolvedValue({
      id: "user_operator_1",
      email: "op@example.com",
      role: "operator",
    });
    mocks.toArray.mockResolvedValue([]);

    const response = await request(app).get("/api/v1/bookings/all");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.count).toBe(0);
  });

  it("returns 403 for a passenger", async () => {
    const response = await request(app).get("/api/v1/bookings/all");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it("returns 401 without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/bookings/all");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.find).not.toHaveBeenCalled();
  });
});
