"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore, type FormEvent } from "react"

import { getSessionRole, login } from "@/api/auth"
import { clearSeatDraft, readDraftReturnTo } from "@/lib/draft"
import { destinationForRole, readSafeReturnTo } from "@/lib/role-destination"

const subscribeNoop = () => () => {}
const getReturnToSnapshot = () => readSafeReturnTo(window.location.search)
const getReturnToServerSnapshot = () => null

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const router = useRouter()
  const queryReturnTo = useSyncExternalStore(
    subscribeNoop,
    getReturnToSnapshot,
    getReturnToServerSnapshot
  )
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!emailPattern.test(email.trim()) || !password) {
      setErrorMessage("Enter your email and password.")
      return
    }

    setErrorMessage(null)
    setIsSubmitting(true)
    try {
      const result = await login(email.trim(), password)
      if (!result.ok) {
        setErrorMessage(result.message)
        return
      }
      const role = await getSessionRole()
      const returnTo =
        readSafeReturnTo(window.location.search) ?? readDraftReturnTo()
      clearSeatDraft()
      router.push(destinationForRole(role, returnTo))
    } catch {
      setErrorMessage("Could not log in. Try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:px-6 lg:py-20">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-rail-navy sm:text-3xl">
          Log in
        </h1>
        <p className="text-sm leading-relaxed text-rail-muted">
          Log in to continue with your booking. Your selected seats will be
          waiting for you.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-8 flex flex-col gap-5 rounded-card border border-rail-border bg-rail-surface p-6"
      >
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-sm border border-rail-danger p-4 text-sm text-rail-danger"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <label
            htmlFor="email"
            className="text-sm font-semibold text-rail-ink"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="passenger@example.com"
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink placeholder:text-rail-muted focus:border-rail-green focus:ring-2 focus:ring-rail-green focus:ring-offset-2 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="password"
            className="text-sm font-semibold text-rail-ink"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink placeholder:text-rail-muted focus:border-rail-green focus:ring-2 focus:ring-rail-green focus:ring-offset-2 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-12 items-center justify-center rounded-sm bg-rail-green px-6 font-semibold text-white transition-colors hover:bg-rail-green/90 focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
        >
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-rail-muted">
        Need an account?{" "}
        <Link
          href={
            queryReturnTo
              ? `/register?returnTo=${encodeURIComponent(queryReturnTo)}`
              : "/register"
          }
          className="font-semibold text-rail-navy underline underline-offset-4"
        >
          Create account
        </Link>
      </p>
    </div>
  )
}
