export type BookingClass = "AC" | "NON_AC"

export type BookingStatus = "unpaid" | "paid" | "cancelled"

export type CreateBookingPayload = {
  trainNumber: string
  journeyDate: string
  class: BookingClass
  seatNumbers: string[]
}

export type CreatedBooking = {
  reference: string
  status: BookingStatus
  trainNumber: string
  journeyDate: string
  class: BookingClass
  seatNumbers: string[]
  createdAt: string
  updatedAt: string
}

export type BookingResult =
  | { ok: true; data: CreatedBooking }
  | { ok: false; code: string; message: string }

export type CreateBookingResult = BookingResult

export type BookingsListResult =
  | { ok: true; data: CreatedBooking[]; count: number }
  | { ok: false; code: string; message: string }

export type PaginationInfo = {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export type AllBookingsListResult =
  | {
      ok: true
      data: CreatedBooking[]
      count: number
      pagination: PaginationInfo
    }
  | { ok: false; code: string; message: string }

const configuredUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
)
  .replace(/\/+$/, "")
  .replace(/\/v1$/, "")

const apiUrl = `${configuredUrl}/v1`

function parseError(payload: unknown, fallback: string) {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("error" in payload)
  ) {
    return { code: "UNKNOWN", message: fallback }
  }

  const error = payload.error
  if (typeof error !== "object" || error === null) {
    return { code: "UNKNOWN", message: fallback }
  }

  const code =
    "code" in error && typeof error.code === "string" ? error.code : "UNKNOWN"
  const message =
    "message" in error && typeof error.message === "string"
      ? error.message
      : fallback

  const fields =
    "details" in error && Array.isArray(error.details)
      ? error.details
          .filter(
            (item): item is Record<string, unknown> =>
              typeof item === "object" && item !== null
          )
          .map((item) => item.field)
          .filter((field): field is string => typeof field === "string")
      : []

  return {
    code,
    message: fields.length > 0 ? `${message} (${fields.join(", ")})` : message,
  }
}

function isBookingClass(value: unknown): value is BookingClass {
  return value === "AC" || value === "NON_AC"
}

function isBookingStatus(value: unknown): value is BookingStatus {
  return value === "unpaid" || value === "paid" || value === "cancelled"
}

function parseCreatedBooking(value: unknown): CreatedBooking | null {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const record = value as Record<string, unknown>
  if (
    typeof record.reference !== "string" ||
    !isBookingStatus(record.status) ||
    typeof record.trainNumber !== "string" ||
    typeof record.journeyDate !== "string" ||
    !isBookingClass(record.class) ||
    !Array.isArray(record.seatNumbers) ||
    !record.seatNumbers.every((seat) => typeof seat === "string") ||
    typeof record.createdAt !== "string" ||
    typeof record.updatedAt !== "string"
  ) {
    return null
  }

  return {
    reference: record.reference,
    status: record.status,
    trainNumber: record.trainNumber,
    journeyDate: record.journeyDate,
    class: record.class,
    seatNumbers: record.seatNumbers,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

function parseBookingEnvelope(body: unknown): CreatedBooking | null {
  return parseCreatedBooking(
    typeof body === "object" && body !== null && "data" in body
      ? body.data
      : null
  )
}

function parseBookingsList(body: unknown): CreatedBooking[] | null {
  if (
    typeof body !== "object" ||
    body === null ||
    !("data" in body) ||
    !Array.isArray(body.data)
  ) {
    return null
  }

  const bookings: CreatedBooking[] = []
  for (const item of body.data) {
    const booking = parseCreatedBooking(item)
    if (!booking) {
      return null
    }
    bookings.push(booking)
  }

  return bookings
}

export async function createBooking(
  payload: CreateBookingPayload
): Promise<CreateBookingResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/bookings`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      body,
      "Could not save the booking. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseBookingEnvelope(body)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data }
}

export async function loadBooking(
  reference: string,
  cookieHeader: string
): Promise<BookingResult> {
  let response: Response

  try {
    response = await fetch(
      `${apiUrl}/bookings/${encodeURIComponent(reference)}`,
      {
        headers: { cookie: cookieHeader },
        cache: "no-store",
      }
    )
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      body,
      "Could not load the booking. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseBookingEnvelope(body)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data }
}

export async function loadBookings(
  cookieHeader: string
): Promise<BookingsListResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/bookings`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      body,
      "Could not load your bookings. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseBookingsList(body)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data, count: data.length }
}

export async function loadAllBookings(
  cookieHeader: string,
  page = 1,
  pageSize = 10
): Promise<AllBookingsListResult> {
  let response: Response

  try {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    })
    response = await fetch(`${apiUrl}/bookings/all?${params.toString()}`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      body,
      "Could not load bookings. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseBookingsList(body)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  // The server does not paginate yet, so every returned row is one page.
  return {
    ok: true,
    data,
    count: data.length,
    pagination: {
      page: 1,
      pageSize: data.length,
      total: data.length,
      totalPages: 1,
    },
  }
}

export async function loadTrainBookings(
  trainNumber: string,
  cookieHeader: string
): Promise<BookingsListResult> {
  let response: Response

  try {
    response = await fetch(
      `${apiUrl}/bookings/train/${encodeURIComponent(trainNumber)}`,
      {
        headers: { cookie: cookieHeader },
        cache: "no-store",
      }
    )
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      body,
      "Could not load tickets for this train. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseBookingsList(body)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data, count: data.length }
}
