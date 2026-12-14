import { render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  loadAllBookings: vi.fn(),
  cookies: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

vi.mock("@/api/bookings", () => ({
  loadAllBookings: mocks.loadAllBookings,
}))

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}))

import BookingsPage from "./page"

const booking = {
  reference: "RTB-20261210-ABC234",
  status: "paid",
  trainNumber: "T101",
  journeyDate: "2026-12-10",
  class: "AC",
  seatNumbers: ["11", "13"],
  createdAt: "2026-12-06T06:00:00.000Z",
  updatedAt: "2026-12-07T09:00:00.000Z",
}

const otherBooking = {
  reference: "RTB-20261209-ABC236",
  status: "cancelled",
  trainNumber: "T102",
  journeyDate: "2026-12-09",
  class: "NON_AC",
  seatNumbers: ["4"],
  createdAt: "2026-12-05T06:00:00.000Z",
  updatedAt: "2026-12-05T06:00:00.000Z",
}

function renderPage() {
  return BookingsPage()
}

describe("staff bookings page", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
    mocks.loadAllBookings.mockReset()
    mocks.cookies.mockReset()
    mocks.requireRole.mockResolvedValue({
      email: "op@example.com",
      role: "operator",
    })
    mocks.cookies.mockResolvedValue({ toString: () => "cookie=abc" })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("requires staff access and displays every booking in one table", async () => {
    mocks.loadAllBookings.mockResolvedValue({
      ok: true,
      data: [booking, otherBooking],
      count: 2,
      pagination: { page: 1, pageSize: 2, total: 2, totalPages: 1 },
    })

    render(await renderPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["operator", "admin"])
    expect(mocks.loadAllBookings).toHaveBeenCalledWith("cookie=abc", 1, 10)
    expect(screen.getByText("Page 1 of 1 · 2 bookings")).toBeInTheDocument()
    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("RTB-20261210-ABC234")).toBeInTheDocument()
    expect(screen.getByText("RTB-20261209-ABC236")).toBeInTheDocument()
    expect(screen.getByText("T101")).toBeInTheDocument()
    expect(screen.getByText("T102")).toBeInTheDocument()
    expect(screen.getByText("2026-12-10")).toBeInTheDocument()
    expect(screen.getByText("11, 13")).toBeInTheDocument()
    expect(screen.getByText("paid")).toBeInTheDocument()
    expect(screen.getByText("cancelled")).toBeInTheDocument()
  })

  it("shows an empty state when there are no bookings", async () => {
    mocks.loadAllBookings.mockResolvedValue({ ok: true, data: [], count: 0 })

    render(await renderPage())

    expect(screen.getByText("No bookings yet.")).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  it("shows an error when loading fails", async () => {
    mocks.loadAllBookings.mockResolvedValue({
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    })

    render(await renderPage())

    expect(screen.getByRole("alert").textContent).toBe(
      "Could not load bookings. Try again."
    )
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })
})
