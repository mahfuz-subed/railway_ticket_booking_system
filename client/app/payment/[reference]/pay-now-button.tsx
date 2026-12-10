"use client"

import { useState } from "react"

import { initPayment, type PaymentInitPayload } from "@/api/payments"
import { Button } from "@/components/ui/button"

export function PayNowButton(payload: PaymentInitPayload) {
  const [isStarting, setIsStarting] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const onPay = async () => {
    setIsStarting(true)
    setUrl(null)
    setError(null)

    const result = await initPayment(payload)

    setIsStarting(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setUrl(result.url)
  }

  return (
    <div className="space-y-2 pt-2">
      <Button type="button" onClick={onPay} disabled={isStarting}>
        {isStarting ? "Starting payment…" : "Pay Now"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-rail-danger">
          {error}
        </p>
      ) : null}
      {url ? (
        <a href={url} className="text-sm text-rail-green underline">
          Continue to payment
        </a>
      ) : null}
    </div>
  )
}
