import { getGameDetails, RawgError } from "@/lib/rawg";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/games/[rawgId]">,
) {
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

  try {
    const game = await getGameDetails(id);
    return Response.json({ game });
  } catch (error) {
    if (error instanceof RawgError && error.status === 404) {
      return Response.json({ error: "Game not found" }, { status: 404 });
    }

    console.error(error);
    return Response.json(
      { error: "Game details aren't available right now" },
      {
        status: 502,
      },
    );
  }
}
