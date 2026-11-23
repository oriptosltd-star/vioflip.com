// Session helper for Module 1 pages.
// Module 4 owns src/lib/auth-options.ts (NextAuth config). Until it lands,
// the dynamic import below fails and this returns null (signed-out state),
// which pages handle with empty states / sign-in prompts.
// The specifier is a variable on purpose: a static import would fail
// `tsc` while auth-options.ts does not exist yet.
export interface SessionUser {
  id: string;
  role: string;
  email: string;
  name?: string | null;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const specifier = "./auth-options";
    const mod = (await import(specifier)) as { authOptions?: unknown };
    if (!mod || !mod.authOptions) return null;
    const { getServerSession } = await import("next-auth");
    const session = (await getServerSession(mod.authOptions as never)) as {
      user?: {
        id?: string;
        role?: string;
        email?: string | null;
        name?: string | null;
      };
    } | null;
    const u = session?.user;
    if (!u?.id) return null;
    return {
      id: u.id,
      role: u.role ?? "both",
      email: u.email ?? "",
      name: u.name ?? null,
    };
  } catch {
    return null;
  }
}
