import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

import ChatPage from "./page"

describe("passenger chat page", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
    mocks.requireRole.mockResolvedValue({
      email: "rahim@example.com",
      role: "passenger",
    })
  })

  it("requires a passenger and appends typed messages locally", async () => {
    const user = userEvent.setup()

    render(await ChatPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["passenger"])
    expect(screen.getByRole("heading", { name: "Chat" })).toBeInTheDocument()

    const input = screen.getByRole("textbox", { name: "Message" })
    await user.type(input, "How do I book a ticket?")
    await user.click(screen.getByRole("button", { name: "Send" }))

    expect(screen.getByText("How do I book a ticket?")).toBeInTheDocument()
    expect(input).toHaveValue("")
    expect(
      screen.queryByText("Ask a question to start the conversation.")
    ).not.toBeInTheDocument()
  })
})
