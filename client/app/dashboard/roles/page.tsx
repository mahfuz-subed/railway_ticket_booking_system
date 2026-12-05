import { requireRole } from "@/lib/server-auth"

import { UserManagementPanel } from "./user-management-panel"

export default async function Page() {
  await requireRole(["admin"])

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold tracking-wide text-rail-green uppercase">
          Administration
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-rail-ink sm:text-3xl">
          User management
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-rail-muted">
          Review accounts and change roles. You must be signed in as an admin
          for a change to succeed.
        </p>
      </header>

      <UserManagementPanel />
    </div>
  )
}
