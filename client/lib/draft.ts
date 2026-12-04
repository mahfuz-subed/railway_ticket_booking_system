const SEAT_DRAFT_KEY = "rtb:seat-draft";

export function readDraftReturnTo(): string | null {
  if (typeof window === "undefined") return null;

  const raw = window.sessionStorage.getItem(SEAT_DRAFT_KEY);
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || !("returnTo" in parsed)) {
      return null;
    }
    const returnTo = parsed.returnTo;
    if (typeof returnTo !== "string" || !returnTo.startsWith("/") || returnTo.startsWith("//")) {
      return null;
    }
    return returnTo;
  } catch {
    return null;
  }
}

export function clearSeatDraft(): void {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(SEAT_DRAFT_KEY);
  }
}
