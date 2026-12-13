import { getCurrentUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

// Reads the role from the database on every check instead of trusting the
// login cookie, so removing someone's admin role takes effect right away.
export async function isCurrentUserAdmin() {
  const userId = await getCurrentUserId();
  if (!userId) return false;

  await connectDB();
  const user = await User.findById(userId).select("role").lean();
  return user?.role === "admin";
}