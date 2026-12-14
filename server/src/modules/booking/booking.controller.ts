import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

import authSession from "../auth/session.ts";

import { BookingError, type BookingClass, type CreateBookingInput } from "./booking.model.ts";
import bookingService from "./booking.service.ts";

/** Read only the allowed fields; every identity/status field comes from the server. */
function parseCreateInput(body: unknown, ownerId: string): CreateBookingInput {
  const source = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};

  const travelClass: BookingClass = source.class === "NON_AC" ? "NON_AC" : "AC";

  return {
    ownerId,
    trainNumber: typeof source.trainNumber === "string" ? source.trainNumber : "",
    journeyDate: typeof source.journeyDate === "string" ? source.journeyDate : "",
    travelClass,
    seatNumbers: Array.isArray(source.seatNumbers)
      ? source.seatNumbers.filter((seat): seat is string => typeof seat === "string")
      : [],
  };
}

const createBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new BookingError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }
    if (actor.role !== "passenger") {
      throw new BookingError(403, "ROLE_FORBIDDEN", "Only a passenger can create a booking.");
    }

    const data = await bookingService.createBooking(parseCreateInput(req.body, actor.id));

    res.location(`/api/v1/bookings/${data.reference}`);
    res.status(201).json({
      data,
      meta: { requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
};

const getBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new BookingError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }
    if (actor.role !== "passenger") {
      throw new BookingError(403, "ROLE_FORBIDDEN", "Only a passenger can view a booking.");
    }

    const reference = typeof req.params.reference === "string" ? req.params.reference : "";
    const data = await bookingService.getBookingForOwner(reference, actor.id);
    if (!data) {
      throw new BookingError(404, "NOT_FOUND", "Booking not found.");
    }

    res.json({
      data,
      meta: { requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
};

const listBookings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new BookingError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }
    if (actor.role !== "passenger") {
      throw new BookingError(403, "ROLE_FORBIDDEN", "Only a passenger can view bookings.");
    }

    const data = await bookingService.listBookingsForOwner(actor.id);

    res.json({
      data,
      meta: { count: data.length, requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
};

const listBookingsForTrain = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new BookingError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }
    if (actor.role !== "operator" && actor.role !== "admin") {
      throw new BookingError(403, "ROLE_FORBIDDEN", "Only staff can view a train's bookings.");
    }

    const trainNumber = typeof req.params.trainNumber === "string" ? req.params.trainNumber : "";
    const data = await bookingService.listBookingsForTrain(trainNumber);

    res.json({
      data,
      meta: { count: data.length, requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
};

const listAllBookings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new BookingError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }
    if (actor.role !== "operator" && actor.role !== "admin") {
      throw new BookingError(403, "ROLE_FORBIDDEN", "Only staff can view all bookings.");
    }

    const data = await bookingService.listAllBookings();

    res.json({
      data,
      meta: { count: data.length, requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createBooking,
  getBooking,
  listBookings,
  listBookingsForTrain,
  listAllBookings,
};
