import Link from "next/link"
import { redirect } from "next/navigation"

import { BookingForm } from "@/components/site/booking-form"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { readSession } from "@/lib/server-auth"

type BookingPageProps = {
  searchParams?: Promise<{
    train?: string
    origin?: string
    destination?: string
    date?: string
  }>
}

function buildBookingUrl(params: {
  train?: string
  origin?: string
  destination?: string
  date?: string
}): string {
  const query = new URLSearchParams()
  if (params.train) {
    query.set("train", params.train)
  }
  if (params.origin) {
    query.set("origin", params.origin)
  }
  if (params.destination) {
    query.set("destination", params.destination)
  }
  if (params.date) {
    query.set("date", params.date)
  }
  const serialized = query.toString()
  return serialized ? `/booking?${serialized}` : "/booking"
}

export default async function Page({ searchParams }: BookingPageProps) {
  const resolved = searchParams ? await searchParams : {}

  const session = await readSession()
  if (!session) {
    const returnTo = buildBookingUrl(resolved)
    redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`)
  }

  const backParams = new URLSearchParams()
  if (resolved.origin) {
    backParams.set("origin", resolved.origin)
  }
  if (resolved.destination) {
    backParams.set("destination", resolved.destination)
  }
  if (resolved.date) {
    backParams.set("date", resolved.date)
  }
  const backQuery = backParams.toString()
  const backToSearchHref = backQuery ? `/search?${backQuery}` : "/search"

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <header className="space-y-1">
          <p className="text-sm text-rail-muted">Ticket booking</p>
          <h1 className="text-3xl font-semibold text-rail-ink">Booking</h1>
        </header>

        <Link
          href={backToSearchHref}
          className={buttonVariants({ variant: "outline" })}
        >
          Back to search
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {resolved.train
              ? `Selected train: ${resolved.train}`
              : "No train selected"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-rail-muted">
          {resolved.origin || resolved.destination || resolved.date ? (
            <p className="text-rail-ink tabular-nums">
              {resolved.origin || "Any origin"} →{" "}
              {resolved.destination || "Any destination"}
              {resolved.date ? ` · Journey date: ${resolved.date}` : ""}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <BookingForm
        trainNumber={resolved.train}
        origin={resolved.origin}
        destination={resolved.destination}
        date={resolved.date}
      />
    </main>
  )
}
