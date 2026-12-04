import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FareNotice, TimezoneNotice } from "@/components/journey-notices";

describe("journey notices", () => {
  it("shows the Asia/Dhaka timezone and the informational fare notice", () => {
    render(
      <>
        <TimezoneNotice />
        <FareNotice />
      </>,
    );

    expect(screen.getByText("All times in Asia/Dhaka (UTC+06:00)")).toBeInTheDocument();
    expect(
      screen.getByText("Fares shown in BDT, informational only — no payment is taken."),
    ).toBeInTheDocument();
  });
});
