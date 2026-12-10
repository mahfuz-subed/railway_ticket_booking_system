"use client"

import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function ChatPanel() {
  const [messages, setMessages] = useState<string[]>([])
  const [draft, setDraft] = useState("")

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = draft.trim()

    if (!text) {
      return
    }

    setMessages((current) => [...current, text])
    setDraft("")
  }

  return (
    <div className="space-y-4">
      <div className="min-h-64 rounded-lg border border-rail-border bg-rail-surface p-4">
        {messages.length === 0 ? (
          <p className="text-sm text-rail-muted">
            Ask a question to start the conversation.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Chat messages">
            {messages.map((message, index) => (
              <li
                key={index}
                className="ml-auto max-w-[80%] rounded-lg bg-rail-green px-3 py-2 text-sm text-white"
              >
                {message}
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type your message"
          aria-label="Message"
        />
        <Button type="submit">Send</Button>
      </form>
    </div>
  )
}
