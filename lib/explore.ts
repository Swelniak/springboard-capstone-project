import { connectDB } from "@/lib/db";
import SavedGame from "@/models/SavedGame";

// A game needs at least this many ratings to appear in Top rated,
// so one person's 5★ can't put a game at the top.
export const MIN_RATINGS = 2;

export type PopularGame = {
  rawgId: number;
  title: string;
  coverUrl: string;
  saves: number;
};

export type TopRatedGame = {
  rawgId: number;
  title: string;
  coverUrl: string;
  averageRating: number;
  ratings: number;
};

export type RecentReview = {
  id: string;
  rawgId: number;
  title: string;
  coverUrl: string;
  username: string;
  rating: number | null;
  review: string;
};

export async function getMostSaved(limit = 8): Promise<PopularGame[]> {
  await connectDB();

  const rows = await SavedGame.aggregate<{
    _id: number;
    title: string;
    coverUrl: string;
    saves: number;
  }>([
    {
      $group: {
        _id: "$rawgId",
        title: { $first: "$title" },
        coverUrl: { $first: "$coverUrl" },
        saves: { $sum: 1 },
      },
    },
    { $sort: { saves: -1, title: 1 } },
    { $limit: limit },
  ]);

  return rows.map((row) => ({
    rawgId: row._id,
    title: row.title,
    coverUrl: row.coverUrl,
    saves: row.saves,
  }));
}

export async function getTopRated(limit = 8): Promise<TopRatedGame[]> {
  await connectDB();

  const rows = await SavedGame.aggregate<{
    _id: number;
    title: string;
    coverUrl: string;
    averageRating: number;
    ratings: number;
  }>([
    { $match: { rating: { $ne: null } } },
    {
      $group: {
        _id: "$rawgId",
        title: { $first: "$title" },
        coverUrl: { $first: "$coverUrl" },
        averageRating: { $avg: "$rating" },
        ratings: { $sum: 1 },
      },
    },
    { $match: { ratings: { $gte: MIN_RATINGS } } },
    { $sort: { averageRating: -1, ratings: -1, title: 1 } },
    { $limit: limit },
  ]);

  return rows.map((row) => ({
    rawgId: row._id,
    title: row.title,
    coverUrl: row.coverUrl,
    averageRating: Math.round(row.averageRating * 10) / 10,
    ratings: row.ratings,
  }));
}

export async function getRecentReviews(limit = 10): Promise<RecentReview[]> {
  await connectDB();

  const rows = await SavedGame.aggregate<{
    _id: unknown;
    rawgId: number;
    title: string;
    coverUrl: string;
    rating: number | null;
    review: string;
    author: { username: string };
  }>([
    { $match: { review: { $ne: "" }, reviewHidden: { $ne: true } } },
    { $sort: { updatedAt: -1 } },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        // Only bring back the two fields we need, never the password hash.
        pipeline: [{ $project: { username: 1, isPublic: 1 } }],
        as: "author",
      },
    },
    { $unwind: "$author" },
    { $match: { "author.isPublic": true } },
    { $limit: limit },
  ]);

  return rows.map((row) => ({
    id: String(row._id),
    rawgId: row.rawgId,
    title: row.title,
    coverUrl: row.coverUrl,
    username: row.author.username,
    rating: row.rating,
    review: row.review,
  }));
}