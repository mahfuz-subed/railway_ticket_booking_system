export type TrainClassType = "AC" | "NON_AC"

export type CreateTrainStopPayload = {
  stationCode: string
  arrivalTime?: string
  departureTime?: string
}

export type CreateTrainPayload = {
  number: string
  name?: string
  acFareBdt: string
  nonAcFareBdt: string
  stops: CreateTrainStopPayload[]
}

export type CreatedTrainClass = {
  class: TrainClassType
  fareBdtMinor: number
}

export type CreatedTrainStop = {
  stationCode: string
  order: number
  arrivalTime?: string
  departureTime?: string
}

export type CreatedTrain = {
  number: string
  name?: string
  timezone: "Asia/Dhaka"
  utcOffset: "+06:00"
  classes: CreatedTrainClass[]
  stops: CreatedTrainStop[]
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type CreateTrainResult =
  | { ok: true; data: CreatedTrain }
  | { ok: false; code: string; message: string }

export type TrainListItem = {
  number: string
  name?: string
  timezone: "Asia/Dhaka"
  utcOffset: "+06:00"
  classes: CreatedTrainClass[]
  stops: CreatedTrainStop[]
}

export type TrainListResult =
  | { ok: true; data: TrainListItem[]; count: number }
  | { ok: false; code: string; message: string }

export type TrainSearchFilters = {
  origin?: string
  destination?: string
  date?: string
}

const configuredUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
)
  .replace(/\/+$/, "")
  .replace(/\/v1$/, "")

const apiUrl = `${configuredUrl}/v1`

function parseError(payload: unknown, fallback: string) {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("error" in payload)
  ) {
    return { code: "UNKNOWN", message: fallback }
  }

  const error = payload.error
  if (typeof error !== "object" || error === null) {
    return { code: "UNKNOWN", message: fallback }
  }

  const code =
    "code" in error && typeof error.code === "string" ? error.code : "UNKNOWN"
  const message =
    "message" in error && typeof error.message === "string"
      ? error.message
      : fallback

  return { code, message }
}

function isCreatedTrainClass(value: unknown): value is CreatedTrainClass {
  if (typeof value !== "object" || value === null) {
    return false
  }
  if (!("class" in value) || !("fareBdtMinor" in value)) {
    return false
  }
  return (
    (value.class === "AC" || value.class === "NON_AC") &&
    typeof value.fareBdtMinor === "number"
  )
}

function isCreatedTrainStop(value: unknown): value is CreatedTrainStop {
  if (typeof value !== "object" || value === null) {
    return false
  }
  if (!("stationCode" in value) || !("order" in value)) {
    return false
  }
  return typeof value.stationCode === "string" && typeof value.order === "number"
}

function parseCreatedTrain(payload: unknown): CreatedTrain | null {
  if (typeof payload !== "object" || payload === null || !("data" in payload)) {
    return null
  }

  const data = payload.data
  if (typeof data !== "object" || data === null) {
    return null
  }

  const record = data as Record<string, unknown>
  if (
    typeof record.number !== "string" ||
    record.timezone !== "Asia/Dhaka" ||
    record.utcOffset !== "+06:00" ||
    !Array.isArray(record.classes) ||
    !record.classes.every(isCreatedTrainClass) ||
    !Array.isArray(record.stops) ||
    !record.stops.every(isCreatedTrainStop) ||
    typeof record.createdBy !== "string" ||
    typeof record.createdAt !== "string" ||
    typeof record.updatedAt !== "string"
  ) {
    return null
  }

  return {
    number: record.number,
    ...(typeof record.name === "string" ? { name: record.name } : {}),
    timezone: "Asia/Dhaka",
    utcOffset: "+06:00",
    classes: record.classes,
    stops: record.stops,
    createdBy: record.createdBy,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

export async function createTrain(
  payload: CreateTrainPayload
): Promise<CreateTrainResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/trains`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      body,
      "Could not save the train. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseCreatedTrain(body)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data }
}

function parseTrainListItem(value: unknown): TrainListItem | null {
  if (typeof value !== "object" || value === null) {
    return null
  }
  const record = value as Record<string, unknown>
  if (
    typeof record.number !== "string" ||
    record.timezone !== "Asia/Dhaka" ||
    record.utcOffset !== "+06:00" ||
    !Array.isArray(record.classes) ||
    !record.classes.every(isCreatedTrainClass) ||
    !Array.isArray(record.stops) ||
    !record.stops.every(isCreatedTrainStop)
  ) {
    return null
  }

  return {
    number: record.number,
    ...(typeof record.name === "string" ? { name: record.name } : {}),
    timezone: "Asia/Dhaka",
    utcOffset: "+06:00",
    classes: record.classes,
    stops: record.stops,
  }
}

function parseTrainList(payload: unknown): TrainListItem[] | null {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("data" in payload) ||
    !Array.isArray(payload.data)
  ) {
    return null
  }

  const items: TrainListItem[] = []
  for (const item of payload.data) {
    const parsed = parseTrainListItem(item)
    if (!parsed) {
      return null
    }
    items.push(parsed)
  }
  return items
}

export async function listTrains(
  filters: TrainSearchFilters = {}
): Promise<TrainListResult> {
  let response: Response

  const params = new URLSearchParams()
  if (filters.origin?.trim()) {
    params.set("origin", filters.origin.trim())
  }
  if (filters.destination?.trim()) {
    params.set("destination", filters.destination.trim())
  }
  if (filters.date?.trim()) {
    params.set("date", filters.date.trim())
  }
  const query = params.toString()
  const url = query ? `${apiUrl}/trains?${query}` : `${apiUrl}/trains`

  try {
    response = await fetch(url, {
      method: "GET",
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      body,
      "Could not load trains. Try again."
    )
    return { ok: false, code, message }
  }

  const data = parseTrainList(body)
  if (!data) {
    return {
      ok: false,
      code: "BAD_RESPONSE",
      message: "The server sent an unexpected response.",
    }
  }

  return { ok: true, data, count: data.length }
}
