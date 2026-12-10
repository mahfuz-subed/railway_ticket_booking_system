import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

import authSession from "../auth/session.ts";

import adminService from "./admin.service.ts";
import { AdminError, isRoleChangeBody } from "./admin.model.ts";

const changeRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new AdminError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }

    if (!isRoleChangeBody(req.body)) {
      throw new AdminError(422, "VALIDATION_FAILED", "Email and role are required.");
    }

    const data = await adminService.changeRole({
      actorEmail: actor.email,
      actorRole: actor.role,
      targetEmail: req.body.email,
      requestedRole: req.body.role,
    });

    res.json({ data, meta: { requestId: randomUUID() } });
  } catch (error) {
    next(error);
  }
};

const listUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new AdminError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }

    const data = await adminService.listUsers(actor.role);
    res.json({
      data,
      meta: { count: data.length, requestId: randomUUID() },
    });
  } catch (error) {
    next(error);
  }
};

const getSummary = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new AdminError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }

    const data = await adminService.loadBookingSummary(actor.role);
    res.json({ data, meta: { requestId: randomUUID() } });
  } catch (error) {
    next(error);
  }
};

export default {
  changeRole,
  listUsers,
  getSummary,
};
