import type { ObjectId } from "mongodb";

import { db } from "../../config/db.ts";

export interface ChatDocument {
  _id?: ObjectId;
  ownerId: string;
  text: string;
  reply: string;
  model: string;
  createdAt: Date;
}

/** Public chat result; never includes _id or ownerId. */
export type CreatedChat = {
  message: string;
};

export class ChatError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ChatError";
    this.status = status;
    this.code = code;
  }
}

export const chatsCollection = db.collection<ChatDocument>("chats");
