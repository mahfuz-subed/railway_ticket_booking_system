import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

import TrainsPage from "./page"

describe("operator trains page", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
    mocks.requireRole.mockResolvedValue({
      email: "salma@example.com",
      role: "operator",
    })
  })

  it("requires the operator role, shows 5 sample trains, and links to new train", async () => {
    render(await TrainsPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["operator"])
    expect(screen.getByRole("heading", { name: "Trains" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "New train" })).toHaveAttribute(
      "href",
      "/dashboard/trains/new"
    )

    for (const number of ["T101", "T204", "T309", "T412", "T518"]) {
      expect(screen.getByText(number)).toBeInTheDocument()
    }

    expect(screen.getAllByRole("button", { name: "View" })).toHaveLength(5)
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(5)
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(5)
    expect(screen.getAllByRole("button", { name: "View" })[0]).toBeDisabled()

    const ticketsLinks = screen.getAllByRole("link", { name: "Tickets" })
    expect(ticketsLinks).toHaveLength(5)
    expect(ticketsLinks[0]).toHaveAttribute(
      "href",
      "/dashboard/trains/T101/tickets"
    )
  })
})
