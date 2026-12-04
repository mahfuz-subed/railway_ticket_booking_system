import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  register: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@/api/auth", () => ({
  register: mocks.register,
}));

import RegisterPage from "./page";

describe("register page", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.register.mockReset();
  });

  it("shows validation messages and does not register when fields are empty", async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getAllByText("Enter your name.")).toHaveLength(2);
    expect(screen.getAllByText("Enter a valid email address.")).toHaveLength(2);
    expect(screen.getAllByText("Use at least 8 characters.")).toHaveLength(2);
    expect(mocks.register).not.toHaveBeenCalled();
  });

  it("registers a passenger and redirects on success", async () => {
    const user = userEvent.setup();
    mocks.register.mockResolvedValue({ ok: true, data: null });
    render(<RegisterPage />);

    await user.type(screen.getByLabelText("Name"), "Rahim");
    await user.type(screen.getByLabelText("Email"), "rahim@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(mocks.register).toHaveBeenCalledWith("Rahim", "rahim@example.com", "password123");
    expect(mocks.push).toHaveBeenCalledWith("/bookings");
  });
});
