import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  readSession: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
  loadBooking: vi.fn(),
  initPayment: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  readSession: mocks.readSession,
}))

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}))

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    toString: (): string => "better-auth.session_token=test",
  })),
}))

vi.mock("@/api/bookings", () => ({
  loadBooking: mocks.loadBooking,
}))

vi.mock("@/api/payments", () => ({
  initPayment: mocks.initPayment,
}))

import PaymentPage from "./page"

const booking = {
  reference: "RTB-20261210-ABC234",
  status: "unpaid",
  trainNumber: "T101",
  journeyDate: "2026-12-10",
  class: "AC",
  seatNumbers: ["11", "13"],
  createdAt: "2026-12-06T06:00:00.000Z",
  updatedAt: "2026-12-06T06:00:00.000Z",
}

describe("payment page", () => {
  beforeEach(() => {
    mocks.readSession.mockReset()
    mocks.redirect.mockClear()
    mocks.loadBooking.mockReset()
    mocks.initPayment.mockReset()
    mocks.initPayment.mockResolvedValue({
      ok: true,
      url: "https://sandbox.example.com/pay",
    })
    mocks.readSession.mockResolvedValue({
      email: "rahim@example.com",
      role: "passenger",
    })
    mocks.loadBooking.mockResolvedValue({ ok: true, data: booking })
  })

  it("reviews the saved booking and calls the init endpoint on Pay Now", async () => {
    const user = userEvent.setup()

    render(
      await PaymentPage({
        params: Promise.resolve({ reference: booking.reference }),
      })
    )

    expect(mocks.loadBooking).toHaveBeenCalledWith(
      booking.reference,
      "better-auth.session_token=test"
    )
    expect(screen.getByText(`Booking ${booking.reference}`)).toBeInTheDocument()
    expect(screen.getByText("Train: T101")).toBeInTheDocument()
    expect(screen.getByText("Journey date: 2026-12-10")).toBeInTheDocument()
    expect(screen.getByText("Seats: 11, 13")).toBeInTheDocument()
    expect(screen.getByText("Status: unpaid")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Pay Now" }))

    expect(mocks.initPayment).toHaveBeenCalledTimes(1)
    expect(mocks.initPayment).toHaveBeenCalledWith({
      reference: booking.reference,
      trainNumber: booking.trainNumber,
      journeyDate: booking.journeyDate,
      class: booking.class,
      seatNumbers: booking.seatNumbers,
    })
    expect(
      await screen.findByRole("link", { name: "Continue to payment" })
    ).toHaveAttribute("href", "https://sandbox.example.com/pay")
  })

  it("shows an error when the init endpoint fails", async () => {
    const user = userEvent.setup()
    mocks.initPayment.mockResolvedValue({
      ok: false,
      message: "Could not start payment. Try again.",
    })

    render(
      await PaymentPage({
        params: Promise.resolve({ reference: booking.reference }),
      })
    )

    await user.click(screen.getByRole("button", { name: "Pay Now" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not start payment. Try again."
    )
    expect(
      screen.queryByRole("link", { name: "Continue to payment" })
    ).not.toBeInTheDocument()
  })

  it("shows not found when the booking is unknown or belongs to someone else", async () => {
    mocks.loadBooking.mockResolvedValue({
      ok: false,
      code: "NOT_FOUND",
      message: "Booking not found.",
    })

    render(
      await PaymentPage({
        params: Promise.resolve({ reference: booking.reference }),
      })
    )

    expect(screen.getByText("Booking not found")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Pay Now" })
    ).not.toBeInTheDocument()
  })

  it("redirects a guest to login with a returnTo link", async () => {
    mocks.readSession.mockResolvedValue(null)

    await expect(
      PaymentPage({
        params: Promise.resolve({ reference: booking.reference }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/login?returnTo=%2Fpayment%2FRTB-20261210-ABC234"
    )
  })
})
