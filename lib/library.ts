import { connectDB } from "@/lib/db";
import type { GameStatus } from "@/lib/gameStatuses";
import SavedGame from "@/models/SavedGame";

export type LibraryGame = {
  id: string;
  rawgId: number;
  title: string;
  coverUrl: string;
  genres: string[];
  status: GameStatus;
  rating: number | null;
  isFavorite: boolean;
};

export async function getLibrary(
  userId: string,
  status: GameStatus | null = null,
): Promise<LibraryGame[]> {
  await connectDB();

  const filter = status ? { user: userId, status } : { user: userId };
  const games = await SavedGame.find(filter).sort({ updatedAt: -1 }).lean();

  return games.map((game) => ({
    id: game._id.toString(),
    rawgId: game.rawgId,
    title: game.title,
    coverUrl: game.coverUrl,
    genres: game.genres,
    status: game.status as GameStatus,
    rating: game.rating ?? null,
    isFavorite: game.isFavorite,
  }));
}

export type LibraryGameDetails = LibraryGame & {
  review: string;
  notes: string;
  hoursPlayed: number;
};

export async function getSavedGame(
  userId: string,
  rawgId: number,
): Promise<LibraryGameDetails | null> {
  await connectDB();

  const game = await SavedGame.findOne({ user: userId, rawgId }).lean();
  if (!game) return null;

  return {
    id: game.rawgId.toString(),
    rawgId: game.rawgId,
    title: game.title,
    coverUrl: game.coverUrl,
    genres: game.genres,
    status: game.status as GameStatus,
    rating: game.rating ?? null,
    isFavorite: game.isFavorite,
    review: game.review,
    notes: game.notes,
    hoursPlayed: game.hoursPlayed,
  };
}
