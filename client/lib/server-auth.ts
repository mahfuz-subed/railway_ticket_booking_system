import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export const ALL_ROLES = ["passenger", "operator", "admin"] as const

export type UserRole = (typeof ALL_ROLES)[number]

export type SessionInfo = {
  email: string
  role: UserRole
}

function isUserRole(value: unknown): value is UserRole {
  return value === "passenger" || value === "operator" || value === "admin"
}

function parseSession(payload: unknown): SessionInfo | null {
  if (typeof payload !== "object" || payload === null || !("user" in payload)) {
    return null
  }

  const user = payload.user
  if (
    typeof user !== "object" ||
    user === null ||
    !("email" in user) ||
    !("role" in user) ||
    typeof user.email !== "string" ||
    !isUserRole(user.role)
  ) {
    return null
  }

  return { email: user.email, role: user.role }
}

const serverUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
)
  .replace(/\/+$/, "")
  .replace(/\/api\/?$/, "")

export async function readSession(): Promise<SessionInfo | null> {
  const cookieStore = await cookies()

  let response: Response
  try {
    response = await fetch(`${serverUrl}/api/auth/get-session`, {
      headers: { cookie: cookieStore.toString() },
      cache: "no-store",
    })
  } catch {
    return null
  }

  if (!response.ok) {
    return null
  }

  const payload: unknown = await response.json().catch(() => null)
  return parseSession(payload)
}

export async function requireRole(allowed: readonly UserRole[]) {
  const session = await readSession()

  if (!session) {
    redirect("/login")
  }

  if (!allowed.includes(session.role)) {
    redirect("/unauthorized")
  }

  return session
}
