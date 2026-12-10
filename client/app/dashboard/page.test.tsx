import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  loadAdminSummary: vi.fn(),
  cookies: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  ALL_ROLES: ["passenger", "operator", "admin"],
  requireRole: mocks.requireRole,
}))

vi.mock("@/api/admin", () => ({
  loadAdminSummary: mocks.loadAdminSummary,
}))

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}))

import DashboardPage from "./page"

describe("dashboard overview", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
    mocks.loadAdminSummary.mockReset()
    mocks.cookies.mockReset()
    mocks.cookies.mockResolvedValue({ toString: () => "cookie=abc" })
    mocks.loadAdminSummary.mockResolvedValue({
      ok: true,
      data: { totalBookings: 6, unpaid: 3, paid: 2, cancelled: 1 },
    })
  })

  it("shows admin links and the booking summary to an admin", async () => {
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
    expect(mocks.loadAdminSummary).toHaveBeenCalledWith("cookie=abc")
    expect(screen.getByText("Total bookings")).toBeInTheDocument()
    expect(screen.getByText("6")).toBeInTheDocument()
    expect(screen.getByText("3")).toBeInTheDocument()
    expect(screen.getByText("2")).toBeInTheDocument()
    expect(screen.getByText("1")).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /Search trains/ })
    ).not.toBeInTheDocument()
  })

  it("shows operator links without loading the summary", async () => {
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
    expect(mocks.loadAdminSummary).not.toHaveBeenCalled()
    expect(screen.queryByText("Total bookings")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /User management/ })
    ).not.toBeInTheDocument()
  })

  it("shows passenger links without loading the summary", async () => {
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
    expect(mocks.loadAdminSummary).not.toHaveBeenCalled()
    expect(screen.queryByText("Total bookings")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /User management/ })
    ).not.toBeInTheDocument()
  })

  it("shows an error instead of false counts when the summary fails", async () => {
    mocks.requireRole.mockResolvedValue({
      email: "admin@example.com",
      role: "admin",
    })
    mocks.loadAdminSummary.mockResolvedValue({
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    })

    render(await DashboardPage())

    expect(screen.getByRole("alert").textContent).toBe(
      "Could not load the booking summary."
    )
    expect(screen.queryByText("Total bookings")).not.toBeInTheDocument()
  })
})
