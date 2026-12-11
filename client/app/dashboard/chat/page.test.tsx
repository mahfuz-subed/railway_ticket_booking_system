import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  sendChatMessage: vi.fn(),
}))

vi.mock("@/lib/server-auth", () => ({
  requireRole: mocks.requireRole,
}))

vi.mock("@/api/chat", () => ({
  sendChatMessage: mocks.sendChatMessage,
}))

import ChatPage from "./page"

describe("passenger chat page", () => {
  beforeEach(() => {
    mocks.requireRole.mockReset()
    mocks.sendChatMessage.mockReset()
    mocks.requireRole.mockResolvedValue({
      email: "rahim@example.com",
      role: "passenger",
    })
    mocks.sendChatMessage.mockResolvedValue({
      ok: true,
      message: "AI reply",
    })
  })

  it("requires a passenger, sends the text and shows the formatted reply", async () => {
    const user = userEvent.setup()
    mocks.sendChatMessage.mockResolvedValue({
      ok: true,
      message: "**Bold answer**\n\n* First\n* Second",
    })

    render(await ChatPage())

    expect(mocks.requireRole).toHaveBeenCalledWith(["passenger"])

    const input = screen.getByRole("textbox", { name: "Message" })
    await user.type(input, "How do I book a ticket?")
    await user.click(screen.getByRole("button", { name: "Send" }))

    expect(mocks.sendChatMessage).toHaveBeenCalledWith(
      "How do I book a ticket?"
    )
    expect(screen.getByText("How do I book a ticket?")).toBeInTheDocument()
    expect(await screen.findByText("Bold answer")).toBeInTheDocument()
    expect(screen.getByText("Bold answer").tagName).toBe("STRONG")
    expect(screen.getByText("First").closest("ul")).toBeInTheDocument()
    expect(screen.getByText("Second")).toBeInTheDocument()
    expect(input).toHaveValue("")
  })

  it("shows a loading indicator until the reply arrives", async () => {
    const user = userEvent.setup()
    let resolveReply: (value: { ok: true; message: string }) => void = () => {}
    mocks.sendChatMessage.mockReturnValue(
      new Promise<{ ok: true; message: string }>((resolve) => {
        resolveReply = resolve
      })
    )

    render(await ChatPage())

    await user.type(screen.getByRole("textbox", { name: "Message" }), "Hello")
    await user.click(screen.getByRole("button", { name: "Send" }))

    expect(screen.getByRole("status")).toHaveTextContent("Thinking…")
    expect(screen.queryByText("AI reply")).not.toBeInTheDocument()

    await act(async () => {
      resolveReply({ ok: true, message: "AI reply" })
    })

    expect(await screen.findByText("AI reply")).toBeInTheDocument()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("shows an error when the server refuses the message", async () => {
    const user = userEvent.setup()
    mocks.sendChatMessage.mockResolvedValue({
      ok: false,
      code: "AI_ERROR",
      message: "The chat service could not answer right now.",
    })

    render(await ChatPage())

    await user.type(screen.getByRole("textbox", { name: "Message" }), "Hello")
    await user.click(screen.getByRole("button", { name: "Send" }))

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("The chat service could not answer right now.")
    expect(
      screen.queryByText("The chat service could not answer right now.")
    ).toBeInTheDocument()
  })
})
