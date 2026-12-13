import mongoose, { type Types } from "mongoose";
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
  }),
}));

import { PATCH as setReviewHidden } from "@/app/api/admin/reviews/[id]/route";
import { AUTH_COOKIE, createToken } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getMostSaved, getRecentReviews, getTopRated } from "@/lib/explore";
import SavedGame from "@/models/SavedGame";
import User, { USER_ROLES } from "@/models/User";

let mongo: MongoMemoryServer;

// Creates users straight in the database. These tests are about Explore,
// and signup already has its own tests.
async function makeUser(
  username: string,
  extra: { role?: (typeof USER_ROLES)[number]; isPublic?: boolean } = {},
) {
  return User.create({
    username,
    email: `${username}@example.com`,
    password: "not-a-real-hash",
    ...extra,
  });
}

async function save(
  user: { _id: Types.ObjectId },
  rawgId: number,
  title: string,
  extra: { rating?: number; review?: string } = {},
) {
  return SavedGame.create({ user: user._id, rawgId, title, ...extra });
}

async function logInAs(user: { _id: Types.ObjectId }) {
  cookieJar.clear();
  cookieJar.set(AUTH_COOKIE, await createToken(String(user._id)));
}

function hideRequest(id: string, body: unknown) {
  return [
    new Request(`http://localhost/api/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  ] as const;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  process.env.JWT_SECRET = "test-secret-at-least-32-characters-long";
  await connectDB();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  cookieJar.clear();
  await mongoose.connection.db?.dropDatabase();
});

describe("Explore queries", () => {
  it("ranks games by how many players saved them", async () => {
    const [ana, ben, cyd] = await Promise.all([
      makeUser("ana"),
      makeUser("ben"),
      makeUser("cyd"),
    ]);
    await save(ana, 1, "Hades");
    await save(ben, 1, "Hades");
    await save(cyd, 1, "Hades");
    await save(ana, 2, "Celeste");

    expect(await getMostSaved()).toEqual([
      expect.objectContaining({ rawgId: 1, title: "Hades", saves: 3 }),
      expect.objectContaining({ rawgId: 2, title: "Celeste", saves: 1 }),
    ]);
  });

  it("averages ratings and skips games with only one rating", async () => {
    const [ana, ben] = await Promise.all([makeUser("ana"), makeUser("ben")]);
    await save(ana, 1, "Hades", { rating: 4 });
    await save(ben, 1, "Hades", { rating: 5 });
    await save(ana, 2, "Celeste", { rating: 5 });

    expect(await getTopRated()).toEqual([
      expect.objectContaining({ rawgId: 1, averageRating: 4.5, ratings: 2 }),
    ]);
  });

  it("shows public, visible reviews with the author's username", async () => {
    const ana = await makeUser("ana");
    const shy = await makeUser("shy", { isPublic: false });
    await save(ana, 1, "Hades", { rating: 5, review: "Loved it" });
    await save(ana, 2, "Celeste");
    await save(shy, 1, "Hades", { review: "Private thoughts" });

    const reviews = await getRecentReviews();

    expect(reviews).toHaveLength(1);
    expect(reviews[0]).toMatchObject({
      username: "ana",
      title: "Hades",
      rating: 5,
      review: "Loved it",
    });
    expect(JSON.stringify(reviews)).not.toContain("not-a-real-hash");
  });
});

describe("PATCH /api/admin/reviews/[id]", () => {
  it("only lets admins hide reviews", async () => {
    const player = await makeUser("player");
    const admin = await makeUser("boss", { role: "admin" });
    const entry = await save(player, 1, "Hades", { review: "Rude words" });
    const id = String(entry._id);

    expect(
      (await setReviewHidden(...hideRequest(id, { hidden: true }))).status,
    ).toBe(401);

    await logInAs(player);
    expect(
      (await setReviewHidden(...hideRequest(id, { hidden: true }))).status,
    ).toBe(403);

    await logInAs(admin);
    expect(
      (await setReviewHidden(...hideRequest(id, { hidden: "yes" }))).status,
    ).toBe(400);
    expect(
      (await setReviewHidden(...hideRequest("not-an-id", { hidden: true })))
        .status,
    ).toBe(404);

    const response = await setReviewHidden(
      ...hideRequest(id, { hidden: true }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id, reviewHidden: true });
    expect(await getRecentReviews()).toHaveLength(0);
  });
});