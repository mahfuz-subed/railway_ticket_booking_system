import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import { body, validationResult } from "express-validator";
import rateLimit from "express-rate-limit";

import requireOrigin from "../../middlewares/require-origin.ts";

import adminController from "./admin.controller.ts";

export const adminRouter = Router();

const roleChangeLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many requests." } },
});

const validateRoleChange = (req: Request, res: Response, next: NextFunction) => {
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

adminRouter.get("/summary", adminController.getSummary);

adminRouter.get("/", adminController.listUsers);

adminRouter.patch(
  "/role",
  roleChangeLimit,
  requireOrigin,
  body("email").isEmail().withMessage("Enter a valid email address."),
  body("role")
    .isIn(["passenger", "operator", "admin"])
    .withMessage("Choose passenger, operator or admin."),
  validateRoleChange,
  adminController.changeRole,
);
