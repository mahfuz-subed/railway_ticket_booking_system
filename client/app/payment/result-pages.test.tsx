import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import CancelPage from "./cancel/page"
import FailurePage from "./failure/page"
import SuccessPage from "./success/page"

describe("payment result pages", () => {
  it("shows a success message with links to bookings and search", () => {
    render(<SuccessPage />)

    expect(screen.getByText("Payment successful")).toBeInTheDocument()
    expect(screen.getByText("Your payment was completed.")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "View my bookings" })
    ).toHaveAttribute("href", "/bookings")
    expect(
      screen.getByRole("link", { name: "Search another train" })
    ).toHaveAttribute("href", "/search")
  })

  it("shows a failure message and explains the booking is still unpaid", () => {
    render(<FailurePage />)

    expect(screen.getByText("Payment failed")).toBeInTheDocument()
    expect(
      screen.getByText(
        "The payment could not be completed. Your booking is still unpaid."
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Back to booking" })
    ).toHaveAttribute("href", "/booking")
  })

  it("shows a cancellation message and a link back to booking", () => {
    render(<CancelPage />)

    expect(screen.getByText("Payment cancelled")).toBeInTheDocument()
    expect(
      screen.getByText(
        "You cancelled the payment. Your booking is still unpaid."
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Back to booking" })
    ).toHaveAttribute("href", "/booking")
  })
})
