export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
};

/** Sample internal FAQ for general railway ticketing policies. */
export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "refund",
    question: "What is the refund policy?",
    answer: "We do not have a refund policy. Refunds are not supported in this system.",
    keywords: ["refund", "refunds", "refunded", "money back"],
  },
  {
    id: "night-trains",
    question: "Are there trains after midnight?",
    answer: "There are no trains between midnight and 6:00 AM.",
    keywords: ["midnight", "after midnight", "night", "6 am", "6am", "early morning"],
  },
  {
    id: "seat-limit",
    question: "How many seats can I book at once?",
    answer: "You can book between 1 and 6 seats in one booking.",
    keywords: ["seat", "seats", "how many seats"],
  },
  {
    id: "timezone",
    question: "Which timezone do train schedules use?",
    answer: "All train schedules are in Asia/Dhaka (UTC+06:00). Journey dates are calendar dates and do not shift with timezone.",
    keywords: ["timezone", "time zone", "dhaka", "utc", "schedule"],
  },
  {
    id: "reference",
    question: "What does a booking reference look like?",
    answer: "A booking reference looks like RTB-YYYYMMDD-XXXXXX.",
    keywords: ["reference", "booking id", "ticket id", "rtb"],
  },
  {
    id: "payment",
    question: "How does payment work?",
    answer: "Payments use the SSLCommerz gateway demo. There is no refund policy.",
    keywords: ["payment", "pay", "gateway", "charge", "sslcommerz"],
  },
  {
    id: "cancellation",
    question: "Can I cancel a booking?",
    answer: "Cancellation is not available yet in this system.",
    keywords: ["cancel", "cancellation", "cancelled"],
  },
];

/** Pick the FAQ with the most keyword hits; null when nothing matches. */
export function findMatchingFaq(text: string): FaqItem | null {
  const normalized = text.toLowerCase();
  let best: { item: FaqItem; score: number } | null = null;

  for (const item of FAQ_ITEMS) {
    let score = 0;
    for (const keyword of item.keywords) {
      if (normalized.includes(keyword)) {
        score += 1;
      }
    }
    if (score > 0 && (best === null || score > best.score)) {
      best = { item, score };
    }
  }

  return best?.item ?? null;
}
