import { describe, expect, it } from "vitest"

import { destinationForRole } from "./role-destination"

describe("post-authentication destination", () => {
  it("sends a visitor with no session role back to sign in", () => {
    expect(destinationForRole(null)).toBe("/login")
  })

  it("sends an admin to the user management table", () => {
    expect(destinationForRole("admin", "/some/draft")).toBe("/dashboard/roles")
  })

  it("sends an operator to the operator console", () => {
    expect(destinationForRole("operator")).toBe("/dashboard/operator")
  })

  it("sends a passenger to their saved seat draft when one exists", () => {
    expect(destinationForRole("passenger", "/trains/T101/seats")).toBe(
      "/trains/T101/seats"
    )
  })

  it("sends a passenger to the dashboard when there is no draft", () => {
    expect(destinationForRole("passenger")).toBe("/dashboard")
  })
})
