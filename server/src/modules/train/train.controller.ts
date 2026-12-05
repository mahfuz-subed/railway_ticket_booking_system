import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

import authSession from "../auth/session.ts";

import { TrainError, type CreateTrainStopInput } from "./train.model.ts";
import trainService from "./train.service.ts";

const getAllTrains = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const origin = typeof req.query.origin === "string" ? req.query.origin.trim() : undefined;
    const destination =
      typeof req.query.destination === "string" ? req.query.destination.trim() : undefined;

    const trains = await trainService.loadAllTrains({ origin, destination });
    res.send({ data: trains });
  } catch (error) {
    next(error);
  }
};

function parseStops(rawStops: unknown): CreateTrainStopInput[] {
  if (!Array.isArray(rawStops)) {
    return [];
  }

  return rawStops.map((item) => {
    const stop = typeof item === "object" && item !== null ? (item as Record<string, unknown>) : {};
    return {
      stationCode: typeof stop.stationCode === "string" ? stop.stationCode : "",
      ...(typeof stop.arrivalTime === "string" ? { arrivalTime: stop.arrivalTime } : {}),
      ...(typeof stop.departureTime === "string" ? { departureTime: stop.departureTime } : {}),
    };
  });
}

const createTrain = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new TrainError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }

    const body =
      typeof req.body === "object" && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};

    const data = await trainService.createTrain({
      actorId: actor.id,
      actorRole: actor.role,
      number: typeof body.number === "string" ? body.number : "",
      ...(typeof body.name === "string" ? { name: body.name } : {}),
      acFareBdt:
        typeof body.acFareBdt === "string" || typeof body.acFareBdt === "number"
          ? body.acFareBdt
          : Number.NaN,
      nonAcFareBdt:
        typeof body.nonAcFareBdt === "string" || typeof body.nonAcFareBdt === "number"
          ? body.nonAcFareBdt
          : Number.NaN,
      stops: parseStops(body.stops),
    });

    res.location(`/api/v1/trains/${data.number}`);
    res.status(201).json({
      data,
      meta: { requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getAllTrains,
  createTrain,
};
