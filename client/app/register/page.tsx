"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore, type FormEvent } from "react"

import { getSessionRole, register } from "@/api/auth"
import { clearSeatDraft, readDraftReturnTo } from "@/lib/draft"
import { destinationForRole, readSafeReturnTo } from "@/lib/role-destination"

const subscribeNoop = () => () => {}
const getReturnToSnapshot = () => readSafeReturnTo(window.location.search)
const getReturnToServerSnapshot = () => null

type FieldErrors = {
  name?: string
  email?: string
  password?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage() {
  const router = useRouter()
  const queryReturnTo = useSyncExternalStore(
    subscribeNoop,
    getReturnToSnapshot,
    getReturnToServerSnapshot
  )
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FieldErrors = {}
    if (!name.trim()) nextErrors.name = "Enter your name."
    if (!emailPattern.test(email.trim()))
      nextErrors.email = "Enter a valid email address."
    if (password.length < 8) nextErrors.password = "Use at least 8 characters."

    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setIsSubmitting(true)
    try {
      const result = await register(name.trim(), email.trim(), password)
      if (!result.ok) {
        setFormError(result.message)
        return
      }
      const role = await getSessionRole()
      const returnTo =
        readSafeReturnTo(window.location.search) ?? readDraftReturnTo()
      clearSeatDraft()
      router.push(destinationForRole(role, returnTo))
    } catch {
      setFormError("Could not create your account. Try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const errorMessages = Object.values(errors).filter(Boolean)

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:px-6 lg:py-20">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-rail-navy sm:text-3xl">
          Create your account
        </h1>
        <p className="text-sm leading-relaxed text-rail-muted">
          You will start as a passenger. You can search trains and book tickets
          right away.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-8 flex flex-col gap-5 rounded-card border border-rail-border bg-rail-surface p-6"
      >
        {formError ? (
          <div
            role="alert"
            className="rounded-sm border border-rail-danger p-4 text-sm text-rail-danger"
          >
            {formError}
          </div>
        ) : null}

        {errorMessages.length > 0 ? (
          <div
            role="alert"
            className="rounded-sm border border-rail-danger p-4 text-sm text-rail-danger"
          >
            <p className="font-semibold">Check the details below.</p>
            <ul className="mt-2 list-disc pl-5">
              {errorMessages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-semibold text-rail-ink">
            Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            placeholder="Your name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink placeholder:text-rail-muted focus:border-rail-green focus:ring-2 focus:ring-rail-green focus:ring-offset-2 focus:outline-none"
          />
          {errors.name ? (
            <p
              id="name-error"
              role="alert"
              className="text-xs text-rail-danger"
            >
              {errors.name}
            </p>
          ) : null}
        </div>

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
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink placeholder:text-rail-muted focus:border-rail-green focus:ring-2 focus:ring-rail-green focus:ring-offset-2 focus:outline-none"
          />
          {errors.email ? (
            <p
              id="email-error"
              role="alert"
              className="text-xs text-rail-danger"
            >
              {errors.email}
            </p>
          ) : null}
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
            autoComplete="new-password"
            minLength={8}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "password-error" : "password-help"
            }
            placeholder="At least 8 characters"
            className="min-h-12 rounded-sm border border-rail-border bg-rail-surface px-4 text-rail-ink placeholder:text-rail-muted focus:border-rail-green focus:ring-2 focus:ring-rail-green focus:ring-offset-2 focus:outline-none"
          />
          {errors.password ? (
            <p
              id="password-error"
              role="alert"
              className="text-xs text-rail-danger"
            >
              {errors.password}
            </p>
          ) : (
            <p id="password-help" className="text-xs text-rail-muted">
              Use at least 8 characters.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-12 items-center justify-center rounded-sm bg-rail-green px-6 font-semibold text-white transition-colors hover:bg-rail-green/90 focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-sm text-rail-muted">
        Already have an account?{" "}
        <Link
          href={
            queryReturnTo
              ? `/login?returnTo=${encodeURIComponent(queryReturnTo)}`
              : "/login"
          }
          className="font-semibold text-rail-navy underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </div>
  )
}
