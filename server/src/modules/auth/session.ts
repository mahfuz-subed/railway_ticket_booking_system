import type { Request } from "express";

import { auth } from "../../config/auth.ts";

export type SessionActor = {
  id: string;
  email: string;
  role: string;
};

const getSessionActor = async (req: Request): Promise<SessionActor | null> => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === "string") {
      headers.set(name, value);
    } else if (Array.isArray(value)) {
      headers.set(name, value.join(", "));
    }
  }

  const session = await auth.api.getSession({ headers });
  if (!session?.user) {
    return null;
  }

  const role = session.user.role;
  return {
    id: session.user.id,
    email: session.user.email,
    role: typeof role === "string" ? role : "passenger",
  };
};

export default {
  getSessionActor,
};
