import { requireRole } from "@/lib/server-auth"

export default async function Page() {
  await requireRole(["operator"])

  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-semibold tracking-wide text-rail-green uppercase">
          Operations
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-rail-ink sm:text-3xl">
          Operator console
        </h1>
      </header>

      <div className="rounded-lg border border-rail-border bg-rail-surface p-6">
        <p className="text-sm text-rail-muted">
          Operator tools are coming soon. Today&apos;s departures and booking
          lookup are planned for a future phase.
        </p>
      </div>
    </div>
  )
}
