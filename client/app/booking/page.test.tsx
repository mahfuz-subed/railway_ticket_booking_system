import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  readSession: vi.fn(),
  push: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

vi.mock("@/lib/server-auth", () => ({
  readSession: mocks.readSession,
}))

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
  useRouter: () => ({ push: mocks.push }),
}))

import BookingPage from "./page"

describe("booking page", () => {
  beforeEach(() => {
    mocks.readSession.mockReset()
    mocks.redirect.mockClear()
    mocks.readSession.mockResolvedValue({
      email: "rahim@example.com",
      role: "passenger",
    })
  })

  it("redirects unauthenticated visitors to login with returnTo", async () => {
    mocks.readSession.mockResolvedValue(null)

    await expect(
      BookingPage({
        searchParams: Promise.resolve({
          train: "T101",
          origin: "DAC",
          destination: "CHT",
          date: "2026-12-10",
        }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/login?returnTo=%2Fbooking%3Ftrain%3DT101%26origin%3DDAC%26destination%3DCHT%26date%3D2026-12-10"
    )
  })

  it("shows the selected train and links back to the previous search when logged in", async () => {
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

    expect(screen.getByRole("heading", { name: "Booking" })).toBeInTheDocument()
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
    expect(screen.getByLabelText("Passenger name")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Review booking" })
    ).toBeInTheDocument()
  })
})
