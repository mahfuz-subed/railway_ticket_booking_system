import { cookies } from "next/headers"
import Link from "next/link"

import { loadBookings, type BookingStatus } from "@/api/bookings"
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
  await requireRole(["passenger"])

  const cookieStore = await cookies()
  const result = await loadBookings(cookieStore.toString())

  if (!result.ok) {
    process.stderr.write(
      `${JSON.stringify({
        level: "error",
        message: "Could not load bookings",
        code: result.code,
      })}\n`
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-semibold text-rail-ink sm:text-3xl">
            My bookings
          </h1>
        </header>

        {!result.ok ? (
          <p role="alert" className="text-sm text-rail-danger">
            Could not load your bookings. Try again.
          </p>
        ) : result.count === 0 ? (
          <p className="text-sm text-rail-muted">
            No bookings yet. Find a train to get started.
          </p>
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

        <Link href="/" className="text-sm text-rail-green underline">
          Search trains
        </Link>
      </div>
    </div>
  )
}
