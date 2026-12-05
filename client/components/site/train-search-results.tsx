"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { listTrains, type TrainListItem } from "@/api/trains"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type TrainSearchResultsProps = {
  origin?: string
  destination?: string
  date?: string
}

function buildBookingHref(
  trainNumber: string,
  filters: TrainSearchResultsProps
): string {
  const params = new URLSearchParams({ train: trainNumber })
  if (filters.origin) {
    params.set("origin", filters.origin)
  }
  if (filters.destination) {
    params.set("destination", filters.destination)
  }
  if (filters.date) {
    params.set("date", filters.date)
  }
  return `/booking?${params.toString()}`
}

export function TrainSearchResults({
  origin,
  destination,
  date,
}: TrainSearchResultsProps) {
  const [trains, setTrains] = useState<TrainListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    listTrains({ origin, destination, date }).then((result) => {
      if (!active) {
        return
      }
      if (!result.ok) {
        setError(result.message)
        setIsLoading(false)
        return
      }
      setTrains(result.data)
      setError(null)
      setIsLoading(false)
    })

    return () => {
      active = false
    }
  }, [origin, destination, date])

  if (isLoading) {
    return (
      <p role="status" className="text-sm text-rail-muted">
        Loading trains...
      </p>
    )
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-rail-danger">
        {error}
      </p>
    )
  }

  return (
    <section aria-labelledby="results-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="results-heading" className="text-xl font-semibold text-rail-ink">
          Available trains
        </h2>
        <p className="text-sm font-medium text-rail-ink tabular-nums">
          Total trains: <span className="font-semibold">{trains.length}</span>
        </p>
      </div>

      {trains.length === 0 ? (
        <p className="text-sm text-rail-muted">No trains found.</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {trains.map((train) => {
            const orderedStops = [...train.stops].sort(
              (a, b) => a.order - b.order
            )
            const firstStop = orderedStops[0]
            const lastStop = orderedStops[orderedStops.length - 1]

            return (
              <Card key={train.number}>
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg text-rail-ink">
                        {train.name || train.number}
                      </CardTitle>
                      <p className="text-xs text-rail-muted tabular-nums">
                        Train {train.number} · {train.timezone} (
                        {train.utcOffset})
                      </p>
                    </div>
                    <Link
                      href={buildBookingHref(train.number, {
                        origin,
                        destination,
                        date,
                      })}
                      className={buttonVariants({ size: "sm" })}
                    >
                      Select train
                    </Link>
                  </div>

                  <p className="text-sm font-medium text-rail-navy tabular-nums">
                    {firstStop?.stationCode ?? "—"} (
                    {firstStop?.departureTime ?? "--:--"}) →{" "}
                    {lastStop?.stationCode ?? "—"} (
                    {lastStop?.arrivalTime ?? "--:--"})
                  </p>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {train.classes.map((item) => (
                      <Badge
                        key={item.class}
                        variant="secondary"
                        className="tabular-nums"
                      >
                        {item.class}: {(item.fareBdtMinor / 100).toFixed(2)} BDT
                      </Badge>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold tracking-wide text-rail-muted uppercase">
                      Route stops ({orderedStops.length})
                    </p>
                    <ol className="space-y-1 text-xs text-rail-ink">
                      {orderedStops.map((stop) => (
                        <li
                          key={`${train.number}-${stop.order}`}
                          className="flex items-center justify-between border-b border-rail-border/60 py-1 last:border-b-0 tabular-nums"
                        >
                          <span className="font-medium">
                            {stop.order}. {stop.stationCode}
                          </span>
                          <span className="text-rail-muted">
                            Arr {stop.arrivalTime ?? "--:--"} · Dep{" "}
                            {stop.departureTime ?? "--:--"}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}
