import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  register: vi.fn(),
  getSessionRole: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}))

vi.mock("@/api/auth", () => ({
  register: mocks.register,
  getSessionRole: mocks.getSessionRole,
}))

import RegisterPage from "./page"

async function submitRegistration() {
  const user = userEvent.setup()
  render(<RegisterPage />)
  await user.type(screen.getByLabelText("Name"), "Rahim")
  await user.type(screen.getByLabelText("Email"), "rahim@example.com")
  await user.type(screen.getByLabelText("Password"), "password123")
  await user.click(screen.getByRole("button", { name: "Create account" }))
}

describe("register page", () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.register.mockReset()
    mocks.getSessionRole.mockReset()
    mocks.register.mockResolvedValue({ ok: true, data: null })
    mocks.getSessionRole.mockResolvedValue("passenger")
  })

  it("shows validation messages and does not register when fields are empty", async () => {
    const user = userEvent.setup()
    render(<RegisterPage />)

    await user.click(screen.getByRole("button", { name: "Create account" }))

    expect(screen.getAllByText("Enter your name.")).toHaveLength(2)
    expect(screen.getAllByText("Enter a valid email address.")).toHaveLength(2)
    expect(screen.getAllByText("Use at least 8 characters.")).toHaveLength(2)
    expect(mocks.register).not.toHaveBeenCalled()
  })

  it("sends a new passenger to the dashboard", async () => {
    await submitRegistration()

    expect(mocks.register).toHaveBeenCalledWith(
      "Rahim",
      "rahim@example.com",
      "password123"
    )
    expect(mocks.getSessionRole).toHaveBeenCalled()
    expect(mocks.push).toHaveBeenCalledWith("/dashboard")
  })

  it("sends a user with no session role back to sign in", async () => {
    mocks.getSessionRole.mockResolvedValue(null)

    await submitRegistration()

    expect(mocks.push).toHaveBeenCalledWith("/login")
  })

  it("preserves returnTo on the login link and redirects back to booking", async () => {
    const returnTo = "/booking?train=T101&origin=DAC&destination=CHT&date=2026-12-10"
    window.history.replaceState({}, "", `/register?returnTo=${encodeURIComponent(returnTo)}`)

    await submitRegistration()

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      `/login?returnTo=${encodeURIComponent(returnTo)}`
    )
    expect(mocks.push).toHaveBeenCalledWith(returnTo)

    window.history.replaceState({}, "", "/")
  })
})
