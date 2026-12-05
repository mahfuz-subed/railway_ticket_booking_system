import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

import { client, db } from "./db.ts";

const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;
export const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:3000";

if (!secret || !baseURL) {
  throw new Error("BETTER_AUTH_SECRET and BETTER_AUTH_URL must be set");
}

export const auth = betterAuth({
  secret,
  baseURL,
  trustedOrigins: [clientOrigin],
  database: mongodbAdapter(db, { client, transaction: true }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: false,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "passenger",
        required: true,
        input: false,
      },
    },
  },
});
