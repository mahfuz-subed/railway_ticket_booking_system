import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

import SearchPage from "./page"

describe("search page", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("renders the search box, pre-fills query parameters, and loads filtered train count", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              number: "T101",
              name: "Subarna Express",
              timezone: "Asia/Dhaka",
              utcOffset: "+06:00",
              classes: [{ class: "AC", fareBdtMinor: 45000 }],
              stops: [
                { stationCode: "DAC", order: 1, departureTime: "07:00" },
                { stationCode: "CHT", order: 2, arrivalTime: "12:20" },
              ],
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )
    vi.stubGlobal("fetch", fetchMock)

    render(
      await SearchPage({
        searchParams: Promise.resolve({
          origin: "DAC",
          destination: "CHT",
          date: "2026-12-10",
        }),
      })
    )

    expect(
      screen.getByRole("heading", { name: "Search trains" })
    ).toBeInTheDocument()
    expect(screen.getByLabelText("From")).toHaveValue("DAC")
    expect(screen.getByLabelText("To")).toHaveValue("CHT")
    expect(screen.getByLabelText("Journey date")).toHaveValue("2026-12-10")
    expect(
      screen.getByRole("button", { name: "Find trains" })
    ).toBeInTheDocument()
    expect(await screen.findByText(/Total trains:/i)).toHaveTextContent(
      "Total trains: 1"
    )
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/trains?origin=DAC&destination=CHT&date=2026-12-10",
      expect.objectContaining({ method: "GET" })
    )
  })

  it("supports origin-only partial search without destination", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )
    vi.stubGlobal("fetch", fetchMock)

    render(
      await SearchPage({
        searchParams: Promise.resolve({
          origin: "Dhaka",
          date: "2026-12-10",
        }),
      })
    )

    expect(await screen.findByText(/Total trains:/i)).toHaveTextContent(
      "Total trains: 0"
    )
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/trains?origin=Dhaka&date=2026-12-10",
      expect.objectContaining({ method: "GET" })
    )
  })
})
