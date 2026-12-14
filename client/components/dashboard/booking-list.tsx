import type {
  BookingStatus,
  CreatedBooking,
  PaginationInfo,
} from "@/api/bookings"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

type BookingListProps = {
  bookings: CreatedBooking[]
  pagination: PaginationInfo
}

function statusVariant(status: BookingStatus) {
  if (status === "paid") {
    return "default"
  }
  if (status === "cancelled") {
    return "destructive"
  }
  return "outline"
}

export function BookingList({ bookings, pagination }: BookingListProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-rail-muted">
        Page {pagination.page} of {pagination.totalPages} · {pagination.total}{" "}
        bookings
      </p>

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
            {bookings.map((booking) => (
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
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#">1</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#" isActive>
                2
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#">3</PaginationLink>
            </PaginationItem>
            <PaginationItem></PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  )
}
