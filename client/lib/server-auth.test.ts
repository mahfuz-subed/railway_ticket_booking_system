import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  redirect: vi.fn(),
  fetch: vi.fn(),
}))

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}))

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}))

import { requireRole } from "./server-auth"

function stubSession(payload: unknown, ok = true) {
  mocks.fetch.mockResolvedValue({ ok, json: async () => payload })
}

describe("server role guard", () => {
  beforeEach(() => {
    mocks.cookies.mockReset()
    mocks.fetch.mockReset()
    mocks.redirect.mockReset()
    mocks.cookies.mockResolvedValue({
      toString: () => "better-auth.session_token=abc",
    })
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`)
    })
    vi.stubGlobal("fetch", mocks.fetch)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("uses the request cookie to read the session from the API", async () => {
    stubSession({
      session: {},
      user: { email: "admin@example.com", role: "admin" },
    })

    await expect(requireRole(["admin"])).resolves.toEqual({
      email: "admin@example.com",
      role: "admin",
    })
    expect(mocks.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/get-session"),
      expect.objectContaining({
        headers: { cookie: "better-auth.session_token=abc" },
        cache: "no-store",
      })
    )
  })

  it("redirects to login when there is no session", async () => {
    stubSession(null)

    await expect(requireRole(["admin"])).rejects.toThrow("REDIRECT:/login")
  })

  it("redirects to unauthorized when the role is not allowed", async () => {
    stubSession({
      session: {},
      user: { email: "rahim@example.com", role: "passenger" },
    })

    await expect(requireRole(["admin"])).rejects.toThrow(
      "REDIRECT:/unauthorized"
    )
  })

  it("treats an unknown role as unauthenticated", async () => {
    stubSession({
      session: {},
      user: { email: "someone@example.com", role: "owner" },
    })

    await expect(requireRole(["admin"])).rejects.toThrow("REDIRECT:/login")
  })

  it("redirects to login when the API cannot be reached", async () => {
    mocks.fetch.mockRejectedValue(new Error("offline"))

    await expect(requireRole(["operator"])).rejects.toThrow("REDIRECT:/login")
  })
})
