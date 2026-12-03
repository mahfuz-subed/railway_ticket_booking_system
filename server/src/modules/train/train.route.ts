import { Router } from "express";
import trainController from "./train.controller.ts";

export const trainRouter = Router({ caseSensitive: true, strict: true });

trainRouter.get("/", trainController.getAllTrains);
