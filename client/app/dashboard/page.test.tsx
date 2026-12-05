import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  ALL_ROLES: ["passenger", "operator", "admin"],
  requireRole: mocks.requireRole,
}))

import DashboardPage from "./page"

describe("dashboard overview", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
  })

  it("shows admin links to an admin", async () => {
    mocks.requireRole.mockResolvedValue({
      email: "admin@example.com",
      role: "admin",
    })

    render(await DashboardPage())

    expect(
      screen.getByRole("heading", { name: "Admin dashboard" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: /User management/ })
    ).toHaveAttribute("href", "/dashboard/roles")
    expect(
      screen.queryByRole("link", { name: /Search trains/ })
    ).not.toBeInTheDocument()
  })

  it("shows operator links to an operator", async () => {
    mocks.requireRole.mockResolvedValue({
      email: "op@example.com",
      role: "operator",
    })

    render(await DashboardPage())

    expect(
      screen.getByRole("heading", { name: "Operator dashboard" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: /Operator console/ })
    ).toHaveAttribute("href", "/dashboard/operator")
    expect(
      screen.queryByRole("link", { name: /User management/ })
    ).not.toBeInTheDocument()
  })

  it("shows passenger links and no admin links to a passenger", async () => {
    mocks.requireRole.mockResolvedValue({
      email: "rahim@example.com",
      role: "passenger",
    })

    render(await DashboardPage())

    expect(
      screen.getByRole("heading", { name: "Passenger dashboard" })
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Search trains/ })).toHaveAttribute(
      "href",
      "/"
    )
    expect(
      screen.queryByRole("link", { name: /User management/ })
    ).not.toBeInTheDocument()
  })
})
