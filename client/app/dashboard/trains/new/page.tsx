import Link from "next/link"

import { TrainForm } from "@/components/dashboard/train-form"
import { buttonVariants } from "@/components/ui/button"
import { requireRole } from "@/lib/server-auth"

export default async function Page() {
  await requireRole(["operator"])

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <header className="space-y-2">
          <p className="text-sm text-rail-muted">Operations</p>
          <h1 className="text-3xl font-semibold text-rail-ink">
            Create a train
          </h1>
          <p className="max-w-2xl text-sm text-rail-muted">
            Enter the train identity, fares and stops in journey order. Times
            use Asia/Dhaka local time.
          </p>
        </header>

        <Link
          href="/dashboard/trains"
          className={buttonVariants({ variant: "outline" })}
        >
          Back to trains
        </Link>
      </div>

      <TrainForm />
    </div>
  )
}
