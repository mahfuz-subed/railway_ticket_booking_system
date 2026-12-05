import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

import NewTrainPage from "./page"

describe("operator new train page", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
    mocks.requireRole.mockResolvedValue({
      email: "salma@example.com",
      role: "operator",
    })
  })

  it("requires the operator role and renders the train creation form", async () => {
    render(await NewTrainPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["operator"])
    expect(
      screen.getByRole("heading", { name: "Create a train" })
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Back to trains" })).toHaveAttribute(
      "href",
      "/dashboard/trains"
    )
    expect(screen.getByLabelText("Train number")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Save train" })
    ).toBeInTheDocument()
  })
})
