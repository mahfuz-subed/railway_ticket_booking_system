import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { TrainSearchResults } from "./train-search-results"

const sampleTrains = [
  {
    number: "T101",
    name: "Subarna Express",
    timezone: "Asia/Dhaka",
    utcOffset: "+06:00",
    classes: [
      { class: "AC", fareBdtMinor: 45000 },
      { class: "NON_AC", fareBdtMinor: 31000 },
    ],
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "07:00" },
      { stationCode: "CHT", order: 2, arrivalTime: "12:20" },
    ],
  },
  {
    number: "T103",
    name: "Parabat Express",
    timezone: "Asia/Dhaka",
    utcOffset: "+06:00",
    classes: [
      { class: "AC", fareBdtMinor: 38000 },
      { class: "NON_AC", fareBdtMinor: 27500 },
    ],
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "06:20" },
      { stationCode: "SYL", order: 2, arrivalTime: "13:00" },
    ],
  },
]

describe("TrainSearchResults", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("loads filtered trains when search parameters are provided and shows count", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [sampleTrains[0]] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )
    vi.stubGlobal("fetch", fetchMock)

    render(
      <TrainSearchResults
        origin="DAC"
        destination="CHT"
        date="2026-12-10"
      />
    )

    expect(await screen.findByText(/Total trains:/i)).toHaveTextContent(
      "Total trains: 1"
    )
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/trains?origin=DAC&destination=CHT&date=2026-12-10",
      expect.objectContaining({ method: "GET" })
    )
    expect(screen.getByText("Subarna Express")).toBeInTheDocument()
    expect(screen.getByText("AC: 450.00 BDT")).toBeInTheDocument()
    expect(screen.getByText("1. DAC")).toBeInTheDocument()
    expect(screen.getByText("2. CHT")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Select train" })).toHaveAttribute(
      "href",
      "/booking?train=T101&origin=DAC&destination=CHT&date=2026-12-10"
    )
  })

  it("shows an error message when loading trains fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network error"))
    )

    render(<TrainSearchResults />)

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not reach the server. Try again."
    )
  })
})
