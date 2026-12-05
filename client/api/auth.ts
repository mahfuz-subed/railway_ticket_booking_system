import { authClient } from "@/lib/auth-client"

export type AuthActionResult =
  { ok: true; data: unknown } | { ok: false; message: string }

export type UserRole = "passenger" | "operator" | "admin"

function toAuthResult(response: unknown, fallback: string): AuthActionResult {
  if (typeof response !== "object" || response === null) {
    return { ok: false, message: fallback }
  }

  if ("error" in response && response.error) {
    const error = response.error
    if (
      typeof error === "object" &&
      error !== null &&
      "message" in error &&
      typeof error.message === "string"
    ) {
      return { ok: false, message: error.message }
    }
    return { ok: false, message: fallback }
  }

  return { ok: true, data: "data" in response ? response.data : null }
}

export async function register(name: string, email: string, password: string) {
  const response = await authClient.signUp.email({ name, email, password })
  return toAuthResult(response, "Could not create your account. Try again.")
}

export async function login(email: string, password: string) {
  const response = await authClient.signIn.email({ email, password })
  return toAuthResult(response, "Email or password is incorrect.")
}

export async function logout() {
  const response = await authClient.signOut()
  return toAuthResult(response, "Could not log out. Try again.")
}

export async function getSession() {
  return authClient.getSession()
}

function isUserRole(value: unknown): value is UserRole {
  return value === "passenger" || value === "operator" || value === "admin"
}

export async function getSessionRole(): Promise<UserRole | null> {
  const session = await getSession()
  const user: unknown = session.data?.user

  if (typeof user !== "object" || user === null || !("role" in user)) {
    return null
  }

  return isUserRole(user.role) ? user.role : null
}
