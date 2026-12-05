import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  insertOne: vi.fn(),
  find: vi.fn(),
  toArray: vi.fn(),
  stationFind: vi.fn(),
  stationToArray: vi.fn(),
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

import trainService from "./train.service.ts";
import type { CreateTrainInput } from "./train.model.ts";

function input(overrides: Partial<CreateTrainInput> = {}): CreateTrainInput {
  return {
    actorId: "user_operator_1",
    actorRole: "operator",
    number: "T101",
    name: "Intercity 101",
    acFareBdt: "325.00",
    nonAcFareBdt: "250.50",
    stops: [
      { stationCode: "DAC", departureTime: "08:00" },
      { stationCode: "CHT", arrivalTime: "11:40", departureTime: "12:05" },
    ],
    ...overrides,
  };
}

describe("train creation service", () => {
  beforeEach(() => {
    mocks.insertOne.mockReset();
    mocks.find.mockReset();
    mocks.toArray.mockReset();
    mocks.find.mockReturnValue({ toArray: mocks.toArray });
    mocks.insertOne.mockResolvedValue({ acknowledged: true });
  });

  it("creates a train for an operator with server-derived fields and paisa fares", async () => {
    const created = await trainService.createTrain(input());

    expect(mocks.insertOne).toHaveBeenCalledTimes(1);
    const insertedDoc = mocks.insertOne.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(insertedDoc.createdBy).toBe("user_operator_1");
    expect(insertedDoc.timezone).toBe("Asia/Dhaka");
    expect(insertedDoc.utcOffset).toBe("+06:00");
    expect(insertedDoc.createdAt).toBeInstanceOf(Date);
    expect(insertedDoc.updatedAt).toBeInstanceOf(Date);

    expect(created).toMatchObject({
      number: "T101",
      name: "Intercity 101",
      timezone: "Asia/Dhaka",
      utcOffset: "+06:00",
      classes: [
        { class: "AC", fareBdtMinor: 32500 },
        { class: "NON_AC", fareBdtMinor: 25050 },
      ],
      stops: [
        { stationCode: "DAC", order: 1, departureTime: "08:00" },
        { stationCode: "CHT", order: 2, arrivalTime: "11:40", departureTime: "12:05" },
      ],
      createdBy: "user_operator_1",
    });
    expect("_id" in created).toBe(false);
    expect(typeof created.createdAt).toBe("string");
    expect(typeof created.updatedAt).toBe("string");
  });

  it("allows an admin to create a train", async () => {
    const created = await trainService.createTrain(
      input({ actorId: "user_admin_1", actorRole: "admin" }),
    );

    expect(created.createdBy).toBe("user_admin_1");
    expect(mocks.insertOne).toHaveBeenCalledTimes(1);
  });

  it("rejects a passenger before touching the database", async () => {
    await expect(
      trainService.createTrain(input({ actorRole: "passenger" })),
    ).rejects.toMatchObject({
      status: 403,
      code: "ROLE_FORBIDDEN",
    });
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("rejects fewer than two stops", async () => {
    await expect(
      trainService.createTrain(
        input({ stops: [{ stationCode: "DAC", departureTime: "08:00" }] }),
      ),
    ).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION_FAILED",
    });
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("rejects duplicate station codes", async () => {
    await expect(
      trainService.createTrain(
        input({
          stops: [
            { stationCode: "DAC", departureTime: "08:00" },
            { stationCode: " dac ", arrivalTime: "10:00" },
          ],
        }),
      ),
    ).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION_FAILED",
    });
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("rejects negative or invalid fares", async () => {
    await expect(
      trainService.createTrain(input({ acFareBdt: "-10" })),
    ).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION_FAILED",
    });
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it("maps duplicate train number errors to 409 TRAIN_NUMBER_TAKEN", async () => {
    mocks.insertOne.mockRejectedValue({ code: 11000 });

    await expect(trainService.createTrain(input())).rejects.toMatchObject({
      status: 409,
      code: "TRAIN_NUMBER_TAKEN",
    });
  });
});

describe("train search service", () => {
  beforeEach(() => {
    mocks.find.mockReset();
    mocks.toArray.mockReset();
    mocks.stationFind.mockReset();
    mocks.stationToArray.mockReset();
    mocks.find.mockReturnValue({ toArray: mocks.toArray });
    mocks.stationFind.mockReturnValue({ toArray: mocks.stationToArray });
    mocks.stationToArray.mockResolvedValue([]);
  });

  it("loads all trains when no origin/destination filter is provided", async () => {
    mocks.toArray.mockResolvedValue([{ number: "T101" }]);

    const trains = await trainService.loadAllTrains();

    expect(mocks.find).toHaveBeenCalledWith();
    expect(trains).toEqual([{ number: "T101" }]);
  });

  it("filters trains by origin before destination stop order", async () => {
    mocks.toArray.mockResolvedValue([
      {
        number: "T101",
        stops: [
          { stationCode: "DAC", order: 1 },
          { stationCode: "CHT", order: 2 },
        ],
      },
      {
        number: "T102",
        stops: [
          { stationCode: "CHT", order: 1 },
          { stationCode: "DAC", order: 2 },
        ],
      },
    ]);

    const trains = await trainService.loadAllTrains({
      origin: "dac",
      destination: "cht",
    });

    expect(trains).toHaveLength(1);
    expect(trains[0]?.number).toBe("T101");
  });

  it("matches partial station names via stations collection and supports origin-only or destination-only", async () => {
    mocks.stationToArray
      .mockResolvedValueOnce([{ code: "DAC" }])
      .mockResolvedValueOnce([]);
    mocks.toArray.mockResolvedValue([
      {
        number: "T101",
        stops: [
          { stationCode: "DAC", order: 1 },
          { stationCode: "CHT", order: 2 },
        ],
      },
      {
        number: "T105",
        stops: [
          { stationCode: "RAJ", order: 1 },
          { stationCode: "ISH", order: 2 },
        ],
      },
    ]);

    const originOnly = await trainService.loadAllTrains({ origin: "Dhaka" });
    expect(originOnly).toHaveLength(1);
    expect(originOnly[0]?.number).toBe("T101");

    const destOnly = await trainService.loadAllTrains({ destination: "is" });
    expect(destOnly).toHaveLength(1);
    expect(destOnly[0]?.number).toBe("T105");
  });

  it("uses prefix matching so s to d does not match ISH or RAJ", async () => {
    mocks.stationToArray
      .mockResolvedValueOnce([{ code: "SYL" }])
      .mockResolvedValueOnce([{ code: "DAC" }, { code: "DNJ" }]);
    mocks.toArray.mockResolvedValue([
      {
        number: "T104",
        stops: [
          { stationCode: "SYL", order: 1 },
          { stationCode: "DAC", order: 2 },
        ],
      },
      {
        number: "T106",
        stops: [
          { stationCode: "RAJ", order: 1 },
          { stationCode: "ISH", order: 2 },
          { stationCode: "DAC", order: 3 },
        ],
      },
    ]);

    const trains = await trainService.loadAllTrains({ origin: "s", destination: "d" });

    expect(trains).toHaveLength(1);
    expect(trains[0]?.number).toBe("T104");
  });
});
