import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionActor: vi.fn(),
  getBookingForOwner: vi.fn(),
  findOne: vi.fn(),
  init: vi.fn(),
  validate: vi.fn(),
  markBookingPaid: vi.fn(),
  aggregate: vi.fn(),
  aggregateToArray: vi.fn(),
  validationStatus: "VALID",
}));

vi.mock("../auth/session.ts", () => ({
  default: { getSessionActor: mocks.getSessionActor },
}));

vi.mock("../booking/booking.service.ts", () => ({
  default: {
    getBookingForOwner: mocks.getBookingForOwner,
    markBookingPaid: mocks.markBookingPaid,
  },
}));

vi.mock("../booking/booking.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../booking/booking.model.ts")>();
  return {
    ...actual,
    bookingsCollection: { aggregate: mocks.aggregate },
  };
});

vi.mock("../train/train.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../train/train.model.ts")>();
  return {
    ...actual,
    trainCollection: { findOne: mocks.findOne },
  };
});

vi.mock("sslcommerz-lts", () => ({
  default: class {
    init(data: unknown) {
      mocks.init(data);
      return Promise.resolve({ GatewayPageURL: "https://example.com/pay" });
    }
    validate(data: unknown) {
      mocks.validate(data);
      return Promise.resolve({ status: mocks.validationStatus });
    }
  },
}));

let app: Express;

beforeAll(async () => {
  process.env.BETTER_AUTH_SECRET = "test-only-secret";
  process.env.BETTER_AUTH_URL = "http://localhost:5000";
  process.env.CLIENT_HOST_URL = "http://localhost:3000";
  const imported = await import("../../app.ts");
  app = imported.default;
});

afterAll(() => {
  delete process.env.BETTER_AUTH_SECRET;
  delete process.env.BETTER_AUTH_URL;
  delete process.env.CLIENT_HOST_URL;
});

beforeEach(() => {
  mocks.getSessionActor.mockReset();
  mocks.getBookingForOwner.mockReset();
  mocks.findOne.mockReset();
  mocks.init.mockReset();
  mocks.validate.mockReset();
  mocks.markBookingPaid.mockReset();
  mocks.aggregate.mockReset();
  mocks.aggregateToArray.mockReset();
  mocks.aggregate.mockReturnValue({ toArray: mocks.aggregateToArray });
  mocks.aggregateToArray.mockResolvedValue([]);
  mocks.validationStatus = "VALID";

  mocks.getSessionActor.mockResolvedValue({
    id: "user_passenger_1",
    email: "passenger@example.com",
    role: "passenger",
  });
  mocks.getBookingForOwner.mockResolvedValue({
    reference: "RTB-20261210-ABC234",
    status: "unpaid",
    trainNumber: "T101",
    journeyDate: "2026-12-10",
    class: "AC",
    seatNumbers: ["1", "2"],
    createdAt: "2026-12-06T06:00:00.000Z",
    updatedAt: "2026-12-06T06:00:00.000Z",
  });
  mocks.findOne.mockResolvedValue({
    classes: [
      { class: "AC", fareBdtMinor: 45000 },
      { class: "NON_AC", fareBdtMinor: 31000 },
    ],
  });
});

const initRequest = (body: Record<string, unknown> = {}) =>
  request(app).post("/api/v1/payments/init").set("Origin", "http://localhost:3000").send(body);

describe("POST /api/v1/payments/init", () => {
  it("derives the total from the booking and gives each call a unique tran_id", async () => {
    const first = await initRequest({
      reference: "RTB-20261210-ABC234",
      total_amount: 1,
      tran_id: "client_value",
    });
    const second = await initRequest({ reference: "RTB-20261210-ABC234" });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(mocks.getBookingForOwner).toHaveBeenCalledWith(
      "RTB-20261210-ABC234",
      "user_passenger_1",
    );
    expect(mocks.findOne).toHaveBeenCalledWith({ number: "T101" });

    const firstData = mocks.init.mock.calls[0]?.[0] as Record<string, unknown>;
    const secondData = mocks.init.mock.calls[1]?.[0] as Record<string, unknown>;
    expect(firstData.total_amount).toBe(900);
    expect(firstData.total_amount).not.toBe(1);
    expect(firstData.tran_id).toMatch(/^RTB-\d{8}-[A-Z2-9]{6}-[0-9a-f]{8}$/);
    expect(secondData.tran_id).not.toBe(firstData.tran_id);
  });

  it("returns 404 for an unknown or foreign booking", async () => {
    mocks.getBookingForOwner.mockResolvedValue(null);

    const response = await initRequest({ reference: "RTB-20261210-ABC234" });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(mocks.init).not.toHaveBeenCalled();
  });

  it("returns 401 without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await initRequest({ reference: "RTB-20261210-ABC234" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.init).not.toHaveBeenCalled();
  });
});

describe("POST /api/v1/payments/success", () => {
  const successRequest = () =>
    request(app).post("/api/v1/payments/success").send({
      tran_id: "RTB-20261210-ABC234-abcdef12",
      val_id: "VAL123",
    });

  it("marks the booking paid and redirects to the client success page", async () => {
    const response = await successRequest();

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("http://localhost:3000/payment/success");
    expect(mocks.markBookingPaid).toHaveBeenCalledWith("RTB-20261210-ABC234");
  });

  it("redirects to the client failure page without updating the booking", async () => {
    mocks.validationStatus = "FAILED";

    const response = await successRequest();

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("http://localhost:3000/payment/failure");
    expect(mocks.markBookingPaid).not.toHaveBeenCalled();
  });
});

describe("POST /api/v1/payments/ipn", () => {
  const ipnRequest = () =>
    request(app).post("/api/v1/payments/ipn").send({
      tran_id: "RTB-20261210-ABC234-abcdef12",
      val_id: "VAL123",
    });

  it("acknowledges a valid notification and marks the booking paid", async () => {
    const response = await ipnRequest();

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ received: true });
    expect(mocks.markBookingPaid).toHaveBeenCalledWith("RTB-20261210-ABC234");
  });

  it("acknowledges an invalid notification without updating the booking", async () => {
    mocks.validationStatus = "FAILED";

    const response = await ipnRequest();

    expect(response.status).toBe(200);
    expect(mocks.markBookingPaid).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/payments/agg", () => {
  function signInAs(role: "operator" | "admin" | "passenger") {
    mocks.getSessionActor.mockResolvedValue({
      id: `user_${role}_1`,
      email: `${role}@example.com`,
      role,
    });
  }

  it("returns paid bookings with a seat count to an operator", async () => {
    signInAs("operator");
    mocks.aggregateToArray.mockResolvedValue([{ status: "paid", seatCount: 2 }]);

    const response = await request(app).get("/api/v1/payments/agg");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([{ status: "paid", seatCount: 2 }]);
    expect(response.body.meta.count).toBe(1);
    expect(typeof response.body.meta.requestId).toBe("string");
    expect(mocks.aggregate).toHaveBeenCalledWith([
      { $match: { status: "paid" } },
      { $project: { _id: 0, status: 1, seatCount: { $size: "$seatNumbers" } } },
    ]);
  });

  it("returns an empty array with count zero when no bookings are paid", async () => {
    signInAs("admin");

    const response = await request(app).get("/api/v1/payments/agg");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.count).toBe(0);
  });

  it("returns 401 without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/payments/agg");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });

  it("returns 403 for a passenger", async () => {
    const response = await request(app).get("/api/v1/payments/agg");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });
});
