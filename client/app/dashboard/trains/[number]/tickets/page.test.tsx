import { render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  loadTrainBookings: vi.fn(),
  cookies: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

vi.mock("@/api/bookings", () => ({
  loadTrainBookings: mocks.loadTrainBookings,
}))

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}))

import TicketsPage from "./page"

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

function renderPage() {
  return TicketsPage({ params: Promise.resolve({ number: "T101" }) })
}

describe("train tickets page", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
    mocks.loadTrainBookings.mockReset()
    mocks.cookies.mockReset()
    mocks.requireRole.mockResolvedValue({
      email: "salma@example.com",
      role: "operator",
    })
    mocks.cookies.mockResolvedValue({ toString: () => "cookie=abc" })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("requires staff access and displays the train's bookings", async () => {
    mocks.loadTrainBookings.mockResolvedValue({
      ok: true,
      data: [booking],
      count: 1,
    })

    render(await renderPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["operator", "admin"])
    expect(mocks.loadTrainBookings).toHaveBeenCalledWith("T101", "cookie=abc")
    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("RTB-20261210-ABC234")).toBeInTheDocument()
    expect(screen.getByText("2026-12-10")).toBeInTheDocument()
    expect(screen.getByText("AC")).toBeInTheDocument()
    expect(screen.getByText("11, 13")).toBeInTheDocument()
    expect(screen.getByText("paid")).toBeInTheDocument()
    expect(screen.getByText("Train T101")).toBeInTheDocument()
  })

  it("shows an empty state when the train has no bookings", async () => {
    mocks.loadTrainBookings.mockResolvedValue({ ok: true, data: [], count: 0 })

    render(await renderPage())

    expect(screen.getByText("No tickets for T101 yet.")).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  it("shows an error when loading fails", async () => {
    mocks.loadTrainBookings.mockResolvedValue({
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    })

    render(await renderPage())

    expect(screen.getByRole("alert").textContent).toBe(
      "Could not load tickets. Try again."
    )
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })
})
