import { afterEach, describe, expect, it, vi } from "vitest"

import { createTrain, listTrains } from "./trains"

const samplePayload = {
  number: "T101",
  name: "Intercity 101",
  acFareBdt: "325.00",
  nonAcFareBdt: "250.00",
  stops: [
    { stationCode: "DAC", departureTime: "08:00" },
    { stationCode: "CHT", arrivalTime: "11:40", departureTime: "12:05" },
  ],
}

const sampleResponse = {
  data: {
    number: "T101",
    name: "Intercity 101",
    timezone: "Asia/Dhaka",
    utcOffset: "+06:00",
    classes: [
      { class: "AC", fareBdtMinor: 32500 },
      { class: "NON_AC", fareBdtMinor: 25000 },
    ],
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "08:00" },
      {
        stationCode: "CHT",
        order: 2,
        arrivalTime: "11:40",
        departureTime: "12:05",
      },
    ],
    createdBy: "user_operator_1",
    createdAt: "2026-12-05T12:00:00.000Z",
    updatedAt: "2026-12-05T12:00:00.000Z",
  },
  meta: { requestId: "req-1" },
}

describe("createTrain API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("posts the payload with credentials and returns the created train", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(sampleResponse), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    )
    vi.stubGlobal("fetch", fetchMock)

    const result = await createTrain(samplePayload)

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/trains",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(samplePayload),
      })
    )
    expect(result).toEqual({ ok: true, data: sampleResponse.data })
  })

  it("returns the server error when creation is rejected", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: "TRAIN_NUMBER_TAKEN",
              message: "A train with this number already exists.",
            },
          }),
          { status: 409, headers: { "Content-Type": "application/json" } }
        )
      )
    )

    const result = await createTrain(samplePayload)

    expect(result).toEqual({
      ok: false,
      code: "TRAIN_NUMBER_TAKEN",
      message: "A train with this number already exists.",
    })
  })

  it("returns BAD_RESPONSE when the success payload is malformed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: { unexpected: true } }), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        })
      )
    )

    const result = await createTrain(samplePayload)

    expect(result).toEqual({
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    })
  })

  it("returns NETWORK_ERROR when fetch throws", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Connection refused"))
    )

    const result = await createTrain(samplePayload)

    expect(result).toEqual({
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    })
  })
})

describe("listTrains API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("fetches all trains and returns the list with total count", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [sampleResponse.data] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )
    vi.stubGlobal("fetch", fetchMock)

    const result = await listTrains()

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/trains",
      expect.objectContaining({ method: "GET" })
    )
    expect(result).toEqual({
      ok: true,
      count: 1,
      data: [
        {
          number: "T101",
          name: "Intercity 101",
          timezone: "Asia/Dhaka",
          utcOffset: "+06:00",
          classes: sampleResponse.data.classes,
          stops: sampleResponse.data.stops,
        },
      ],
    })
  })

  it("includes origin, destination, and date query params when filters are given", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )
    vi.stubGlobal("fetch", fetchMock)

    const result = await listTrains({
      origin: "Dhaka",
      destination: "cht",
      date: "2026-12-10",
    })

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/trains?origin=Dhaka&destination=cht&date=2026-12-10",
      expect.objectContaining({ method: "GET" })
    )
    expect(result).toEqual({ ok: true, count: 0, data: [] })
  })

  it("returns the server error when loading trains fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "INTERNAL_ERROR", message: "Something went wrong." },
          }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        )
      )
    )

    const result = await listTrains()

    expect(result).toEqual({
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
    })
  })

  it("returns BAD_RESPONSE when the train list payload is malformed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: "not-an-array" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
    )

    const result = await listTrains()

    expect(result).toEqual({
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    })
  })

  it("returns NETWORK_ERROR when fetch throws", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Connection refused"))
    )

    const result = await listTrains()

    expect(result).toEqual({
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    })
  })
})
