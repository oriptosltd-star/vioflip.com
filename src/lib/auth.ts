// Session helpers (CONTRACTS.md §3). Auth config lives in
// src/lib/auth-options.ts (Module 4 owns that file).
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { ApiError } from "./validate";

export interface SessionUser {
  id: string;
  role: string;
  email: string;
}

export async function requireUser(): Promise<SessionUser> {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string; email?: string } | undefined;
  if (!session || !user?.id) {
    throw new ApiError(401, "unauthorized", "Sign in required");
  }
  return { id: user.id, role: user.role ?? "both", email: user.email ?? "" };
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new ApiError(403, "forbidden", "Admin access required");
  }
  return user;
}
