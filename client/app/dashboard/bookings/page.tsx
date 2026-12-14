import { cookies } from "next/headers"

import { loadAllBookings } from "@/api/bookings"
import { BookingList } from "@/components/dashboard/booking-list"
import { requireRole } from "@/lib/server-auth"

export default async function Page() {
  await requireRole(["operator", "admin"])

  const cookieStore = await cookies()
  const result = await loadAllBookings(cookieStore.toString(), 1, 10)

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm text-rail-muted">Operations</p>
        <h1 className="text-3xl font-semibold text-rail-ink">Bookings</h1>
        <p className="text-sm text-rail-muted">All bookings, newest first</p>
      </header>

      {!result.ok ? (
        <p role="alert" className="text-sm text-rail-danger">
          Could not load bookings. Try again.
        </p>
      ) : result.count === 0 ? (
        <p className="text-sm text-rail-muted">No bookings yet.</p>
      ) : (
        <BookingList bookings={result.data} pagination={result.pagination} />
      )}
    </div>
  )
}
