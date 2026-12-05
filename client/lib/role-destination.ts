import type { UserRole } from "@/api/auth"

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
