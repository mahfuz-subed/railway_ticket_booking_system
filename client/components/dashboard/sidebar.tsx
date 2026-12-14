"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import type { UserRole } from "@/lib/server-auth"

function dashboardLinksFor(role: UserRole) {
  const links = [{ href: "/dashboard", label: "Overview" }]

  if (role === "admin") {
    links.push({ href: "/dashboard/roles", label: "User management" })
  }
  if (role === "operator") {
    links.push({ href: "/dashboard/operator", label: "Operator console" })
    links.push({ href: "/dashboard/trains", label: "Trains" })
  }
  if (role === "passenger") {
    links.push({ href: "/dashboard/chat", label: "Chat" })
  }
  if (role === "operator" || role === "admin") {
    links.push({ href: "/dashboard/bookings", label: "Bookings" })
  }

  return links
}

const plannedSections = ["Trains", "Routes", "Schedules", "Fares", "Seats"]

function plannedSectionsFor(role: UserRole) {
  return role === "operator"
    ? plannedSections.filter((label) => label !== "Trains")
    : plannedSections
}

export function DashboardSidebar({ role }: { role: UserRole }) {
  const pathname = usePathname()
  const links = dashboardLinksFor(role)
  const planned = plannedSectionsFor(role)

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href)

  return (
    <aside className="w-full shrink-0 lg:w-60">
      <nav
        aria-label="Dashboard navigation"
        className="rounded-lg border border-rail-border bg-rail-surface p-4"
      >
        <p className="px-3 pb-2 text-xs font-semibold tracking-wide text-rail-muted uppercase">
          Administration
        </p>

        <ul className="space-y-1">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`block min-h-11 rounded-sm px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:outline-none ${
                  isActive(link.href)
                    ? "bg-rail-navy text-rail-cream"
                    : "text-rail-ink hover:bg-rail-cream"
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <p className="px-3 pt-5 pb-2 text-xs font-semibold tracking-wide text-rail-muted uppercase">
          Planned
        </p>
        <ul className="space-y-1">
          {planned.map((label) => (
            <li
              key={label}
              className="flex min-h-10 items-center justify-between rounded-sm px-3 py-2 text-sm text-rail-muted"
            >
              <span>{label}</span>
              <span className="text-xs">Planned</span>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
