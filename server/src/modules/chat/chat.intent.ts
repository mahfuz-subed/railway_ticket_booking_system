export type ChatIntent = "latest_booking" | null;

const BOOKING_PATTERNS = [
  "latest booking",
  "last booking",
  "recent booking",
  "booking reference",
  "confirmation",
  "receipt",
  "transaction id",
  "tran id",
  "my latest ticket",
  "my last ticket",
];

export function detectBookingIntent(text: string): ChatIntent {
  const normalized = text.toLowerCase();
  return BOOKING_PATTERNS.some((pattern) => normalized.includes(pattern))
    ? "latest_booking"
    : null;
}
