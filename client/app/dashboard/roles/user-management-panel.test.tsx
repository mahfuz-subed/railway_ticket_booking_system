import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  listUsers: vi.fn(),
  changeUserRole: vi.fn(),
}))

vi.mock("@/api/admin", () => ({
  listUsers: mocks.listUsers,
  changeUserRole: mocks.changeUserRole,
}))

import { UserManagementPanel } from "./user-management-panel"

const rahim = {
  email: "rahim@example.com",
  name: "Rahim Ahmed",
  role: "passenger" as const,
  createdAt: "2026-12-01T00:00:00.000Z",
}

describe("user management panel", () => {
  beforeEach(() => {
    mocks.listUsers.mockReset()
    mocks.changeUserRole.mockReset()
    mocks.listUsers.mockResolvedValue({ ok: true, data: [rahim], count: 1 })
    mocks.changeUserRole.mockResolvedValue({
      ok: true,
      data: { email: rahim.email, role: "operator" },
    })
  })

  it("shows the user counts and rows returned by the API", async () => {
    render(<UserManagementPanel />)

    expect(await screen.findByText("Rahim Ahmed")).toBeInTheDocument()
    expect(screen.getByText("Total users")).toBeInTheDocument()
    expect(screen.getByText("Passengers")).toBeInTheDocument()
    expect(screen.getByText("Operators")).toBeInTheDocument()
    expect(screen.getByText("Admins")).toBeInTheDocument()
    expect(screen.getByText("rahim@example.com")).toBeInTheDocument()
    expect(screen.getAllByText("1")).toHaveLength(2)
  })

  it("changes a row role and updates that row", async () => {
    const user = userEvent.setup()
    render(<UserManagementPanel />)
    await screen.findByText("Rahim Ahmed")

    await user.click(
      screen.getByRole("combobox", {
        name: "Change role for rahim@example.com",
      })
    )
    await user.click(await screen.findByRole("option", { name: "Operator" }))

    expect(mocks.changeUserRole).toHaveBeenCalledWith(rahim.email, "operator")
    expect(await screen.findByRole("status")).toHaveTextContent(
      "rahim@example.com is now operator."
    )
  })

  it("shows the server error when a change is refused", async () => {
    mocks.changeUserRole.mockResolvedValue({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only an admin can change roles.",
    })
    const user = userEvent.setup()
    render(<UserManagementPanel />)
    await screen.findByText("Rahim Ahmed")

    await user.click(
      screen.getByRole("combobox", {
        name: "Change role for rahim@example.com",
      })
    )
    await user.click(await screen.findByRole("option", { name: "Admin" }))

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Only an admin can change roles."
    )
  })
})
