import { connectDB } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { parseLibraryUpdate } from "@/lib/libraryUpdates";
import SavedGame from "@/models/SavedGame";

function parseRawgId(rawgId: string) {
  const id = Number(rawgId);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/library/[rawgId]">,
) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return Response.json({ error: "Not logged in" }, { status: 401 });
  }

  const id = parseRawgId((await ctx.params).rawgId);
  if (id === null) {
    return Response.json(
      { error: "Game ID must be a positive whole number" },
      { status: 400 },
    );
  }

  await connectDB();
  const savedGame = await SavedGame.findOne({ user: userId, rawgId: id });

  return Response.json({ savedGame });
}

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/library/[rawgId]">,
) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return Response.json({ error: "Not logged in" }, { status: 401 });
  }

  const id = parseRawgId((await ctx.params).rawgId);
  if (id === null) {
    return Response.json(
      { error: "Game ID must be a positive whole number" },
      { status: 400 },
    );
  }

  const body = await request.json().catch(() => null);
  const result = parseLibraryUpdate(body);
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  const { updates } = result;

  await connectDB();
  const savedGame = await SavedGame.findOne({ user: userId, rawgId: id });
  if (!savedGame) {
    return Response.json(
      { error: "This game isn't in your library" },
      { status: 404 },
    );
  }

  if (updates.status && updates.status !== savedGame.status) {
    const now = new Date();
    if (updates.status === "Playing" || updates.status === "Completed") {
      savedGame.startedAt ??= now;
    }
    savedGame.completedAt = updates.status === "Completed" ? now : null;
  }

  savedGame.set(updates);
  await savedGame.save();

  return Response.json({ savedGame });
}

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/library/[rawgId]">,
) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return Response.json({ error: "Not logged in" }, { status: 401 });
  }

  const id = parseRawgId((await ctx.params).rawgId);
  if (id === null) {
    return Response.json(
      { error: "Game ID must be a positive whole number" },
      { status: 400 },
    );
  }

  await connectDB();
  const result = await SavedGame.deleteOne({ user: userId, rawgId: id });
  if (result.deletedCount === 0) {
    return Response.json(
      { error: "This game isn't in your library" },
      { status: 404 },
    );
  }

  return new Response(null, { status: 204 });
}
