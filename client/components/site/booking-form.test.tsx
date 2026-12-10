import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { BookingForm } from "./booking-form"

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}))

async function fillAndReview(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Passenger name"), "Rahim Ahmed")
  await user.type(screen.getByLabelText("Email"), "rahim@example.com")
  await user.type(screen.getByLabelText("Phone number"), "01711000000")
  await user.selectOptions(screen.getByLabelText("Class"), "NON_AC")
  await user.clear(screen.getByLabelText("Number of seats"))
  await user.type(screen.getByLabelText("Number of seats"), "2")
  await user.click(screen.getByRole("button", { name: "Review booking" }))
}

describe("BookingForm", () => {
  beforeEach(() => {
    mocks.push.mockReset()
    vi.stubGlobal("fetch", vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("validates required passenger details before previewing", async () => {
    const user = userEvent.setup()
    render(<BookingForm trainNumber="T101" date="2026-12-10" />)

    await user.click(screen.getByRole("button", { name: "Review booking" }))

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter the passenger name."
    )
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("shows a preview without calling the API until Save booking is clicked", async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)

    render(
      <BookingForm
        trainNumber="T101"
        origin="DAC"
        destination="CHT"
        date="2026-12-10"
      />
    )

    await fillAndReview(user)

    const status = screen.getByRole("status")
    expect(status).toHaveTextContent("Booking summary: T101")
    expect(status).toHaveTextContent("Rahim Ahmed")
    expect(status).toHaveTextContent(
      "Class: NON_AC · Seats: 2 · Date: 2026-12-10"
    )
    expect(status).toHaveTextContent("availability is not checked yet")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("saves the reviewed booking and redirects to its payment page", async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          reference: "RTB-20261210-ABC234",
          status: "unpaid",
          trainNumber: "T101",
          journeyDate: "2026-12-10",
          class: "NON_AC",
          seatNumbers: ["1", "2"],
          createdAt: "2026-12-06T06:00:00.000Z",
          updatedAt: "2026-12-06T06:00:00.000Z",
        },
      }),
    })
    vi.stubGlobal("fetch", fetchMock)

    render(<BookingForm trainNumber="T101" date="2026-12-10" />)
    await fillAndReview(user)
    await user.click(screen.getByRole("button", { name: "Save booking" }))

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/bookings",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainNumber: "T101",
          journeyDate: "2026-12-10",
          class: "NON_AC",
          seatNumbers: ["1", "2"],
        }),
      })
    )

    expect(mocks.push).toHaveBeenCalledWith("/payment/RTB-20261210-ABC234")
  })

  it("shows the server's error and keeps the form when saving fails", async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: { code: "VALIDATION_FAILED", message: "Invalid request." },
        }),
      })
    )

    render(<BookingForm trainNumber="T101" date="2026-12-10" />)
    await fillAndReview(user)
    await user.click(screen.getByRole("button", { name: "Save booking" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid request."
    )
    expect(mocks.push).not.toHaveBeenCalled()
    expect(screen.getByLabelText("Passenger name")).toHaveValue("Rahim Ahmed")
  })

  it("accepts a legacy numeric-only train number", async () => {
    const user = userEvent.setup()
    render(<BookingForm trainNumber="701" date="2026-12-10" />)

    await fillAndReview(user)

    expect(screen.getByRole("status")).toHaveTextContent("Booking summary: 701")
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("rejects a malformed train number before calling the API", async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)

    render(<BookingForm trainNumber="Subarna Express" date="2026-12-10" />)
    await fillAndReview(user)

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Select a valid train from search before booking."
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("shows the failing field names from a server validation error", async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: {
            code: "VALIDATION_FAILED",
            message: "Invalid request.",
            details: [{ field: "journeyDate", message: "Invalid value" }],
          },
        }),
      })
    )

    render(<BookingForm trainNumber="T101" date="2026-12-10" />)
    await fillAndReview(user)
    await user.click(screen.getByRole("button", { name: "Save booking" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid request. (journeyDate)"
    )
  })
})
