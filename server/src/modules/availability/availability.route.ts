import express, { type Request, type Response } from "express";

export const availabilityRouter = express.Router({ caseSensitive: true, strict: true });

availabilityRouter.get("/", (req: Request, res: Response) => {
  res.send("Welcome to availability route");
});

availabilityRouter.get("/events", (req, res) => {
  res.send({ message: "hi hi ha ha" });
});
