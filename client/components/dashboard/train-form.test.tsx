import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { TrainForm } from "./train-form"

const savedTrainResponse = {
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

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Train number"), "T101")
  await user.type(screen.getByLabelText("Train name"), "Intercity 101")
  await user.type(screen.getByLabelText("AC fare (BDT)"), "325.00")
  await user.type(screen.getByLabelText("NON_AC fare (BDT)"), "250.00")

  const stations = screen.getAllByLabelText("Station")
  const arrivals = screen.getAllByLabelText("Arrives")
  const departures = screen.getAllByLabelText("Departs")
  await user.type(stations[0], "DAC")
  await user.type(departures[0], "08:00")
  await user.type(stations[1], "CHT")
  await user.type(arrivals[1], "11:40")
  await user.type(departures[1], "12:05")
}

describe("operator train form", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("adds and removes stop rows, keeping at least two", async () => {
    const user = userEvent.setup()
    render(<TrainForm />)

    expect(screen.getAllByLabelText("Station")).toHaveLength(2)
    expect(screen.getByRole("button", { name: "Remove stop 1" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Add stop" }))
    expect(screen.getAllByLabelText("Station")).toHaveLength(3)

    await user.click(screen.getByRole("button", { name: "Remove stop 3" }))
    expect(screen.getAllByLabelText("Station")).toHaveLength(2)
  })

  it("submits the train to the API and shows the saved result", async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(savedTrainResponse), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    )
    vi.stubGlobal("fetch", fetchMock)
    render(<TrainForm />)

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: "Save train" }))

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/v1/trains",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
      })
    )

    const status = await screen.findByRole("status")
    expect(status).toHaveTextContent("Saved: T101")
    expect(status).toHaveTextContent("Intercity 101")
    expect(status).toHaveTextContent("AC 325.00 BDT")
    expect(status).toHaveTextContent("NON_AC 250.00 BDT")
    expect(status).toHaveTextContent("Saved to database.")
  })

  it("shows the server error when saving fails", async () => {
    const user = userEvent.setup()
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
    render(<TrainForm />)

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: "Save train" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A train with this number already exists."
    )
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("explains how to fix an invalid station code without calling the API", async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    render(<TrainForm />)

    await user.type(screen.getByLabelText("Train number"), "T101")
    await user.type(screen.getByLabelText("AC fare (BDT)"), "325.00")
    await user.type(screen.getByLabelText("NON_AC fare (BDT)"), "250.00")
    await user.type(screen.getAllByLabelText("Station")[0], "Dhaka")

    await user.click(screen.getByRole("button", { name: "Save train" }))

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Use a station code like DAC for every stop."
    )
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
