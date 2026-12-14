import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  pathname: "/dashboard",
}))

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
}))

import { DashboardSidebar } from "@/components/dashboard/sidebar"

describe("dashboard sidebar", () => {
  beforeEach(() => {
    mocks.pathname = "/dashboard"
  })

  it("links an admin to the user management page", () => {
    render(<DashboardSidebar role="admin" />)

    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "href",
      "/dashboard"
    )
    expect(
      screen.getByRole("link", { name: "User management" })
    ).toHaveAttribute("href", "/dashboard/roles")
    expect(
      screen.queryByRole("link", { name: "Operator console" })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Chat" })).not.toBeInTheDocument()
  })

  it("links an operator to the operator console and train form", () => {
    render(<DashboardSidebar role="operator" />)

    expect(
      screen.getByRole("link", { name: "Operator console" })
    ).toHaveAttribute("href", "/dashboard/operator")
    expect(screen.getByRole("link", { name: "Trains" })).toHaveAttribute(
      "href",
      "/dashboard/trains"
    )
    expect(screen.queryByText("Trains")).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "User management" })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Chat" })).not.toBeInTheDocument()
  })

  it("does not list Trains as planned for an operator", () => {
    render(<DashboardSidebar role="operator" />)

    expect(screen.getByText("Routes").closest("ul")?.textContent).not.toContain(
      "Trains"
    )
  })

  it("gives a passenger the overview and chat links", () => {
    render(<DashboardSidebar role="passenger" />)

    expect(screen.getByRole("link", { name: "Overview" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Chat" })).toHaveAttribute(
      "href",
      "/dashboard/chat"
    )
    expect(
      screen.queryByRole("link", { name: "User management" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Operator console" })
    ).not.toBeInTheDocument()
  })

  it("shows planned sections without linking to pages that do not exist", () => {
    render(<DashboardSidebar role="admin" />)

    for (const label of ["Trains", "Routes", "Schedules", "Fares", "Seats"]) {
      expect(screen.getByText(label)).toBeInTheDocument()
      expect(
        screen.queryByRole("link", { name: label })
      ).not.toBeInTheDocument()
    }
  })

  it("links operators and admins to the bookings page", () => {
    const { unmount } = render(<DashboardSidebar role="operator" />)

    expect(screen.getByRole("link", { name: "Bookings" })).toHaveAttribute(
      "href",
      "/dashboard/bookings"
    )

    unmount()
    render(<DashboardSidebar role="admin" />)

    expect(screen.getByRole("link", { name: "Bookings" })).toHaveAttribute(
      "href",
      "/dashboard/bookings"
    )
  })

  it("does not show bookings to a passenger", () => {
    render(<DashboardSidebar role="passenger" />)

    expect(
      screen.queryByRole("link", { name: "Bookings" })
    ).not.toBeInTheDocument()
    expect(screen.queryByText("Bookings")).not.toBeInTheDocument()
  })

  it("marks only the current page as active", () => {
    const { rerender } = render(<DashboardSidebar role="admin" />)

    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page"
    )
    expect(
      screen.getByRole("link", { name: "User management" })
    ).not.toHaveAttribute("aria-current")

    mocks.pathname = "/dashboard/roles"
    rerender(<DashboardSidebar role="admin" />)

    expect(
      screen.getByRole("link", { name: "User management" })
    ).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute(
      "aria-current"
    )
  })
})
