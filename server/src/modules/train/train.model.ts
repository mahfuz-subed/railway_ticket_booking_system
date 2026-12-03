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
  _id: string;
  number: string;
  name?: string;
  timezone: "Asia/Dhaka";
  utcOffset: "+06:00";
  classes: TrainClass[];
  stops: TrainStop[];
  createdAt: string;
  updatedAt: string;
}

export const trainCollection = db.collection<Train>("trains");
