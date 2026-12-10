import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  useSession: vi.fn(),
  usePathname: vi.fn(),
  logout: vi.fn(),
}))

vi.mock("@/lib/auth-client", () => ({
  useSession: mocks.useSession,
}))

vi.mock("@/api/auth", () => ({
  logout: mocks.logout,
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: mocks.usePathname,
}))

import { SiteHeader } from "./site-header"

function signedInSession() {
  return { data: { user: { name: "Rahim" } } }
}

describe("site header", () => {
  beforeEach(() => {
    mocks.useSession.mockReset()
    mocks.usePathname.mockReset()
    mocks.logout.mockReset()
    mocks.usePathname.mockReturnValue("/")
    mocks.logout.mockResolvedValue({ ok: true, data: null })
  })

  it("shows a Dashboard link to signed-in users", () => {
    mocks.useSession.mockReturnValue(signedInSession())

    render(<SiteHeader />)

    const nav = screen.getByRole("navigation", { name: "Primary navigation" })
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard"
    )
  })

  it("does not show a Dashboard link to guests", () => {
    mocks.useSession.mockReturnValue({ data: null })

    render(<SiteHeader />)

    const nav = screen.getByRole("navigation", { name: "Primary navigation" })
    expect(
      within(nav).queryByRole("link", { name: "Dashboard" })
    ).not.toBeInTheDocument()
  })

  it("shows the Dashboard link in the mobile menu", async () => {
    const user = userEvent.setup()
    mocks.useSession.mockReturnValue(signedInSession())

    render(<SiteHeader />)
    await user.click(
      screen.getByRole("button", { name: "Open navigation menu" })
    )

    const mobileNav = screen.getByRole("navigation", {
      name: "Mobile navigation",
    })
    expect(
      within(mobileNav).getByRole("link", { name: "Dashboard" })
    ).toHaveAttribute("href", "/dashboard")
  })
})
