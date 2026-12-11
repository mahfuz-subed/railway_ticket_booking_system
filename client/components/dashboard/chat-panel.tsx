"use client"

import { useState, type FormEvent } from "react"
import ReactMarkdown from "react-markdown"

import { sendChatMessage } from "@/api/chat"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type ChatMessage = {
  role: "user" | "assistant"
  text: string
}

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = draft.trim()

    if (!text || isSending) {
      return
    }

    setMessages((current) => [...current, { role: "user", text }])
    setDraft("")
    setError(null)
    setIsSending(true)

    const result = await sendChatMessage(text)

    setIsSending(false)
    if (result.ok) {
      setMessages((current) => [
        ...current,
        { role: "assistant", text: result.message },
      ])
    } else {
      setError(result.message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="min-h-64 space-y-2 rounded-lg border border-rail-border bg-rail-surface p-4">
        {messages.length === 0 ? (
          <p className="text-sm text-rail-muted">
            Ask a question to start the conversation.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Chat messages">
            {messages.map((message, index) => (
              <li
                key={index}
                className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                  message.role === "user"
                    ? "ml-auto bg-rail-green text-white"
                    : "mr-auto bg-rail-cream text-rail-ink"
                }`}
              >
                {message.role === "user" ? (
                  message.text
                ) : (
                  <div className="space-y-1 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-1 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-4">
                    <ReactMarkdown>{message.text}</ReactMarkdown>
                  </div>
                )}
              </li>
            ))}
            {isSending ? (
              <li className="mr-auto max-w-[80%] rounded-lg bg-rail-cream px-3 py-2 text-sm text-rail-muted">
                <span role="status">Thinking…</span>
              </li>
            ) : null}
          </ul>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-rail-danger">
          {error}
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type your message"
          aria-label="Message"
          disabled={isSending}
        />
        <Button type="submit" disabled={isSending}>
          {isSending ? "Sending…" : "Send"}
        </Button>
      </form>
    </div>
  )
}
