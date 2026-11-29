import { searchGames } from "@/lib/rawg";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const page = Number(searchParams.get("page") ?? "1");

  if (!query) {
    return Response.json({ error: "Search term is required" }, { status: 400 });
  }

  if (!Number.isInteger(page) || page < 1) {
    return Response.json(
      { error: "Page must be a whole number of 1 or more" },
      {
        status: 400,
      },
    );
  }

  try {
    const results = await searchGames(query, page);
    return Response.json(results);
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Game search isn't available right now" },
      {
        status: 502,
      },
    );
  }
}
