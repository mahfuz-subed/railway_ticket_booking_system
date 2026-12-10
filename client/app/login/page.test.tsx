import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  login: vi.fn(),
  getSessionRole: vi.fn(),
  readDraftReturnTo: vi.fn(),
  clearSeatDraft: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}))

vi.mock("@/api/auth", () => ({
  login: mocks.login,
  getSessionRole: mocks.getSessionRole,
}))

vi.mock("@/lib/draft", () => ({
  readDraftReturnTo: mocks.readDraftReturnTo,
  clearSeatDraft: mocks.clearSeatDraft,
}))

import LoginPage from "./page"

async function submitLogin() {
  const user = userEvent.setup()
  render(<LoginPage />)
  await user.type(screen.getByLabelText("Email"), "rahim@example.com")
  await user.type(screen.getByLabelText("Password"), "password123")
  await user.click(screen.getByRole("button", { name: "Log in" }))
}

describe("login page", () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.login.mockReset()
    mocks.getSessionRole.mockReset()
    mocks.readDraftReturnTo.mockReset()
    mocks.clearSeatDraft.mockReset()
    mocks.login.mockResolvedValue({ ok: true, data: null })
    mocks.getSessionRole.mockResolvedValue("passenger")
    mocks.readDraftReturnTo.mockReturnValue(null)
  })

  it("shows a message and does not call login when fields are empty", async () => {
    const user = userEvent.setup()
    render(<LoginPage />)

    await user.click(screen.getByRole("button", { name: "Log in" }))

    expect(
      screen.getByText("Enter your email and password.")
    ).toBeInTheDocument()
    expect(mocks.login).not.toHaveBeenCalled()
  })

  it("shows the generic credential error on failure", async () => {
    mocks.login.mockResolvedValue({
      ok: false,
      message: "Email or password is incorrect.",
    })
    const user = userEvent.setup()
    render(<LoginPage />)

    await user.type(screen.getByLabelText("Email"), "rahim@example.com")
    await user.type(screen.getByLabelText("Password"), "password123")
    await user.click(screen.getByRole("button", { name: "Log in" }))

    expect(
      screen.getByText("Email or password is incorrect.")
    ).toBeInTheDocument()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it("sends a passenger to the saved seat page after success", async () => {
    mocks.readDraftReturnTo.mockReturnValue(
      "/trains/T101/seats?date=2026-12-10"
    )

    await submitLogin()

    expect(mocks.clearSeatDraft).toHaveBeenCalled()
    expect(mocks.push).toHaveBeenCalledWith(
      "/trains/T101/seats?date=2026-12-10"
    )
  })

  it("sends a passenger without a draft to the dashboard", async () => {
    await submitLogin()

    expect(mocks.push).toHaveBeenCalledWith("/dashboard")
  })

  it("sends an admin to the user management table", async () => {
    mocks.getSessionRole.mockResolvedValue("admin")
    mocks.readDraftReturnTo.mockReturnValue("/trains/T101/seats")

    await submitLogin()

    expect(mocks.push).toHaveBeenCalledWith("/dashboard/roles")
  })

  it("sends an operator to the operator console", async () => {
    mocks.getSessionRole.mockResolvedValue("operator")

    await submitLogin()

    expect(mocks.push).toHaveBeenCalledWith("/dashboard/operator")
  })

  it("sends a user with no session role back to sign in", async () => {
    mocks.getSessionRole.mockResolvedValue(null)

    await submitLogin()

    expect(mocks.push).toHaveBeenCalledWith("/login")
  })

  it("preserves returnTo on the register link and redirects back to booking", async () => {
    const returnTo = "/booking?train=T101&origin=DAC&destination=CHT&date=2026-12-10"
    window.history.replaceState({}, "", `/login?returnTo=${encodeURIComponent(returnTo)}`)

    await submitLogin()

    expect(
      screen.getByRole("link", { name: "Create account" })
    ).toHaveAttribute("href", `/register?returnTo=${encodeURIComponent(returnTo)}`)
    expect(mocks.push).toHaveBeenCalledWith(returnTo)

    window.history.replaceState({}, "", "/")
  })
})
