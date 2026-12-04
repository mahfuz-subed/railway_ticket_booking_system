import { FareNotice, TimezoneNotice } from "@/components/journey-notices";

export function SiteFooter() {
  return (
    <footer className="border-t border-rail-border bg-rail-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <TimezoneNotice />
        <FareNotice />
      </div>
    </footer>
  );
}
