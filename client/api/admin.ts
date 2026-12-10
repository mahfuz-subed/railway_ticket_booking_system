export type UserRole = "passenger" | "operator" | "admin"

export type AdminActionResult =
  | { ok: true; data: { email: string; role: UserRole } }
  | { ok: false; code: string; message: string }

export type AdminUser = {
  email: string
  name: string
  role: UserRole
  createdAt: string
}

export type AdminUserListResult =
  | { ok: true; data: AdminUser[]; count: number }
  | { ok: false; code: string; message: string }

export type BookingStatusSummary = {
  totalBookings: number
  unpaid: number
  paid: number
  cancelled: number
}

export type AdminSummaryResult =
  | { ok: true; data: BookingStatusSummary }
  | { ok: false; code: string; message: string }

function isUserRole(value: string): value is UserRole {
  return value === "passenger" || value === "operator" || value === "admin"
}

const configuredUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
)
  .replace(/\/+$/, "")
  .replace(/\/v1$/, "")

// Domain endpoints live under /api/v1; Better Auth keeps using the bare server URL.
const apiUrl = `${configuredUrl}/v1`

function parseError(payload: unknown, fallback: string) {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("error" in payload)
  ) {
    return { code: "UNKNOWN", message: fallback }
  }

  const error = payload.error
  if (typeof error !== "object" || error === null) {
    return { code: "UNKNOWN", message: fallback }
  }

  const code =
    "code" in error && typeof error.code === "string" ? error.code : "UNKNOWN"
  const message =
    "message" in error && typeof error.message === "string"
      ? error.message
      : fallback

  return { code, message }
}

function isAdminUser(value: unknown): value is AdminUser {
  if (typeof value !== "object" || value === null) {
    return false
  }
  if (
    !("email" in value) ||
    !("name" in value) ||
    !("role" in value) ||
    !("createdAt" in value)
  ) {
    return false
  }
  return (
    typeof value.email === "string" &&
    typeof value.name === "string" &&
    typeof value.role === "string" &&
    typeof value.createdAt === "string" &&
    isUserRole(value.role)
  )
}

function parseAdminUserList(payload: unknown) {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("data" in payload) ||
    !("meta" in payload) ||
    !Array.isArray(payload.data) ||
    !payload.data.every(isAdminUser)
  ) {
    return null
  }

  const meta = payload.meta
  if (
    typeof meta !== "object" ||
    meta === null ||
    !("count" in meta) ||
    typeof meta.count !== "number"
  ) {
    return null
  }

  return { users: payload.data, count: meta.count }
}

function parseRoleChangeSuccess(payload: unknown) {
  if (typeof payload !== "object" || payload === null || !("data" in payload)) {
    return null
  }

  const data = payload.data
  if (
    typeof data !== "object" ||
    data === null ||
    !("email" in data) ||
    !("role" in data) ||
    typeof data.email !== "string" ||
    typeof data.role !== "string"
  ) {
    return null
  }

  if (!isUserRole(data.role)) {
    return null
  }

  return { email: data.email, role: data.role }
}

export async function changeUserRole(
  email: string,
  role: UserRole
): Promise<AdminActionResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/admin/users/role`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      payload,
      "Could not change the role. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseRoleChangeSuccess(payload)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data }
}

export async function listUsers(): Promise<AdminUserListResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/admin/users`, {
      method: "GET",
      credentials: "include",
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      payload,
      "Could not load users. Try again."
    )
    return { ok: false, code, message }
  }

  const parsed = parseAdminUserList(payload)
  if (!parsed) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data: parsed.users, count: parsed.count }
}

function parseAdminSummary(payload: unknown): BookingStatusSummary | null {
  if (typeof payload !== "object" || payload === null || !("data" in payload)) {
    return null
  }

  const data = payload.data
  if (typeof data !== "object" || data === null) {
    return null
  }

  const record = data as Record<string, unknown>
  const fields = ["totalBookings", "unpaid", "paid", "cancelled"] as const
  for (const field of fields) {
    if (typeof record[field] !== "number") {
      return null
    }
  }

  return {
    totalBookings: record.totalBookings as number,
    unpaid: record.unpaid as number,
    paid: record.paid as number,
    cancelled: record.cancelled as number,
  }
}

export async function loadAdminSummary(
  cookieHeader: string
): Promise<AdminSummaryResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/admin/users/summary`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      payload,
      "Could not load the dashboard summary. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseAdminSummary(payload)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data }
}
