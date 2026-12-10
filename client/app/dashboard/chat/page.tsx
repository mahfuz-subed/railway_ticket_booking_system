import { ChatPanel } from "@/components/dashboard/chat-panel"
import { requireRole } from "@/lib/server-auth"

export default async function Page() {
  await requireRole(["passenger"])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-wide text-rail-green uppercase">
          Passenger
        </p>
        <h1 className="text-2xl font-semibold text-rail-ink sm:text-3xl">
          Chat
        </h1>
        <p className="max-w-2xl text-sm text-rail-muted">
          Ask a question. Backend answers will be connected later.
        </p>
      </header>

      <ChatPanel />
    </div>
  )
}
