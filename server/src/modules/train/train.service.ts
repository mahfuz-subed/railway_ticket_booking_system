import {
  TrainError,
  stationsCollection,
  trainCollection,
  type CreatedTrain,
  type CreateTrainInput,
  type Train,
  type TrainStop,
} from "./train.model.ts";

function toPaisa(value: string | number, fieldName: string): number {
  const parsed =
    typeof value === "number" ? value : value.trim() === "" ? Number.NaN : Number(value.trim());

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new TrainError(422, "VALIDATION_FAILED", `${fieldName} must be a non-negative amount.`);
  }

  return Math.round(parsed * 100);
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}

export type TrainSearchFilters = {
  origin?: string;
  destination?: string;
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function resolveMatchingCodes(term: string): Promise<Set<string>> {
  const pattern = `^${escapeRegex(term)}`;
  const docs = await stationsCollection
    .find(
      {
        $or: [
          { code: { $regex: pattern, $options: "i" } },
          { name: { $regex: pattern, $options: "i" } },
        ],
      },
      { projection: { code: 1, _id: 0 } },
    )
    .toArray();

  return new Set(docs.map((doc) => doc.code.toUpperCase()));
}

function stopMatches(stationCode: string, termUpper: string, matchedCodes: Set<string>): boolean {
  const normalized = stationCode.toUpperCase();
  return matchedCodes.has(normalized) || normalized.startsWith(termUpper);
}

const loadAllTrains = async (filters: TrainSearchFilters = {}): Promise<Train[]> => {
  const origin = filters.origin?.trim();
  const destination = filters.destination?.trim();

  if (!origin && !destination) {
    return trainCollection.find().toArray();
  }

  const [originCodes, destinationCodes, trains] = await Promise.all([
    origin ? resolveMatchingCodes(origin) : Promise.resolve(new Set<string>()),
    destination ? resolveMatchingCodes(destination) : Promise.resolve(new Set<string>()),
    trainCollection.find().toArray(),
  ]);

  const originUpper = origin?.toUpperCase() ?? "";
  const destinationUpper = destination?.toUpperCase() ?? "";

  return trains.filter((train) => {
    if (origin && destination) {
      const matchingOrigins = train.stops.filter((stop) =>
        stopMatches(stop.stationCode, originUpper, originCodes),
      );
      const matchingDestinations = train.stops.filter((stop) =>
        stopMatches(stop.stationCode, destinationUpper, destinationCodes),
      );

      return matchingOrigins.some((origStop) =>
        matchingDestinations.some((destStop) => origStop.order < destStop.order),
      );
    }

    if (origin) {
      return train.stops.some((stop) =>
        stopMatches(stop.stationCode, originUpper, originCodes),
      );
    }

    return train.stops.some((stop) =>
      stopMatches(stop.stationCode, destinationUpper, destinationCodes),
    );
  });
};

const createTrain = async (input: CreateTrainInput): Promise<CreatedTrain> => {
  if (input.actorRole !== "operator" && input.actorRole !== "admin") {
    throw new TrainError(
      403,
      "ROLE_FORBIDDEN",
      "Only an operator or admin can create trains.",
    );
  }

  if (input.stops.length < 2) {
    throw new TrainError(422, "VALIDATION_FAILED", "At least two stops are required.");
  }

  const seenStations = new Set<string>();
  const stops: TrainStop[] = input.stops.map((stop, index) => {
    const stationCode = stop.stationCode.trim().toUpperCase();
    if (seenStations.has(stationCode)) {
      throw new TrainError(422, "VALIDATION_FAILED", "Stop station codes must be unique.");
    }
    seenStations.add(stationCode);

    const normalized: TrainStop = {
      stationCode,
      order: index + 1,
    };
    if (stop.arrivalTime) {
      normalized.arrivalTime = stop.arrivalTime;
    }
    if (stop.departureTime) {
      normalized.departureTime = stop.departureTime;
    }
    return normalized;
  });

  const acFareBdtMinor = toPaisa(input.acFareBdt, "acFareBdt");
  const nonAcFareBdtMinor = toPaisa(input.nonAcFareBdt, "nonAcFareBdt");

  const trimmedName = input.name?.trim();
  const now = new Date();
  const number = input.number.trim().toUpperCase();

  const document: Train = {
    number,
    ...(trimmedName ? { name: trimmedName } : {}),
    timezone: "Asia/Dhaka",
    utcOffset: "+06:00",
    classes: [
      { class: "AC", fareBdtMinor: acFareBdtMinor },
      { class: "NON_AC", fareBdtMinor: nonAcFareBdtMinor },
    ],
    stops,
    createdBy: input.actorId,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await trainCollection.insertOne(document);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new TrainError(
        409,
        "TRAIN_NUMBER_TAKEN",
        "A train with this number already exists.",
      );
    }
    throw error;
  }

  return {
    number: document.number,
    ...(document.name ? { name: document.name } : {}),
    timezone: document.timezone,
    utcOffset: document.utcOffset,
    classes: document.classes,
    stops: document.stops,
    createdBy: input.actorId,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
};

export default {
  loadAllTrains,
  createTrain,
};
