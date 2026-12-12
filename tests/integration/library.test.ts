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

// A fake cookie jar replaces Next's cookies(), which only works inside a real request.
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

// Fake RAWG so tests don't need the internet or an API key.
vi.mock("@/lib/rawg", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/rawg")>();
  return {
    ...original,
    getGameDetails: vi.fn(async (rawgId: number) => {
      if (rawgId !== 274755) {
        throw new original.RawgError("Not found", 404);
      }
      return {
        rawgId: 274755,
        title: "Hades",
        coverUrl: "https://media.rawg.io/media/games/hades.jpg",
        released: "2020-09-17",
        genres: ["Action", "Indie"],
        platforms: ["PC"],
        description: "Defy the god of the dead.",
        metacritic: 93,
        averagePlaytime: 23,
        website: "",
        developers: ["Supergiant Games"],
        publishers: [],
        esrbRating: null,
      };
    }),
  };
});

import { POST as signup } from "@/app/api/auth/signup/route";
import { GET as listLibrary, POST as addGame } from "@/app/api/library/route";
import {
  DELETE as removeGame,
  GET as getSavedGame,
  PATCH as updateGame,
} from "@/app/api/library/[rawgId]/route";
import { AUTH_COOKIE } from "@/lib/auth";

const HADES = 274755;
let mongo: MongoMemoryServer;

function jsonRequest(path: string, method: string, body?: unknown) {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function params(rawgId: number | string) {
  return { params: Promise.resolve({ rawgId: String(rawgId) }) };
}

async function signUpAs(username: string) {
  cookieJar.clear();
  const response = await signup(
    jsonRequest("/api/auth/signup", "POST", {
      username,
      email: `${username}@example.com`,
      password: "testpassword123",
    }),
  );
  expect(response.status).toBe(201);
  return cookieJar.get(AUTH_COOKIE)!;
}

function useToken(token: string) {
  cookieJar.clear();
  cookieJar.set(AUTH_COOKIE, token);
}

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

describe("library API", () => {
  it("requires login", async () => {
    const response = await addGame(
      jsonRequest("/api/library", "POST", { rawgId: HADES }),
    );

    expect(response.status).toBe(401);
  });

  it("adds a game, then refuses to add it twice", async () => {
    await signUpAs("player1");

    const first = await addGame(
      jsonRequest("/api/library", "POST", { rawgId: HADES, status: "Playing" }),
    );
    expect(first.status).toBe(201);
    const { savedGame } = await first.json();
    expect(savedGame).toMatchObject({
      title: "Hades",
      status: "Playing",
      rating: null,
    });
    expect(savedGame.startedAt).not.toBeNull();

    const second = await addGame(
      jsonRequest("/api/library", "POST", { rawgId: HADES }),
    );
    expect(second.status).toBe(409);
  });

  it("returns 404 for a game RAWG doesn't have", async () => {
    await signUpAs("player1");

    const response = await addGame(
      jsonRequest("/api/library", "POST", { rawgId: 999999 }),
    );

    expect(response.status).toBe(404);
  });

  it("runs the full save, list, update, and delete flow", async () => {
    await signUpAs("player1");
    await addGame(jsonRequest("/api/library", "POST", { rawgId: HADES }));

    const list = await listLibrary(jsonRequest("/api/library", "GET"));
    const { games } = await list.json();
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({ rawgId: HADES, status: "Want to Play" });

    const update = await updateGame(
      jsonRequest(`/api/library/${HADES}`, "PATCH", {
        status: "Completed",
        rating: 4.5,
        review: "Best roguelike I've played.",
      }),
      params(HADES),
    );
    expect(update.status).toBe(200);
    const { savedGame } = await update.json();
    expect(savedGame).toMatchObject({ status: "Completed", rating: 4.5 });
    expect(savedGame.startedAt).not.toBeNull();
    expect(savedGame.completedAt).not.toBeNull();

    const remove = await removeGame(
      jsonRequest(`/api/library/${HADES}`, "DELETE"),
      params(HADES),
    );
    expect(remove.status).toBe(204);

    const check = await getSavedGame(
      jsonRequest(`/api/library/${HADES}`, "GET"),
      params(HADES),
    );
    expect(await check.json()).toEqual({ savedGame: null });
  });

  it("filters the library by status", async () => {
    await signUpAs("player1");
    await addGame(
      jsonRequest("/api/library", "POST", { rawgId: HADES, status: "Playing" }),
    );

    const playing = await listLibrary(
      jsonRequest("/api/library?status=Playing", "GET"),
    );
    expect((await playing.json()).games).toHaveLength(1);

    const dropped = await listLibrary(
      jsonRequest("/api/library?status=Dropped", "GET"),
    );
    expect((await dropped.json()).games).toHaveLength(0);

    const invalid = await listLibrary(
      jsonRequest("/api/library?status=Beaten", "GET"),
    );
    expect(invalid.status).toBe(400);
  });

  it("clears completedAt when a completed game goes back to Playing", async () => {
    await signUpAs("player1");
    await addGame(
      jsonRequest("/api/library", "POST", {
        rawgId: HADES,
        status: "Completed",
      }),
    );

    const response = await updateGame(
      jsonRequest(`/api/library/${HADES}`, "PATCH", { status: "Playing" }),
      params(HADES),
    );
    const { savedGame } = await response.json();

    expect(savedGame.completedAt).toBeNull();
    expect(savedGame.startedAt).not.toBeNull();
  });

  it("rejects invalid updates", async () => {
    await signUpAs("player1");
    await addGame(jsonRequest("/api/library", "POST", { rawgId: HADES }));

    const response = await updateGame(
      jsonRequest(`/api/library/${HADES}`, "PATCH", { rating: 4.3 }),
      params(HADES),
    );

    expect(response.status).toBe(400);
  });

  it("doesn't let another user read, edit, or delete your game", async () => {
    const ownerToken = await signUpAs("owner");
    await addGame(jsonRequest("/api/library", "POST", { rawgId: HADES }));

    await signUpAs("intruder");

    const read = await getSavedGame(
      jsonRequest(`/api/library/${HADES}`, "GET"),
      params(HADES),
    );
    expect(await read.json()).toEqual({ savedGame: null });

    const edit = await updateGame(
      jsonRequest(`/api/library/${HADES}`, "PATCH", { rating: 1 }),
      params(HADES),
    );
    expect(edit.status).toBe(404);

    const remove = await removeGame(
      jsonRequest(`/api/library/${HADES}`, "DELETE"),
      params(HADES),
    );
    expect(remove.status).toBe(404);

    const list = await listLibrary(jsonRequest("/api/library", "GET"));
    expect((await list.json()).games).toHaveLength(0);

    useToken(ownerToken);
    const ownerList = await listLibrary(jsonRequest("/api/library", "GET"));
    expect((await ownerList.json()).games[0]).toMatchObject({
      rawgId: HADES,
      rating: null,
    });
  });
});