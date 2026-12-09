import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { getGameDetails, RawgError } from "@/lib/rawg";
import { isGameStatus } from "@/lib/gameStatuses";
import SavedGame from "@/models/SavedGame";
import { getLibrary } from "@/lib/library";

export async function GET(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return Response.json({ error: "Log in to see your library" }, { status: 401 });
  }

  const status = new URL(request.url).searchParams.get("status");
  if (status !== null && !isGameStatus(status)) {
    return Response.json({ error: "Status is not valid" }, { status: 400 });
  }

  const games = await getLibrary(userId, status);
  return Response.json({ games });
}

type SaveGameBody = {
  rawgId?: unknown;
  status?: unknown;
};

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return Response.json({ error: "Log in to save games" }, { status: 401 });
  }

  const body: SaveGameBody = await request.json().catch(() => null);
  const rawgId = body?.rawgId;
  const status = body?.status ?? "Want to Play";

  if (typeof rawgId !== "number" || !Number.isInteger(rawgId) || rawgId < 1) {
    return Response.json(
      { error: "rawgId must be a positive whole number" },
      {
        status: 400,
      },
    );
  }

  if (!isGameStatus(status)) {
    return Response.json({ error: "Status is not valid" }, { status: 400 });
  }

  await connectDB();

  const existing = await SavedGame.findOne({ user: userId, rawgId });
  if (existing) {
    return Response.json(
      { error: "This game is already in your library" },
      { status: 409 },
    );
  }

  let game;
  try {
    game = await getGameDetails(rawgId);
  } catch (error) {
    if (error instanceof RawgError && error.status === 404) {
      return Response.json({ error: "Game not found" }, { status: 404 });
    }
    console.error(error);
    return Response.json(
      { error: "Couldn't look up this game right now" },
      { status: 502 },
    );
  }

  const now = new Date();

  try {
    const savedGame = await SavedGame.create({
      user: userId,
      rawgId,
      title: game.title,
      coverUrl: game.coverUrl,
      genres: game.genres,
      platforms: game.platforms,
      status,
      startedAt: status === "Playing" ? now : null,
      completedAt: status === "Completed" ? now : null,
    });

    return Response.json({ savedGame }, { status: 201 });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      return Response.json(
        { error: "This game is already in your library" },
        { status: 409 },
      );
    }
    throw error;
  }
}
