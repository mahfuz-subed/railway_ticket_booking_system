import type { ObjectId } from "mongodb";

import { db } from "../../config/db.ts";

export type BookingStatus = "unpaid" | "paid" | "cancelled";

export type BookingClass = "AC" | "NON_AC";

export interface Booking {
  _id?: ObjectId;
  reference: string;
  /** Better Auth user id from the session, never from the request body. */
  ownerId: string;
  trainNumber: string;
  journeyDate: string;
  class: BookingClass;
  seatNumbers: string[];
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateBookingInput = {
  ownerId: string;
  trainNumber: string;
  journeyDate: string;
  travelClass: BookingClass;
  seatNumbers: string[];
};

/** Public booking representation returned on creation; never includes _id. */
export type CreatedBooking = {
  reference: string;
  status: BookingStatus;
  trainNumber: string;
  journeyDate: string;
  class: BookingClass;
  seatNumbers: string[];
  createdAt: string;
  updatedAt: string;
};

export class BookingError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "BookingError";
    this.status = status;
    this.code = code;
  }
}

export const bookingsCollection = db.collection<Booking>("bookings");
