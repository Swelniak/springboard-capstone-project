const RAWG_BASE_URL = "https://api.rawg.io/api";

export type GameSummary = {
  rawgId: number;
  title: string;
  coverUrl: string;
  released: string | null;
  genres: string[];
  platforms: string[];
};

type RawgGame = {
  id: number;
  name: string;
  background_image: string | null;
  released: string | null;
  genres?: { name: string }[];
  platforms?: { platform: { name: string } }[] | null;
};

type RawgGameDetails = RawgGame & {
  description_raw: string;
  metacritic: number | null;
  playtime: number;
  website: string;
  developers?: { name: string }[];
  publishers?: { name: string }[];
  esrb_rating: { name: string } | null;
};

export type GameDetails = GameSummary & {
  description: string;
  metacritic: number | null;
  averagePlaytime: number;
  website: string;
  developers: string[];
  publishers: string[];
  esrbRating: string | null;
};

export class RawgError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type RawgSearchResponse = {
  count: number;
  next: string | null;
  results: RawgGame[];
};

async function rawgFetch<T>(
  path: string,
  params: Record<string, string> = {},
): Promise<T> {
  const apiKey = process.env.RAWG_API_KEY;
  if (!apiKey) throw new Error("Missing RAWG_API_KEY in .env.local");

  const url = new URL(RAWG_BASE_URL + path);
  url.searchParams.set("key", apiKey);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new RawgError(
      `RAWG request to ${path} failed with status ${response.status}`,
      response.status,
    );
  }

  return response.json() as Promise<T>;
}

function toGameSummary(game: RawgGame): GameSummary {
  return {
    rawgId: game.id,
    title: game.name,
    coverUrl: game.background_image ?? "",
    released: game.released,
    genres: game.genres?.map((genre) => genre.name) ?? [],
    platforms: game.platforms?.map((entry) => entry.platform.name) ?? [],
  };
}

export async function searchGames(query: string, page = 1) {
  const data = await rawgFetch<RawgSearchResponse>("/games", {
    search: query,
    page: String(page),
    page_size: "20",
  });

  return {
    games: data.results.map(toGameSummary),
    total: data.count,
    hasMore: data.next !== null,
  };
}

export async function getGameDetails(rawgId: number): Promise<GameDetails> {
  const game = await rawgFetch<RawgGameDetails>(`/games/${rawgId}`);

  return {
    ...toGameSummary(game),
    description: game.description_raw ?? "",
    metacritic: game.metacritic,
    averagePlaytime: game.playtime ?? 0,
    website: game.website ?? "",
    developers: game.developers?.map((developer) => developer.name) ?? [],
    publishers: game.publishers?.map((publisher) => publisher.name) ?? [],
    esrbRating: game.esrb_rating?.name ?? null,
  };
}
