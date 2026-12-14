import { cookies } from "next/headers"

import { loadAllBookings, type BookingStatus } from "@/api/bookings"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireRole } from "@/lib/server-auth"

function statusVariant(status: BookingStatus) {
  if (status === "paid") {
    return "default"
  }
  if (status === "cancelled") {
    return "destructive"
  }
  return "outline"
}

export default async function Page() {
  await requireRole(["operator", "admin"])

  const cookieStore = await cookies()
  const result = await loadAllBookings(cookieStore.toString())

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
        <div className="overflow-hidden rounded-lg border border-rail-border bg-rail-surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Train</TableHead>
                <TableHead>Journey date</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Seats</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.data.map((booking) => (
                <TableRow key={booking.reference}>
                  <TableCell className="font-medium tabular-nums">
                    {booking.reference}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {booking.trainNumber}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {booking.journeyDate}
                  </TableCell>
                  <TableCell>{booking.class}</TableCell>
                  <TableCell className="tabular-nums">
                    {booking.seatNumbers.join(", ")}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(booking.status)}>
                      {booking.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
