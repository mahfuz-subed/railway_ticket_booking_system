import Link from "next/link"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Payment cancelled</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-rail-muted">
          <p>You cancelled the payment. Your booking is still unpaid.</p>
          <Link href="/booking" className="text-sm text-rail-green underline">
            Back to booking
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
