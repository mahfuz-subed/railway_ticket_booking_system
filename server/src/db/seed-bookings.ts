import { randomBytes } from "node:crypto";

import type { ObjectId } from "mongodb";

import { client, connectToMongoDB, db } from "../config/db.ts";
import type { Booking, BookingStatus } from "../modules/booking/booking.model.ts";

/** ADR-007: base-32, uppercase, no ambiguous I/O/0/1 characters. */
const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ234567";
const BOOKING_COUNT = 67;
const FIRST_JOURNEY_DATE = { year: 2026, month: 11, day: 13 }; // December = month 11 (UTC).

type SeedUser = { _id: ObjectId };
type SeedTrain = { number: string };

function randomInt(maxExclusive: number): number {
  return randomBytes(1).readUInt8(0) % maxExclusive;
}

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error("Index is outside the list.");
  }
  return item;
}

function pick<T>(items: readonly T[]): T {
  return at(items, randomInt(items.length));
}

function generateReference(journeyDate: string): string {
  const datePart = journeyDate.replaceAll("-", "");
  const bytes = randomBytes(6);

  let suffix = "";
  for (const byte of bytes) {
    suffix += REFERENCE_ALPHABET.charAt(byte % REFERENCE_ALPHABET.length);
  }

  return `RTB-${datePart}-${suffix}`;
}

function journeyDateForOffset(offsetDays: number): string {
  const date = new Date(
    Date.UTC(
      FIRST_JOURNEY_DATE.year,
      FIRST_JOURNEY_DATE.month,
      FIRST_JOURNEY_DATE.day + offsetDays,
    ),
  );
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function randomSeatNumbers(): string[] {
  const count = 1 + randomInt(6); // 1–6 seats, matching the service limits.
  const seats = new Set<string>();

  while (seats.size < count) {
    seats.add(String(1 + randomInt(10))); // Seeded seats are numbered 1–10.
  }

  return [...seats];
}

function buildStatuses(): BookingStatus[] {
  // 34 paid + 23 unpaid + 10 cancelled = 67 bookings.
  const statuses: BookingStatus[] = [
    ...Array<BookingStatus>(34).fill("paid"),
    ...Array<BookingStatus>(23).fill("unpaid"),
    ...Array<BookingStatus>(10).fill("cancelled"),
  ];

  // Fisher–Yates shuffle so status does not line up with owner or date order.
  for (let i = statuses.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const current = statuses[i];
    const other = statuses[j];
    if (current === undefined || other === undefined) {
      throw new Error("Status list changed while shuffling.");
    }
    statuses[i] = other;
    statuses[j] = current;
  }

  return statuses;
}

async function runSeedBookings() {
  const connected = await connectToMongoDB();
  if (!connected) {
    throw new Error("Could not connect to MongoDB. Check server/.env credentials.");
  }

  const usersCol = db.collection<SeedUser>("user");
  const trainsCol = db.collection<SeedTrain>("trains");
  const bookingsCol = db.collection<Booking>("bookings");

  const ownerIds = (await usersCol.find({}, { projection: { _id: 1 } }).toArray()).map((user) =>
    user._id.toHexString(),
  );
  if (ownerIds.length === 0) {
    throw new Error("No users found. Register at least one user before seeding bookings.");
  }

  const trainNumbers = (await trainsCol.find({}, { projection: { number: 1 } }).toArray())
    .map((train) => train.number)
    .filter((number) => typeof number === "string" && number.length > 0);
  if (trainNumbers.length === 0) {
    throw new Error("No trains found. Run `npm run seed` before seeding bookings.");
  }

  const usedReferences = new Set(
    (await bookingsCol.find({}, { projection: { reference: 1 } }).toArray()).map(
      (booking) => booking.reference,
    ),
  );

  const statuses = buildStatuses();
  const documents: Booking[] = [];

  for (let i = 0; i < BOOKING_COUNT; i += 1) {
    const journeyDate = journeyDateForOffset(i % 15);
    let reference = generateReference(journeyDate);
    while (usedReferences.has(reference)) {
      reference = generateReference(journeyDate);
    }
    usedReferences.add(reference);

    const createdAt = new Date(
      Date.now() - randomInt(20 * 24) * 60 * 60 * 1000 - randomInt(60) * 60 * 1000,
    );

    documents.push({
      reference,
      ownerId: at(ownerIds, i % ownerIds.length),
      trainNumber: pick(trainNumbers),
      journeyDate,
      class: pick(["AC", "NON_AC"] as const),
      seatNumbers: randomSeatNumbers(),
      status: at(statuses, i),
      createdAt,
      updatedAt: createdAt,
    });
  }

  const result = await bookingsCol.insertMany(documents);

  const breakdown = documents.reduce<Record<BookingStatus, number>>(
    (counts, document) => {
      counts[document.status] += 1;
      return counts;
    },
    { unpaid: 0, paid: 0, cancelled: 0 },
  );

  process.stdout.write(
    `Inserted ${result.insertedCount} fake bookings across ${ownerIds.length} users ` +
      `(paid: ${breakdown.paid}, unpaid: ${breakdown.unpaid}, cancelled: ${breakdown.cancelled}).\n`,
  );
}

runSeedBookings()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Booking seed failed: ${message}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.close();
  });
