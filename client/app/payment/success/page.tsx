import Link from "next/link"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Payment successful</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-rail-muted">
          <p>Your payment was completed.</p>
          <Link
            href="/bookings"
            className="text-sm font-medium text-rail-green underline"
          >
            View my bookings
          </Link>
          <Link href="/search" className="text-sm text-rail-green underline">
            Search another train
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
