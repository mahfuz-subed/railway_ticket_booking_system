import { afterEach, describe, expect, it, vi } from "vitest"

import { changeUserRole, listUsers, loadAdminSummary } from "./admin"

function stubFetch(response: { ok: boolean; payload: unknown }) {
  const mock = vi.fn().mockResolvedValue({
    ok: response.ok,
    json: async () => response.payload,
  })
  vi.stubGlobal("fetch", mock)
  return mock
}

describe("admin API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("sends the role change with the session cookie", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: {
        data: { email: "rahim@example.com", role: "operator" },
        meta: {},
      },
    })

    const result = await changeUserRole("rahim@example.com", "operator")

    expect(result).toEqual({
      ok: true,
      data: { email: "rahim@example.com", role: "operator" },
    })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/admin/users/role"),
      expect.objectContaining({ method: "PATCH", credentials: "include" })
    )
  })

  it("returns the server error code and message", async () => {
    stubFetch({
      ok: false,
      payload: {
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only an admin can change roles.",
        },
      },
    })

    const result = await changeUserRole("rahim@example.com", "admin")

    expect(result).toEqual({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only an admin can change roles.",
    })
  })

  it("refuses a response with a role outside the three allowed values", async () => {
    stubFetch({
      ok: true,
      payload: { data: { email: "rahim@example.com", role: "owner" } },
    })

    const result = await changeUserRole("rahim@example.com", "admin")

    expect(result).toMatchObject({ ok: false, code: "BAD_RESPONSE" })
  })

  it("reports a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))

    const result = await changeUserRole("rahim@example.com", "admin")

    expect(result).toMatchObject({ ok: false, code: "NETWORK_ERROR" })
  })
})

describe("admin user list client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("fetches users with the session cookie and validates the list", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: {
        data: [
          {
            email: "rahim@example.com",
            name: "Rahim Ahmed",
            role: "operator",
            createdAt: "2026-12-02T00:00:00.000Z",
          },
        ],
        meta: { count: 1 },
      },
    })

    const result = await listUsers()

    expect(result).toEqual({
      ok: true,
      data: [
        {
          email: "rahim@example.com",
          name: "Rahim Ahmed",
          role: "operator",
          createdAt: "2026-12-02T00:00:00.000Z",
        },
      ],
      count: 1,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/admin/users"),
      expect.objectContaining({ method: "GET", credentials: "include" })
    )
  })

  it("returns the server error for a non-admin", async () => {
    stubFetch({
      ok: false,
      payload: {
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only an admin can list users.",
        },
      },
    })

    const result = await listUsers()

    expect(result).toEqual({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only an admin can list users.",
    })
  })

  it("refuses a row with a role outside the three allowed values", async () => {
    stubFetch({
      ok: true,
      payload: {
        data: [
          {
            email: "rahim@example.com",
            name: "Rahim Ahmed",
            role: "owner",
            createdAt: "2026-12-02T00:00:00.000Z",
          },
        ],
        meta: { count: 1 },
      },
    })

    const result = await listUsers()

    expect(result).toMatchObject({ ok: false, code: "BAD_RESPONSE" })
  })
})

describe("admin summary client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("forwards the session cookie and validates the counts", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: {
        data: { totalBookings: 6, unpaid: 3, paid: 2, cancelled: 1 },
        meta: { requestId: "req-1" },
      },
    })

    const result = await loadAdminSummary("cookie=abc")

    expect(result).toEqual({
      ok: true,
      data: { totalBookings: 6, unpaid: 3, paid: 2, cancelled: 1 },
    })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/admin/users/summary"),
      expect.objectContaining({
        headers: { cookie: "cookie=abc" },
        cache: "no-store",
      })
    )
  })

  it("returns the server error for a non-admin", async () => {
    stubFetch({
      ok: false,
      payload: {
        error: { code: "ROLE_FORBIDDEN", message: "Only an admin can view the summary." },
      },
    })

    const result = await loadAdminSummary("cookie=abc")

    expect(result).toEqual({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only an admin can view the summary.",
    })
  })

  it("rejects a malformed summary", async () => {
    stubFetch({ ok: true, payload: { data: { totalBookings: "6" } } })

    const result = await loadAdminSummary("cookie=abc")

    expect(result).toMatchObject({ ok: false, code: "BAD_RESPONSE" })
  })
})
