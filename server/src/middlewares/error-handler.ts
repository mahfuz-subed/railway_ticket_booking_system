import type { NextFunction, Request, Response } from "express";

import { AdminError } from "../modules/admin/admin.model.ts";
import { BookingError } from "../modules/booking/booking.model.ts";
import { ChatError } from "../modules/chat/chat.model.ts";
import { TrainError } from "../modules/train/train.model.ts";

const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  void _req;
  void _next;

  if (
    err instanceof AdminError ||
    err instanceof BookingError ||
    err instanceof ChatError ||
    err instanceof TrainError
  ) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  process.stderr.write(
    `${JSON.stringify({ level: "error", message: "Unhandled request failure" })}\n`,
  );
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong." },
  });
};

export default errorHandler;
