import type { ObjectId } from "mongodb";

import { db } from "../../config/db.ts";

export type TrainClassType = "AC" | "NON_AC";

export interface TrainClass {
  class: TrainClassType;
  fareBdtMinor: number;
}

export interface TrainStop {
  stationCode: string;
  order: number;
  arrivalTime?: string;
  departureTime?: string;
}

export interface Train {
  _id?: ObjectId;
  number: string;
  name?: string;
  timezone: "Asia/Dhaka";
  utcOffset: "+06:00";
  classes: TrainClass[];
  stops: TrainStop[];
  createdBy?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export type CreateTrainStopInput = {
  stationCode: string;
  arrivalTime?: string;
  departureTime?: string;
};

export type CreateTrainInput = {
  actorId: string;
  actorRole: string;
  number: string;
  name?: string;
  acFareBdt: string | number;
  nonAcFareBdt: string | number;
  stops: CreateTrainStopInput[];
};

/** Public train representation returned on creation; never includes _id. */
export type CreatedTrain = {
  number: string;
  name?: string;
  timezone: "Asia/Dhaka";
  utcOffset: "+06:00";
  classes: TrainClass[];
  stops: TrainStop[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export class TrainError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "TrainError";
    this.status = status;
    this.code = code;
  }
}

export interface Station {
  _id?: ObjectId;
  code: string;
  name: string;
}

export const trainCollection = db.collection<Train>("trains");
export const stationsCollection = db.collection<Station>("stations");
