import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { isCurrentUserAdmin } from "@/lib/admin";
import { getCurrentUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import SavedGame from "@/models/SavedGame";

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/reviews/[id]">,
) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ error: "Admins only" }, { status: 403 });
  }

  const { id } = await ctx.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.hidden !== "boolean") {
    return NextResponse.json(
      { error: "hidden must be true or false" },
      { status: 400 },
    );
  }

  await connectDB();
  const savedGame = await SavedGame.findByIdAndUpdate(
    id,
    { reviewHidden: body.hidden },
    { new: true },
  );

  if (!savedGame) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: String(savedGame._id),
    reviewHidden: savedGame.reviewHidden,
  });
}