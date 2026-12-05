import Link from "next/link"

export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold text-rail-ink">Access denied</h1>
      <p className="mt-2 text-sm text-rail-muted">
        Your account does not have permission to view that page.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-sm bg-rail-green px-5 text-sm font-semibold text-white focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        Back to search
      </Link>
    </div>
  )
}
