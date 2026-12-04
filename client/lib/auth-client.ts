import { createAuthClient } from "better-auth/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";
const serverUrl = apiUrl.replace(/\/api\/?$/, "");

export const authClient = createAuthClient({
  baseURL: serverUrl,
});

export const { signIn, signUp, signOut, useSession } = authClient;
