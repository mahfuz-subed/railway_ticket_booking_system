import { cookies } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"

import { loadBooking } from "@/api/bookings"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { readSession } from "@/lib/server-auth"

import { PayNowButton } from "./pay-now-button"

type PaymentPageProps = {
  params: Promise<{ reference: string }>
}

export default async function Page({ params }: PaymentPageProps) {
  const { reference } = await params

  const session = await readSession()
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent(`/payment/${reference}`)}`)
  }

  const cookieStore = await cookies()
  const result = await loadBooking(reference, cookieStore.toString())

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-1">
        <p className="text-sm text-rail-muted">Payment</p>
        <h1 className="text-3xl font-semibold text-rail-ink">Review booking</h1>
      </header>

      {!result.ok ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {result.code === "NOT_FOUND"
                ? "Booking not found"
                : "Could not load booking"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-rail-muted">
            <p>
              {result.code === "NOT_FOUND"
                ? "This booking does not exist or does not belong to you."
                : result.message}
            </p>
            <Link href="/booking" className="text-sm text-rail-green underline">
              Back to booking
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Booking {result.data.reference}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-rail-ink">
            <p className="tabular-nums">Train: {result.data.trainNumber}</p>
            <p className="tabular-nums">
              Journey date: {result.data.journeyDate}
            </p>
            <p>Class: {result.data.class}</p>
            <p className="tabular-nums">
              Seats: {result.data.seatNumbers.join(", ")}
            </p>
            <p>Status: {result.data.status}</p>
            <p className="text-rail-muted">
              Passenger details were not saved with this booking. Payment is not
              available yet.
            </p>
            <PayNowButton
              reference={result.data.reference}
              trainNumber={result.data.trainNumber}
              journeyDate={result.data.journeyDate}
              class={result.data.class}
              seatNumbers={result.data.seatNumbers}
            />
          </CardContent>
        </Card>
      )}
    </main>
  )
}
