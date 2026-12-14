import { randomBytes } from "node:crypto";

import {
  BookingError,
  bookingsCollection,
  type Booking,
  type CreatedBooking,
  type CreateBookingInput,
} from "./booking.model.ts";

/** ADR-007: base-32, uppercase, no ambiguous I/O/0/1 characters. */
const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ234567";
const MAX_REFERENCE_ATTEMPTS = 3;

function generateReference(journeyDate: string): string {
  const datePart = journeyDate.replaceAll("-", "");
  const bytes = randomBytes(6);

  let suffix = "";
  for (const byte of bytes) {
    suffix += REFERENCE_ALPHABET.charAt(byte % REFERENCE_ALPHABET.length);
  }

  return `RTB-${datePart}-${suffix}`;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}

function toCreatedBooking(document: Booking): CreatedBooking {
  return {
    reference: document.reference,
    status: document.status,
    trainNumber: document.trainNumber,
    journeyDate: document.journeyDate,
    class: document.class,
    seatNumbers: document.seatNumbers,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

const createBooking = async (input: CreateBookingInput): Promise<CreatedBooking> => {
  const trainNumber = input.trainNumber.trim().toUpperCase();
  const journeyDate = input.journeyDate.trim();
  const seatNumbers = input.seatNumbers.map((seat) => seat.trim());

  if (seatNumbers.length < 1 || seatNumbers.length > 6) {
    throw new BookingError(422, "VALIDATION_FAILED", "Choose between 1 and 6 seats.");
  }

  if (new Set(seatNumbers).size !== seatNumbers.length) {
    throw new BookingError(422, "VALIDATION_FAILED", "Seat numbers must be unique.");
  }

  const now = new Date();
  let saved: Booking | undefined;

  for (let attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS; attempt += 1) {
    const document: Booking = {
      reference: generateReference(journeyDate),
      ownerId: input.ownerId,
      trainNumber,
      journeyDate,
      class: input.travelClass,
      seatNumbers,
      status: "unpaid",
      createdAt: now,
      updatedAt: now,
    };

    try {
      await bookingsCollection.insertOne(document);
      saved = document;
      break;
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        continue;
      }
      throw error;
    }
  }

  if (!saved) {
    process.stderr.write(
      `${JSON.stringify({ level: "error", message: "Could not generate a unique booking reference" })}\n`,
    );
    throw new BookingError(500, "INTERNAL_ERROR", "Something went wrong.");
  }

  return toCreatedBooking(saved);
};

const getBookingForOwner = async (
  reference: string,
  ownerId: string,
): Promise<CreatedBooking | null> => {
  const document = await bookingsCollection.findOne(
    { reference, ownerId },
    { projection: { _id: 0 } },
  );

  return document ? toCreatedBooking(document) : null;
};

const listBookingsForOwner = async (ownerId: string): Promise<CreatedBooking[]> => {
  const documents = await bookingsCollection
    .find({ ownerId }, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .toArray();

  return documents.map(toCreatedBooking);
};

const listBookingsForTrain = async (trainNumber: string): Promise<CreatedBooking[]> => {
  const documents = await bookingsCollection
    .find({ trainNumber: trainNumber.trim().toUpperCase() }, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .toArray();

  return documents.map(toCreatedBooking);
};

const listAllBookings = async (): Promise<CreatedBooking[]> => {
  const documents = await bookingsCollection
    .find({}, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .toArray();

  return documents.map(toCreatedBooking);
};

const markBookingPaid = async (reference: string): Promise<void> => {
  await bookingsCollection.updateOne(
    { reference },
    { $set: { status: "paid", updatedAt: new Date() } },
  );
};

export default {
  createBooking,
  getBookingForOwner,
  listBookingsForOwner,
  listBookingsForTrain,
  listAllBookings,
  markBookingPaid,
};
