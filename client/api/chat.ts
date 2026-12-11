export type ChatResult =
  | { ok: true; message: string }
  | { ok: false; code: string; message: string }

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

export async function sendChatMessage(text: string): Promise<ChatResult> {
  let response: Response

  try {
    response = await fetch(`${apiUrl}/chats`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    })
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Try again.",
    }
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const { code, message } = parseError(
      payload,
      "Could not send your message. Try again."
    )
    return { ok: false, code, message }
  }

  if (
    typeof payload === "object" &&
    payload !== null &&
    "data" in payload &&
    typeof payload.data === "object" &&
    payload.data !== null &&
    "message" in payload.data &&
    typeof payload.data.message === "string"
  ) {
    return { ok: true, message: payload.data.message }
  }

  return {
    ok: false,
    code: "BAD_RESPONSE",
    message: "The server sent an unexpected response.",
  }
}
