import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import rateLimit from "express-rate-limit";

import requireOrigin from "../../middlewares/require-origin.ts";

import bookingController from "./booking.controller.ts";

export const bookingRouter = Router({ caseSensitive: true, strict: true });

const TRAIN_NUMBER_PATTERN = /^(?:[A-Z][0-9]{2,5}|[0-9]{2,5})$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SEAT_NUMBER_PATTERN = /^\d{1,3}$/;
const REFERENCE_PATTERN = /^RTB-\d{8}-[A-Z2-9]{6}$/;

const createBookingLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many requests." } },
});

function hasUniqueSeatNumbers(value: unknown): boolean {
  if (!Array.isArray(value)) {
    return false;
  }

  const seen = new Set<string>();
  for (const seat of value) {
    if (typeof seat !== "string") {
      return false;
    }
    const normalized = seat.trim();
    if (seen.has(normalized)) {
      return false;
    }
    seen.add(normalized);
  }
  return true;
}

const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    next();
    return;
  }

  res.status(422).json({
    error: {
      code: "VALIDATION_FAILED",
      message: "Invalid request.",
      details: errors
        .array()
        .flatMap((item) =>
          item.type === "field" ? [{ field: String(item.path), message: String(item.msg) }] : [],
        ),
    },
  });
};

bookingRouter.post(
  "/",
  createBookingLimit,
  requireOrigin,
  body("trainNumber")
    .isString()
    .trim()
    .matches(TRAIN_NUMBER_PATTERN)
    .withMessage("Train number must be like T101 or 701."),
  body("journeyDate")
    .isString()
    .trim()
    .matches(DATE_PATTERN)
    .withMessage("Journey date must match YYYY-MM-DD."),
  body("class").isIn(["AC", "NON_AC"]).withMessage("Choose AC or NON_AC."),
  body("seatNumbers")
    .isArray({ min: 1, max: 6 })
    .withMessage("Choose between 1 and 6 seats.")
    .custom(hasUniqueSeatNumbers)
    .withMessage("Seat numbers must be unique."),
  body("seatNumbers.*")
    .isString()
    .trim()
    .matches(SEAT_NUMBER_PATTERN)
    .withMessage("Seat number must be numeric."),
  validateRequest,
  bookingController.createBooking,
);

bookingRouter.get(
  "/",
  bookingController.listBookings,
);

bookingRouter.get(
  "/train/:trainNumber",
  param("trainNumber")
    .isString()
    .trim()
    .matches(TRAIN_NUMBER_PATTERN)
    .withMessage("Train number must be like T101 or 701."),
  validateRequest,
  bookingController.listBookingsForTrain,
);

bookingRouter.get(
  "/all",
  bookingController.listAllBookings,
);

bookingRouter.get(
  "/:reference",
  param("reference")
    .matches(REFERENCE_PATTERN)
    .withMessage("Reference must match RTB-YYYYMMDD-XXXXXX."),
  validateRequest,
  bookingController.getBooking,
);
