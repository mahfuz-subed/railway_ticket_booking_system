"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

import { createBooking } from "@/api/bookings"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type SeatClass = "AC" | "NON_AC"

type BookingFormProps = {
  trainNumber?: string
  origin?: string
  destination?: string
  date?: string
}

type BookingPreview = {
  trainNumber: string
  passengerName: string
  email: string
  phone: string
  seatClass: SeatClass
  seatCount: number
  journeyDate: string
  origin?: string
  destination?: string
}

const TRAIN_NUMBER_PATTERN = /^(?:[A-Z][0-9]{2,5}|[0-9]{2,5})$/i
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function BookingForm({
  trainNumber = "",
  origin,
  destination,
  date = "",
}: BookingFormProps) {
  const router = useRouter()
  const [passengerName, setPassengerName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [seatClass, setSeatClass] = useState<SeatClass>("AC")
  const [seatCount, setSeatCount] = useState("1")
  const [journeyDate, setJourneyDate] = useState(date)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<BookingPreview | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [needsLogin, setNeedsLogin] = useState(false)

  const onReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setPreview(null)
    setNeedsLogin(false)

    if (!trainNumber) {
      setError("Select a train from search before booking.")
      return
    }
    if (!passengerName.trim()) {
      setError("Enter the passenger name.")
      return
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.")
      return
    }
    if (!phone.trim()) {
      setError("Enter a contact phone number.")
      return
    }
    const parsedSeats = Number(seatCount)
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 6) {
      setError("Choose between 1 and 6 seats.")
      return
    }
    if (!journeyDate.trim()) {
      setError("Choose a journey date.")
      return
    }
    if (!TRAIN_NUMBER_PATTERN.test(trainNumber.trim())) {
      setError("Select a valid train from search before booking.")
      return
    }
    if (!DATE_PATTERN.test(journeyDate.trim())) {
      setError("Choose a valid journey date (YYYY-MM-DD).")
      return
    }

    setPreview({
      trainNumber,
      passengerName: passengerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      seatClass,
      seatCount: parsedSeats,
      journeyDate: journeyDate.trim(),
      origin,
      destination,
    })
  }

  const onSave = async () => {
    if (!preview) {
      return
    }

    // Temporary: no seat picker exists yet, so number the seats from the count.
    const seatNumbers = Array.from({ length: preview.seatCount }, (_, index) =>
      String(index + 1)
    )

    setIsSaving(true)
    setError(null)
    setNeedsLogin(false)

    const result = await createBooking({
      trainNumber: preview.trainNumber.trim().toUpperCase(),
      journeyDate: preview.journeyDate.trim(),
      class: preview.seatClass,
      seatNumbers,
    })

    setIsSaving(false)

    if (!result.ok) {
      setNeedsLogin(result.code === "AUTH_REQUIRED")
      setError(
        result.code === "AUTH_REQUIRED"
          ? "Your session has expired. Please log in and try again."
          : result.message
      )
      return
    }

    setPreview(null)
    router.push(`/payment/${result.data.reference}`)
  }

  return (
    <form onSubmit={onReview} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Passenger &amp; ticket details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="passenger-name">Passenger name</Label>
              <Input
                id="passenger-name"
                value={passengerName}
                onChange={(event) => setPassengerName(event.target.value)}
                placeholder="Rahim Ahmed"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="passenger-email">Email</Label>
              <Input
                id="passenger-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="rahim@example.com"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="passenger-phone">Phone number</Label>
              <Input
                id="passenger-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="01711000000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="journey-date">Journey date</Label>
              <Input
                id="journey-date"
                type="date"
                value={journeyDate}
                onChange={(event) => setJourneyDate(event.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="seat-class">Class</Label>
              <select
                id="seat-class"
                value={seatClass}
                onChange={(event) =>
                  setSeatClass(event.target.value as SeatClass)
                }
                className="h-9 w-full rounded-md border border-rail-border bg-rail-surface px-3 text-sm text-rail-ink focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:outline-none"
              >
                <option value="AC">AC</option>
                <option value="NON_AC">NON_AC</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="seat-count">Number of seats</Label>
              <Input
                id="seat-count"
                type="number"
                min={1}
                max={6}
                value={seatCount}
                onChange={(event) => setSeatCount(event.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button type="submit">Review booking</Button>
            <p className="text-xs text-rail-muted">
              Review first, then save. Only journey details and seat numbers are
              sent to the server.
            </p>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="space-y-1">
          <p role="alert" className="text-sm text-rail-danger">
            {error}
          </p>
          {needsLogin ? (
            <a
              href="/login?returnTo=%2Fbooking"
              className="text-sm text-rail-green underline"
            >
              Log in
            </a>
          ) : null}
        </div>
      ) : null}

      {preview ? (
        <Card role="status">
          <CardHeader>
            <CardTitle className="text-lg">
              Booking summary: {preview.trainNumber}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-rail-ink">
            <p>
              Passenger: {preview.passengerName} ({preview.email},{" "}
              {preview.phone})
            </p>
            <p className="tabular-nums">
              Class: {preview.seatClass} · Seats: {preview.seatCount} · Date:{" "}
              {preview.journeyDate}
            </p>
            <p className="text-rail-muted">
              Passenger details are shown for reference only and are not saved.
              Seats are numbered 1–{preview.seatCount} automatically;
              availability is not checked yet.
            </p>
            <Button type="button" onClick={onSave} disabled={isSaving}>
              {isSaving ? "Saving…" : "Save booking"}
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </form>
  )
}
