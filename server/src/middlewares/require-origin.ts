import type { NextFunction, Request, Response } from "express";

import { clientOrigin } from "../config/auth.ts";

const requireOrigin = (req: Request, res: Response, next: NextFunction) => {
  const origin = req.get("origin");

  if (origin !== clientOrigin) {
    res.status(403).json({
      error: {
        code: "CSRF_REJECTED",
        message: "Request origin was rejected.",
      },
    });
    return;
  }

  next();
};

export default requireOrigin;
