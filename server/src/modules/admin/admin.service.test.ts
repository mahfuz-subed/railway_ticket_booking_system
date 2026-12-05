import { ObjectId } from "mongodb";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  updateOne: vi.fn(),
  find: vi.fn(),
  toArray: vi.fn(),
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

import adminService from "./admin.service.ts";
import type { ChangeRoleInput } from "./admin.model.ts";

function input(overrides: Partial<ChangeRoleInput> = {}): ChangeRoleInput {
  return {
    actorEmail: "admin@example.com",
    actorRole: "admin",
    targetEmail: "rahim@example.com",
    requestedRole: "operator",
    ...overrides,
  };
}

describe("admin role change service", () => {
  beforeEach(() => {
    mocks.findOne.mockReset();
    mocks.updateOne.mockReset();
    mocks.find.mockReset();
    mocks.toArray.mockReset();
    mocks.find.mockReturnValue({ toArray: mocks.toArray });
  });

  it("rejects a non-admin before looking up any account", async () => {
    await expect(adminService.changeRole(input({ actorRole: "passenger" }))).rejects.toMatchObject({
      status: 403,
      code: "ROLE_FORBIDDEN",
    });
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("rejects a role outside the three approved values", async () => {
    await expect(adminService.changeRole(input({ requestedRole: "owner" }))).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION_FAILED",
    });
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("rejects changing the actor's own role even with different casing", async () => {
    await expect(
      adminService.changeRole(input({ targetEmail: "  ADMIN@Example.com  " })),
    ).rejects.toMatchObject({ status: 409, code: "SELF_ROLE_CHANGE_FORBIDDEN" });
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it("reports a missing account without writing anything", async () => {
    mocks.findOne.mockResolvedValue(null);

    await expect(adminService.changeRole(input())).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it("changes only the role of the resolved account", async () => {
    const id = new ObjectId();
    mocks.findOne.mockResolvedValue({
      _id: id,
      email: "rahim@example.com",
      name: "Rahim Ahmed",
      role: "passenger",
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
    });

    await expect(adminService.changeRole(input())).resolves.toEqual({
      email: "rahim@example.com",
      role: "operator",
    });
    expect(mocks.updateOne).toHaveBeenCalledWith({ _id: id }, { $set: { role: "operator" } });
  });

  it("does not write when the account already has the requested role", async () => {
    mocks.findOne.mockResolvedValue({
      _id: new ObjectId(),
      email: "rahim@example.com",
      name: "Rahim Ahmed",
      role: "operator",
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
    });

    await expect(adminService.changeRole(input())).resolves.toEqual({
      email: "rahim@example.com",
      role: "operator",
    });
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
});

describe("admin user list service", () => {
  beforeEach(() => {
    mocks.find.mockReset();
    mocks.toArray.mockReset();
    mocks.find.mockReturnValue({ toArray: mocks.toArray });
  });

  it("rejects a non-admin before querying the collection", async () => {
    await expect(adminService.listUsers("passenger")).rejects.toMatchObject({
      status: 403,
      code: "ROLE_FORBIDDEN",
    });
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it("returns only allow-listed fields with ISO dates and safe roles", async () => {
    mocks.toArray.mockResolvedValue([
      {
        email: "b@example.com",
        name: "B",
        role: "operator",
        createdAt: new Date("2026-12-02T00:00:00.000Z"),
      },
      {
        email: "a@example.com",
        name: "A",
        role: "owner",
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
      },
    ]);

    await expect(adminService.listUsers("admin")).resolves.toEqual([
      {
        email: "b@example.com",
        name: "B",
        role: "operator",
        createdAt: "2026-12-02T00:00:00.000Z",
      },
      {
        email: "a@example.com",
        name: "A",
        role: "passenger",
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ]);
    expect(mocks.find).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        projection: expect.objectContaining({ _id: 0 }),
        sort: { createdAt: -1 },
      }),
    );
  });

  it("returns an empty list when there are no users", async () => {
    mocks.toArray.mockResolvedValue([]);

    await expect(adminService.listUsers("admin")).resolves.toEqual([]);
  });
});
