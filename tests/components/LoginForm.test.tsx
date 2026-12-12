// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginForm from "@/components/LoginForm";

const replace = vi.fn();
const setUser = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => searchParams,
}));

vi.mock("@/components/AuthProvider", () => ({
  useAuth: () => ({ setUser }),
}));

function mockFetchResponse(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log in" }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    replace.mockReset();
    setUser.mockReset();
    searchParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the email and password to the login API", async () => {
    const fetchMock = mockFetchResponse(200, {
      user: { id: "1", username: "tester" },
    });
    render(<LoginForm />);

    await fillAndSubmit("tester@example.com", "password123");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "tester@example.com",
          password: "password123",
        }),
      }),
    );
  });

  it("saves the user and goes to the next page after logging in", async () => {
    searchParams = new URLSearchParams("next=/games/274755");
    mockFetchResponse(200, { user: { id: "1", username: "tester" } });
    render(<LoginForm />);

    await fillAndSubmit("tester@example.com", "password123");

    expect(setUser).toHaveBeenCalledWith({ id: "1", username: "tester" });
    expect(replace).toHaveBeenCalledWith("/games/274755");
  });

  it("ignores an unsafe next value", async () => {
    searchParams = new URLSearchParams("next=//evil.example.com");
    mockFetchResponse(200, { user: { id: "1", username: "tester" } });
    render(<LoginForm />);

    await fillAndSubmit("tester@example.com", "password123");

    expect(replace).toHaveBeenCalledWith("/dashboard");
  });

  it("shows the server's error message when login fails", async () => {
    mockFetchResponse(401, { error: "Invalid email or password" });
    render(<LoginForm />);

    await fillAndSubmit("tester@example.com", "wrongpassword");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
    expect(setUser).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("keeps the next value in the signup link", () => {
    searchParams = new URLSearchParams("next=/games/274755");
    render(<LoginForm />);

    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/signup?next=%2Fgames%2F274755");
  });
});