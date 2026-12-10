import type { Express } from "express";
import { ObjectId } from "mongodb";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionActor: vi.fn(),
  findOne: vi.fn(),
  updateOne: vi.fn(),
  find: vi.fn(),
  toArray: vi.fn(),
  aggregate: vi.fn(),
  aggregateToArray: vi.fn(),
}));

vi.mock("../auth/session.ts", () => ({
  default: { getSessionActor: mocks.getSessionActor },
}));

vi.mock("./admin.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./admin.model.ts")>();
  return {
    ...actual,
    usersCollection: {
      findOne: mocks.findOne,
      updateOne: mocks.updateOne,
      find: mocks.find,
    },
  };
});

vi.mock("../booking/booking.model.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../booking/booking.model.ts")>();
  return {
    ...actual,
    bookingsCollection: { aggregate: mocks.aggregate },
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
  mocks.findOne.mockReset();
  mocks.updateOne.mockReset();
  mocks.find.mockReset();
  mocks.toArray.mockReset();
  mocks.aggregate.mockReset();
  mocks.aggregateToArray.mockReset();
  mocks.find.mockReturnValue({ toArray: mocks.toArray });
  mocks.aggregate.mockReturnValue({ toArray: mocks.aggregateToArray });
  mocks.aggregateToArray.mockResolvedValue([]);

  mocks.getSessionActor.mockResolvedValue({ email: "admin@example.com", role: "admin" });
  mocks.findOne.mockResolvedValue({
    _id: new ObjectId(),
    email: "rahim@example.com",
    name: "Rahim Ahmed",
    role: "passenger",
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
  });
});

const changeRoleRequest = (
  body: Record<string, unknown>,
  origin: string | null = "http://localhost:3000",
) => {
  const req = request(app).patch("/api/v1/admin/users/role");
  if (origin !== null) {
    req.set("Origin", origin);
  }
  return req.send(body);
};

describe("role change endpoint", () => {
  it("changes the role for an admin with a valid session", async () => {
    const response = await changeRoleRequest({
      email: "rahim@example.com",
      role: "operator",
    });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      email: "rahim@example.com",
      role: "operator",
    });
    expect(typeof response.body.meta.requestId).toBe("string");
    expect(mocks.updateOne).toHaveBeenCalledWith(expect.anything(), { $set: { role: "operator" } });
  });

  it("rejects a request without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await changeRoleRequest({
      email: "rahim@example.com",
      role: "operator",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("rejects an authenticated passenger", async () => {
    mocks.getSessionActor.mockResolvedValue({ email: "rahim@example.com", role: "passenger" });

    const response = await changeRoleRequest({
      email: "rahim@example.com",
      role: "admin",
    });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("rejects a request without an allowed Origin", async () => {
    const response = await changeRoleRequest(
      { email: "rahim@example.com", role: "operator" },
      null,
    );

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_REJECTED");
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("rejects a role outside the approved values", async () => {
    const response = await changeRoleRequest({
      email: "rahim@example.com",
      role: "owner",
    });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("reports a missing account", async () => {
    mocks.findOne.mockResolvedValue(null);

    const response = await changeRoleRequest({
      email: "missing@example.com",
      role: "operator",
    });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it("rejects an admin changing their own role", async () => {
    const response = await changeRoleRequest({
      email: "ADMIN@example.com",
      role: "passenger",
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("SELF_ROLE_CHANGE_FORBIDDEN");
    expect(mocks.findOne).not.toHaveBeenCalled();
  });
});

describe("admin user list endpoint", () => {
  it("returns users with a count and no internal id", async () => {
    mocks.toArray.mockResolvedValue([
      {
        email: "rahim@example.com",
        name: "Rahim Ahmed",
        role: "operator",
        createdAt: new Date("2026-12-02T00:00:00.000Z"),
      },
    ]);

    const response = await request(app).get("/api/v1/admin/users");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      {
        email: "rahim@example.com",
        name: "Rahim Ahmed",
        role: "operator",
        createdAt: "2026-12-02T00:00:00.000Z",
      },
    ]);
    expect(response.body.meta.count).toBe(1);
    expect(JSON.stringify(response.body)).not.toContain("_id");
  });

  it("rejects a request without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/admin/users");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it("rejects an authenticated passenger", async () => {
    mocks.getSessionActor.mockResolvedValue({ email: "rahim@example.com", role: "passenger" });

    const response = await request(app).get("/api/v1/admin/users");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.find).not.toHaveBeenCalled();
  });
});

describe("admin booking summary endpoint", () => {
  it("returns booking counts by status for an admin", async () => {
    mocks.aggregateToArray.mockResolvedValue([
      {
        _id: null,
        total: 6,
        statuses: [
          { status: "unpaid", count: 3 },
          { status: "paid", count: 2 },
          { status: "cancelled", count: 1 },
        ],
      },
    ]);

    const response = await request(app).get("/api/v1/admin/users/summary");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      totalBookings: 6,
      unpaid: 3,
      paid: 2,
      cancelled: 1,
    });
    expect(typeof response.body.meta.requestId).toBe("string");
    expect(mocks.aggregate).toHaveBeenCalledWith([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      {
        $group: {
          _id: null,
          total: { $sum: "$count" },
          statuses: { $push: { status: "$_id", count: "$count" } },
        },
      },
    ]);
  });

  it("returns zeros when there are no bookings", async () => {
    const response = await request(app).get("/api/v1/admin/users/summary");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      totalBookings: 0,
      unpaid: 0,
      paid: 0,
      cancelled: 0,
    });
  });

  it("returns 401 without a session", async () => {
    mocks.getSessionActor.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/admin/users/summary");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });

  it("returns 403 for a non-admin", async () => {
    mocks.getSessionActor.mockResolvedValue({ email: "op@example.com", role: "operator" });

    const response = await request(app).get("/api/v1/admin/users/summary");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ROLE_FORBIDDEN");
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });
});
