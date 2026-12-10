import type { UserRole } from "@/api/auth"

export function readSafeReturnTo(search: string): string | null {
  const raw = new URLSearchParams(search).get("returnTo")
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return null
  }
  return raw
}

export function destinationForRole(
  role: UserRole | null,
  returnTo: string | null = null
): string {
  if (role === null) {
    return "/login"
  }

  if (role === "admin") {
    return "/dashboard/roles"
  }

  if (role === "operator") {
    return "/dashboard/operator"
  }

  return returnTo ?? "/dashboard"
}
