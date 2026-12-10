import type { BookingClass } from "./bookings"

export type PaymentInitPayload = {
  reference: string
  trainNumber: string
  journeyDate: string
  class: BookingClass
  seatNumbers: string[]
}

export type InitPaymentResult =
  { ok: true; url: string } | { ok: false; message: string }

const configuredUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
)
  .replace(/\/+$/, "")
  .replace(/\/v1$/, "")

const apiUrl = `${configuredUrl}/v1`

export async function initPayment(
  payload: PaymentInitPayload
): Promise<InitPaymentResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/payments/init`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  } catch {
    return {
      ok: false,
      message: "Could not reach the payment server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    return { ok: false, message: "Could not start payment. Try again." }
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("url" in body) ||
    typeof body.url !== "string" ||
    body.url.length === 0
  ) {
    return {
      ok: false,
      message: "The payment server sent an unexpected response.",
    }
  }

  return { ok: true, url: body.url }
}
