import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  login: vi.fn(),
  readDraftReturnTo: vi.fn(),
  clearSeatDraft: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@/api/auth", () => ({
  login: mocks.login,
}));

vi.mock("@/lib/draft", () => ({
  readDraftReturnTo: mocks.readDraftReturnTo,
  clearSeatDraft: mocks.clearSeatDraft,
}));

import LoginPage from "./page";

describe("login page", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.login.mockReset();
    mocks.readDraftReturnTo.mockReset();
    mocks.clearSeatDraft.mockReset();
    mocks.readDraftReturnTo.mockReturnValue(null);
  });

  it("shows a message and does not call login when fields are empty", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByText("Enter your email and password.")).toBeInTheDocument();
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it("shows the generic credential error on failure", async () => {
    const user = userEvent.setup();
    mocks.login.mockResolvedValue({ ok: false, message: "Email or password is incorrect." });
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "rahim@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByText("Email or password is incorrect.")).toBeInTheDocument();
  });

  it("returns to the saved seat page after success", async () => {
    const user = userEvent.setup();
    mocks.login.mockResolvedValue({ ok: true, data: null });
    mocks.readDraftReturnTo.mockReturnValue("/trains/701/seats?date=2026-12-10");
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "rahim@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(mocks.clearSeatDraft).toHaveBeenCalled();
    expect(mocks.push).toHaveBeenCalledWith("/trains/701/seats?date=2026-12-10");
  });
});
