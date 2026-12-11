import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

import authSession from "../auth/session.ts";
import { ChatError } from "./chat.model.ts";
import chatService from "./chat.service.ts";

const createChat = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actor = await authSession.getSessionActor(req);
    if (!actor) {
      throw new ChatError(401, "AUTH_REQUIRED", "Please log in to continue.");
    }
    if (actor.role !== "passenger") {
      throw new ChatError(403, "ROLE_FORBIDDEN", "Only a passenger can chat.");
    }

    const text = typeof req.body?.text === "string" ? req.body.text : "";
    const data = await chatService.createChat(text, actor.id);

    res.status(201).json({ data, meta: { requestId: randomUUID() } });
  } catch (error) {
    next(error);
  }
};

export default { createChat };
