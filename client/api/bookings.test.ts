import { afterEach, describe, expect, it, vi } from "vitest"

import { loadAllBookings, loadBookings, loadTrainBookings } from "./bookings"

const sampleBooking = {
  reference: "RTB-20261210-ABC234",
  status: "paid",
  trainNumber: "T101",
  journeyDate: "2026-12-10",
  class: "AC",
  seatNumbers: ["11", "13"],
  createdAt: "2026-12-06T06:00:00.000Z",
  updatedAt: "2026-12-07T09:00:00.000Z",
}

function stubFetch(response: { ok: boolean; payload: unknown }) {
  const mock = vi.fn().mockResolvedValue({
    ok: response.ok,
    json: async () => response.payload,
  })
  vi.stubGlobal("fetch", mock)
  return mock
}

describe("bookings list API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("forwards the session cookie and returns the passenger's bookings", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: { data: [sampleBooking], meta: { count: 1 } },
    })

    const result = await loadBookings("better-auth.session_token=abc")

    expect(result).toEqual({ ok: true, data: [sampleBooking], count: 1 })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/bookings"),
      expect.objectContaining({
        headers: { cookie: "better-auth.session_token=abc" },
        cache: "no-store",
      })
    )
  })

  it("returns an empty list with count zero", async () => {
    stubFetch({ ok: true, payload: { data: [], meta: { count: 0 } } })

    const result = await loadBookings("cookie=abc")

    expect(result).toEqual({ ok: true, data: [], count: 0 })
  })

  it("returns the server error code and message", async () => {
    stubFetch({
      ok: false,
      payload: {
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only a passenger can view bookings.",
        },
      },
    })

    const result = await loadBookings("cookie=abc")

    expect(result).toEqual({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only a passenger can view bookings.",
    })
  })

  it("rejects a response containing a malformed booking", async () => {
    stubFetch({
      ok: true,
      payload: { data: [{ ...sampleBooking, status: "refunded" }] },
    })

    const result = await loadBookings("cookie=abc")

    expect(result).toMatchObject({ ok: false, code: "BAD_RESPONSE" })
  })

  it("reports a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))

    const result = await loadBookings("cookie=abc")

    expect(result).toMatchObject({ ok: false, code: "NETWORK_ERROR" })
  })
})

describe("train bookings API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("forwards the session cookie and returns the train's bookings", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: { data: [sampleBooking], meta: { count: 1 } },
    })

    const result = await loadTrainBookings("T101", "cookie=abc")

    expect(result).toEqual({ ok: true, data: [sampleBooking], count: 1 })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/bookings/train/T101"),
      expect.objectContaining({
        headers: { cookie: "cookie=abc" },
        cache: "no-store",
      })
    )
  })

  it("returns the server error code and message", async () => {
    stubFetch({
      ok: false,
      payload: {
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only staff can view a train's bookings.",
        },
      },
    })

    const result = await loadTrainBookings("T101", "cookie=abc")

    expect(result).toEqual({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only staff can view a train's bookings.",
    })
  })
})

describe("all bookings API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("forwards the session cookie and returns every booking", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: { data: [sampleBooking], meta: { count: 1 } },
    })

    const result = await loadAllBookings("cookie=abc")

    expect(result).toEqual({
      ok: true,
      data: [sampleBooking],
      count: 1,
      pagination: { page: 1, pageSize: 1, total: 1, totalPages: 1 },
    })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/bookings/all"),
      expect.objectContaining({
        headers: { cookie: "cookie=abc" },
        cache: "no-store",
      })
    )
  })

  it("sends page and page size while the server still returns one page", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: { data: [sampleBooking], meta: { count: 1 } },
    })

    const result = await loadAllBookings("cookie=abc", 3, 25)

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/bookings/all?page=3&pageSize=25"),
      expect.any(Object)
    )
    expect(result).toMatchObject({
      ok: true,
      pagination: { page: 1, pageSize: 1, total: 1, totalPages: 1 },
    })
  })

  it("returns the server error code and message", async () => {
    stubFetch({
      ok: false,
      payload: {
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only staff can view all bookings.",
        },
      },
    })

    const result = await loadAllBookings("cookie=abc")

    expect(result).toEqual({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only staff can view all bookings.",
    })
  })

  it("rejects a malformed booking in the response", async () => {
    stubFetch({
      ok: true,
      payload: { data: [{ ...sampleBooking, status: "refunded" }] },
    })

    const result = await loadAllBookings("cookie=abc")

    expect(result).toMatchObject({ ok: false, code: "BAD_RESPONSE" })
  })
})
