import { connectDB } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import SavedGame from "@/models/SavedGame";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/library/[rawgId]">,
) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return Response.json({ error: "Not logged in" }, { status: 401 });
  }

  const { rawgId } = await ctx.params;
  const id = Number(rawgId);
  if (!Number.isInteger(id) || id < 1) {
    return Response.json(
      { error: "Game ID must be a positive whole number" },
      {
        status: 400,
      },
    );
  }

  await connectDB();
  const savedGame = await SavedGame.findOne({ user: userId, rawgId: id });

  return Response.json({ savedGame });
}
