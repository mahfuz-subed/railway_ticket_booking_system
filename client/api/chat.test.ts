import { afterEach, describe, expect, it, vi } from "vitest"

import { sendChatMessage } from "./chat"

function stubFetch(response: { ok: boolean; payload: unknown }) {
  const mock = vi.fn().mockResolvedValue({
    ok: response.ok,
    json: async () => response.payload,
  })
  vi.stubGlobal("fetch", mock)
  return mock
}

describe("chat API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("posts the text with credentials and returns the reply", async () => {
    const fetchMock = stubFetch({
      ok: true,
      payload: { data: { message: "AI reply" }, meta: { requestId: "req-1" } },
    })

    const result = await sendChatMessage("Hello")

    expect(result).toEqual({ ok: true, message: "AI reply" })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/chats"),
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "Hello" }),
      })
    )
  })

  it("returns the server error code and message", async () => {
    stubFetch({
      ok: false,
      payload: {
        error: { code: "ROLE_FORBIDDEN", message: "Only a passenger can chat." },
      },
    })

    const result = await sendChatMessage("Hello")

    expect(result).toEqual({
      ok: false,
      code: "ROLE_FORBIDDEN",
      message: "Only a passenger can chat.",
    })
  })

  it("rejects a response without a message", async () => {
    stubFetch({ ok: true, payload: { data: {} } })

    const result = await sendChatMessage("Hello")

    expect(result).toMatchObject({ ok: false, code: "BAD_RESPONSE" })
  })

  it("reports a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))

    const result = await sendChatMessage("Hello")

    expect(result).toMatchObject({ ok: false, code: "NETWORK_ERROR" })
  })
})
