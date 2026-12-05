import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import BookingPage from "./page"

describe("booking page", () => {
  it("shows the selected train and links back to the previous search", async () => {
    render(
      await BookingPage({
        searchParams: Promise.resolve({
          train: "T101",
          origin: "DAC",
          destination: "CHT",
          date: "2026-12-10",
        }),
      })
    )

    expect(
      screen.getByRole("heading", { name: "Booking" })
    ).toBeInTheDocument()
    expect(screen.getByText("Selected train: T101")).toBeInTheDocument()
    expect(
      screen.getByText("DAC → CHT · Journey date: 2026-12-10")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Back to search" })
    ).toHaveAttribute(
      "href",
      "/search?origin=DAC&destination=CHT&date=2026-12-10"
    )
  })
})
