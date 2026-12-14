import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const cookieJar = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined,
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as signup } from "@/app/api/auth/signup/route";
import { AUTH_COOKIE } from "@/lib/auth";
import User from "@/models/User";

let mongo: MongoMemoryServer;

function jsonRequest(path: string, body: unknown) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const newUser = {
  username: "player1",
  email: "Player1@Example.com",
  password: "testpassword123",
};

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  process.env.JWT_SECRET = "test-secret-at-least-32-characters-long";
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  cookieJar.clear();
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db?.dropDatabase();
  }
});

describe("auth API", () => {
  it("signs up a user, logs them in, and never returns the password", async () => {
    const response = await signup(jsonRequest("/api/auth/signup", newUser));

    expect(response.status).toBe(201);
    const { user } = await response.json();
    expect(user).toMatchObject({
      username: "player1",
      email: "player1@example.com",
      role: "player",
    });
    expect(user).not.toHaveProperty("password");
    expect(cookieJar.has(AUTH_COOKIE)).toBe(true);
  });

  it("stores a bcrypt hash, not the real password", async () => {
    await signup(jsonRequest("/api/auth/signup", newUser));

    const saved = await User.findOne({ username: "player1" }).select(
      "+password",
    );

    expect(saved?.password).not.toBe(newUser.password);
    expect(saved?.password).toMatch(/^\$2[aby]\$12\$/);
  });

  it("refuses a duplicate username or email", async () => {
    await signup(jsonRequest("/api/auth/signup", newUser));

    const response = await signup(
      jsonRequest("/api/auth/signup", { ...newUser, username: "different" }),
    );

    expect(response.status).toBe(409);
  });

  it("refuses a password shorter than 8 characters", async () => {
    const response = await signup(
      jsonRequest("/api/auth/signup", { ...newUser, password: "short" }),
    );

    expect(response.status).toBe(400);
  });

  it("logs in with the right password and returns the user from /me", async () => {
    await signup(jsonRequest("/api/auth/signup", newUser));
    cookieJar.clear();

    const response = await login(
      jsonRequest("/api/auth/login", {
        email: "player1@example.com",
        password: newUser.password,
      }),
    );
    expect(response.status).toBe(200);

    const meResponse = await me();
    expect((await meResponse.json()).user).toMatchObject({
      username: "player1",
    });
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    await signup(jsonRequest("/api/auth/signup", newUser));
    cookieJar.clear();

    const wrongPassword = await login(
      jsonRequest("/api/auth/login", {
        email: "player1@example.com",
        password: "wrongpassword",
      }),
    );
    const unknownEmail = await login(
      jsonRequest("/api/auth/login", {
        email: "nobody@example.com",
        password: "wrongpassword",
      }),
    );

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
    expect(cookieJar.has(AUTH_COOKIE)).toBe(false);
  });

  it("logs out by clearing the cookie", async () => {
    await signup(jsonRequest("/api/auth/signup", newUser));

    await logout();

    expect(cookieJar.has(AUTH_COOKIE)).toBe(false);
    expect((await me()).status).toBe(401);
  });

  it("rejects a forged token", async () => {
    cookieJar.set(AUTH_COOKIE, "not-a-real-token");

    expect((await me()).status).toBe(401);
  });
});