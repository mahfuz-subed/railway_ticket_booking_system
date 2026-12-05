import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import { body, query, validationResult } from "express-validator";
import rateLimit from "express-rate-limit";

import requireOrigin from "../../middlewares/require-origin.ts";

import trainController from "./train.controller.ts";

export const trainRouter = Router({ caseSensitive: true, strict: true });

const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const TRAIN_NUMBER_PATTERN = /^[A-Z][0-9]{2,5}$/;
const STATION_CODE_PATTERN = /^[A-Z]{3,5}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const createTrainLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many requests." } },
});

function isValidFare(value: unknown): boolean {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") {
      return false;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed >= 0;
  }
  return false;
}

function hasUniqueStationCodes(stops: unknown): boolean {
  if (!Array.isArray(stops)) {
    return false;
  }
  const seen = new Set<string>();
  for (const item of stops) {
    if (typeof item !== "object" || item === null || !("stationCode" in item)) {
      return false;
    }
    const code = String((item as { stationCode: unknown }).stationCode)
      .trim()
      .toUpperCase();
    if (seen.has(code)) {
      return false;
    }
    seen.add(code);
  }
  return true;
}

const validateCreateTrain = (req: Request, res: Response, next: NextFunction) => {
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

trainRouter.get(
  "/",
  query("origin")
    .optional({ values: "falsy" })
    .isString()
    .trim()
    .isLength({ min: 1, max: 60 })
    .withMessage("Origin must be 60 characters or fewer."),
  query("destination")
    .optional({ values: "falsy" })
    .isString()
    .trim()
    .isLength({ min: 1, max: 60 })
    .withMessage("Destination must be 60 characters or fewer.")
    .custom((value, { req }) => {
      const origin =
        typeof req.query?.origin === "string"
          ? req.query.origin.trim().toUpperCase()
          : undefined;
      if (origin && String(value).trim().toUpperCase() === origin) {
        throw new Error("Choose a different arrival station.");
      }
      return true;
    }),
  query("date")
    .optional({ values: "falsy" })
    .isString()
    .trim()
    .matches(DATE_PATTERN)
    .withMessage("Date must match YYYY-MM-DD."),
  validateCreateTrain,
  trainController.getAllTrains,
);

trainRouter.post(
  "/",
  createTrainLimit,
  requireOrigin,
  body("number")
    .isString()
    .trim()
    .matches(TRAIN_NUMBER_PATTERN)
    .withMessage("Train number must match ^[A-Z][0-9]{2,5}$."),
  body("name")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Train name must be 100 characters or fewer."),
  body("acFareBdt")
    .custom(isValidFare)
    .withMessage("AC fare must be a non-negative amount."),
  body("nonAcFareBdt")
    .custom(isValidFare)
    .withMessage("Non-AC fare must be a non-negative amount."),
  body("stops")
    .isArray({ min: 2 })
    .withMessage("At least two stops are required.")
    .custom(hasUniqueStationCodes)
    .withMessage("Stop station codes must be unique."),
  body("stops.*.stationCode")
    .isString()
    .trim()
    .matches(STATION_CODE_PATTERN)
    .withMessage("Station code must match ^[A-Z]{3,5}$."),
  body("stops.*.arrivalTime")
    .optional({ values: "falsy" })
    .isString()
    .matches(TIME_PATTERN)
    .withMessage("Arrival time must be HH:mm."),
  body("stops.*.departureTime")
    .optional({ values: "falsy" })
    .isString()
    .matches(TIME_PATTERN)
    .withMessage("Departure time must be HH:mm."),
  validateCreateTrain,
  trainController.createTrain,
);
