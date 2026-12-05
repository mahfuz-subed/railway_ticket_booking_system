"use client"

import { useRef, useState, type FormEvent } from "react"

import { createTrain, type CreatedTrain } from "@/api/trains"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Stop = {
  id: number
  stationCode: string
  arrivalTime: string
  departureTime: string
}

type StopField = "stationCode" | "arrivalTime" | "departureTime"

const trainNumberPattern = /^[A-Z][0-9]{2,5}$/
const stationPattern = /^[A-Z]{3,5}$/
const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/

function blankStop(id: number): Stop {
  return { id, stationCode: "", arrivalTime: "", departureTime: "" }
}

function hasValidFare(value: string) {
  const amount = Number(value)
  return value.trim() !== "" && Number.isFinite(amount) && amount >= 0
}

export function TrainForm() {
  const [number, setNumber] = useState("")
  const [name, setName] = useState("")
  const [acFare, setAcFare] = useState("")
  const [nonAcFare, setNonAcFare] = useState("")
  const [stops, setStops] = useState<Stop[]>([blankStop(1), blankStop(2)])
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [savedTrain, setSavedTrain] = useState<CreatedTrain | null>(null)
  const nextStopId = useRef(3)

  const updateStop = (id: number, field: StopField, value: string) => {
    setStops((current) =>
      current.map((stop) =>
        stop.id === id ? { ...stop, [field]: value } : stop
      )
    )
  }

  const addStop = () => {
    setStops((current) => [...current, blankStop(nextStopId.current++)])
  }

  const removeStop = (id: number) => {
    setStops((current) => current.filter((stop) => stop.id !== id))
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSavedTrain(null)

    if (!trainNumberPattern.test(number.trim())) {
      setError("Use a train number like T101.")
      return
    }

    if (!hasValidFare(acFare) || !hasValidFare(nonAcFare)) {
      setError("Enter both fares as numbers, 0 or more.")
      return
    }

    if (stops.length < 2) {
      setError("A train needs at least two stops.")
      return
    }

    const seenStations = new Set<string>()
    for (const stop of stops) {
      const code = stop.stationCode.trim().toUpperCase()
      if (!stationPattern.test(code)) {
        setError("Use a station code like DAC for every stop.")
        return
      }
      if (seenStations.has(code)) {
        setError("Use unique station codes for each stop.")
        return
      }
      seenStations.add(code)

      if (
        (stop.arrivalTime && !timePattern.test(stop.arrivalTime)) ||
        (stop.departureTime && !timePattern.test(stop.departureTime))
      ) {
        setError("Use times like 08:00 in Asia/Dhaka.")
        return
      }
    }

    setIsSubmitting(true)
    const trimmedName = name.trim()
    const result = await createTrain({
      number: number.trim(),
      ...(trimmedName ? { name: trimmedName } : {}),
      acFareBdt: acFare.trim(),
      nonAcFareBdt: nonAcFare.trim(),
      stops: stops.map((stop) => ({
        stationCode: stop.stationCode.trim().toUpperCase(),
        ...(stop.arrivalTime ? { arrivalTime: stop.arrivalTime } : {}),
        ...(stop.departureTime ? { departureTime: stop.departureTime } : {}),
      })),
    })
    setIsSubmitting(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setSavedTrain(result.data)
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Train identity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="train-number">Train number</Label>
              <Input
                id="train-number"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                placeholder="T101"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="train-name">Train name</Label>
              <Input
                id="train-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Intercity 101"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ac-fare">AC fare (BDT)</Label>
                <Input
                  id="ac-fare"
                  inputMode="decimal"
                  value={acFare}
                  onChange={(event) => setAcFare(event.target.value)}
                  placeholder="325.00"
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="non-ac-fare">NON_AC fare (BDT)</Label>
                <Input
                  id="non-ac-fare"
                  inputMode="decimal"
                  value={nonAcFare}
                  onChange={(event) => setNonAcFare(event.target.value)}
                  placeholder="250.00"
                  className="tabular-nums"
                />
              </div>
            </div>

            <p className="text-xs text-rail-muted">
              Asia/Dhaka (+06:00) — fixed for every train.
            </p>
          </CardContent>
        </Card>

        <section aria-labelledby="route-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="route-heading"
              className="text-lg font-semibold text-rail-ink"
            >
              Route &amp; timetable
            </h2>
            <Button type="button" variant="outline" onClick={addStop}>
              Add stop
            </Button>
          </div>

          <ol className="mt-5">
            {stops.map((stop, index) => (
              <li
                key={stop.id}
                className="relative border-l border-rail-border pb-7 pl-7 last:border-l-transparent"
              >
                <span className="absolute -left-3 flex size-6 items-center justify-center rounded-full bg-rail-navy text-xs font-semibold text-white tabular-nums">
                  {index + 1}
                </span>

                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <div className="space-y-2">
                    <Label htmlFor={`station-${stop.id}`}>Station</Label>
                    <Input
                      id={`station-${stop.id}`}
                      value={stop.stationCode}
                      onChange={(event) =>
                        updateStop(stop.id, "stationCode", event.target.value)
                      }
                      placeholder="DAC"
                      maxLength={5}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`arrival-${stop.id}`}>Arrives</Label>
                    <Input
                      id={`arrival-${stop.id}`}
                      value={stop.arrivalTime}
                      onChange={(event) =>
                        updateStop(stop.id, "arrivalTime", event.target.value)
                      }
                      placeholder="--:--"
                      maxLength={5}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`departure-${stop.id}`}>Departs</Label>
                    <Input
                      id={`departure-${stop.id}`}
                      value={stop.departureTime}
                      onChange={(event) =>
                        updateStop(stop.id, "departureTime", event.target.value)
                      }
                      placeholder="08:00"
                      maxLength={5}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => removeStop(stop.id)}
                      disabled={stops.length <= 2}
                      aria-label={`Remove stop ${index + 1}`}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save train"}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-rail-danger">
          {error}
        </p>
      ) : null}

      {savedTrain ? (
        <Card role="status">
          <CardHeader>
            <CardTitle className="text-lg">Saved: {savedTrain.number}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-rail-ink">
            <p>{savedTrain.name || "Unnamed train"}</p>
            <p className="tabular-nums">
              {savedTrain.classes
                .map(
                  (item) =>
                    `${item.class} ${(item.fareBdtMinor / 100).toFixed(2)} BDT`
                )
                .join(" · ")}
            </p>
            <p className="text-rail-green">Saved to database.</p>
            <ol className="space-y-1">
              {savedTrain.stops.map((stop) => (
                <li key={stop.order} className="tabular-nums">
                  {stop.order}. {stop.stationCode} —{" "}
                  {stop.arrivalTime || "--:--"} /{" "}
                  {stop.departureTime || "--:--"}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ) : null}
    </form>
  )
}
