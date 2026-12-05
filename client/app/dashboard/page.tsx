import Link from "next/link"

import { ALL_ROLES, requireRole, type UserRole } from "@/lib/server-auth"

type OverviewLink = {
  href: string
  title: string
  description: string
}

type Overview = {
  eyebrow: string
  title: string
  description: string
  links: OverviewLink[]
}

const overviews: Record<UserRole, Overview> = {
  admin: {
    eyebrow: "Administration",
    title: "Admin dashboard",
    description: "Review accounts and manage roles from one place.",
    links: [
      {
        href: "/dashboard/roles",
        title: "User management",
        description: "See how many users you have and change their roles.",
      },
    ],
  },
  operator: {
    eyebrow: "Operations",
    title: "Operator dashboard",
    description: "Your workspace for day-to-day railway operations.",
    links: [
      {
        href: "/dashboard/operator",
        title: "Operator console",
        description: "Operator tools are coming soon.",
      },
    ],
  },
  passenger: {
    eyebrow: "Passenger",
    title: "Passenger dashboard",
    description: "Find a train and continue with your booking.",
    links: [
      {
        href: "/",
        title: "Search trains",
        description: "Check the schedule, availability and fares.",
      },
    ],
  },
}

export default async function Page() {
  const { role } = await requireRole(ALL_ROLES)
  const overview = overviews[role]

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold tracking-wide text-rail-green uppercase">
          {overview.eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-rail-ink sm:text-3xl">
          {overview.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-rail-muted">
          {overview.description}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {overview.links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-lg border border-rail-border bg-rail-surface p-5 transition-colors hover:border-rail-green focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:outline-none"
          >
            <h2 className="text-lg font-semibold text-rail-ink">
              {link.title}
            </h2>
            <p className="mt-2 text-sm text-rail-muted">{link.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
