import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { CreatedBooking, PaginationInfo } from "@/api/bookings"
import { BookingList } from "@/components/dashboard/booking-list"

const bookings: CreatedBooking[] = [
  {
    reference: "RTB-20261210-ABC234",
    status: "paid",
    trainNumber: "T101",
    journeyDate: "2026-12-10",
    class: "AC",
    seatNumbers: ["11", "13"],
    createdAt: "2026-12-06T06:00:00.000Z",
    updatedAt: "2026-12-07T09:00:00.000Z",
  },
  {
    reference: "RTB-20261209-ABC236",
    status: "cancelled",
    trainNumber: "T102",
    journeyDate: "2026-12-09",
    class: "NON_AC",
    seatNumbers: ["4"],
    createdAt: "2026-12-05T06:00:00.000Z",
    updatedAt: "2026-12-05T06:00:00.000Z",
  },
]

const pagination: PaginationInfo = {
  page: 1,
  pageSize: 2,
  total: 2,
  totalPages: 1,
}

describe("booking list", () => {
  it("renders the bookings and the page summary from its props", () => {
    render(<BookingList bookings={bookings} pagination={pagination} />)

    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("RTB-20261210-ABC234")).toBeInTheDocument()
    expect(screen.getByText("RTB-20261209-ABC236")).toBeInTheDocument()
    expect(screen.getByText("T101")).toBeInTheDocument()
    expect(screen.getByText("11, 13")).toBeInTheDocument()
    expect(screen.getByText("paid")).toBeInTheDocument()
    expect(screen.getByText("cancelled")).toBeInTheDocument()
    expect(screen.getByText("Page 1 of 1 · 2 bookings")).toBeInTheDocument()
  })
})
