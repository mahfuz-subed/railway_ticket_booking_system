import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

import OperatorPage from "./page"

describe("operator dashboard page", () => {
  it("requires the operator role and shows the placeholder", async () => {
    mocks.requireRole.mockReset()
    mocks.requireRole.mockResolvedValue({
      email: "salma@example.com",
      role: "operator",
    })

    render(await OperatorPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["operator"])
    expect(
      screen.getByRole("heading", { name: "Operator console" })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Operator tools are coming soon/)
    ).toBeInTheDocument()
  })
})
