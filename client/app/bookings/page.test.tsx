import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  loadBookings: vi.fn(),
  cookies: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

vi.mock("@/api/bookings", () => ({
  loadBookings: mocks.loadBookings,
}))

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}))

import BookingsPage from "./page"

const paidBooking = {
  reference: "RTB-20261210-ABC234",
  status: "paid",
  trainNumber: "T101",
  journeyDate: "2026-12-10",
  class: "AC",
  seatNumbers: ["11", "13"],
  createdAt: "2026-12-06T06:00:00.000Z",
  updatedAt: "2026-12-07T09:00:00.000Z",
}

const unpaidBooking = {
  reference: "RTB-20261205-ABC235",
  status: "unpaid",
  trainNumber: "T102",
  journeyDate: "2026-12-05",
  class: "NON_AC",
  seatNumbers: ["4"],
  createdAt: "2026-12-05T06:00:00.000Z",
  updatedAt: "2026-12-05T06:00:00.000Z",
}

function stubSession() {
  mocks.requireRole.mockResolvedValue({
    email: "rahim@example.com",
    role: "passenger",
  })
  mocks.cookies.mockResolvedValue({ toString: () => "cookie=abc" })
}

describe("my bookings page", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("requires the passenger role, loads the bookings and shows the empty state", async () => {
    stubSession()
    mocks.loadBookings.mockResolvedValue({ ok: true, data: [], count: 0 })

    render(await BookingsPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["passenger"])
    expect(mocks.cookies).toHaveBeenCalled()
    expect(mocks.loadBookings).toHaveBeenCalledWith("cookie=abc")
    expect(
      screen.getByRole("heading", { name: "My bookings" })
    ).toBeInTheDocument()
    expect(
      screen.getByText("No bookings yet. Find a train to get started.")
    ).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Search trains" })).toHaveAttribute(
      "href",
      "/"
    )
  })

  it("displays each loaded booking in a table", async () => {
    stubSession()
    mocks.loadBookings.mockResolvedValue({
      ok: true,
      data: [paidBooking, unpaidBooking],
      count: 2,
    })

    render(await BookingsPage())

    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("RTB-20261210-ABC234")).toBeInTheDocument()
    expect(screen.getByText("RTB-20261205-ABC235")).toBeInTheDocument()
    expect(screen.getByText("T101")).toBeInTheDocument()
    expect(screen.getByText("T102")).toBeInTheDocument()
    expect(screen.getByText("2026-12-10")).toBeInTheDocument()
    expect(screen.getByText("AC")).toBeInTheDocument()
    expect(screen.getByText("11, 13")).toBeInTheDocument()
    expect(screen.getByText("paid")).toBeInTheDocument()
    expect(screen.getByText("unpaid")).toBeInTheDocument()
    expect(
      screen.queryByText("No bookings yet. Find a train to get started.")
    ).not.toBeInTheDocument()
  })

  it("shows an error instead of an empty state when loading fails", async () => {
    const writeMock = vi
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true)
    stubSession()
    mocks.loadBookings.mockResolvedValue({
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    })

    render(await BookingsPage())

    expect(
      screen.getByRole("alert").textContent
    ).toBe("Could not load your bookings. Try again.")
    expect(
      screen.queryByText("No bookings yet. Find a train to get started.")
    ).not.toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Search trains" })).toBeInTheDocument()

    const lines = writeMock.mock.calls.map(([chunk]) => String(chunk))
    expect(lines).toHaveLength(1)
    expect(JSON.parse(lines[0])).toMatchObject({
      level: "error",
      message: "Could not load bookings",
      code: "NETWORK_ERROR",
    })
  })
})
