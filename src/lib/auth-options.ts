// NextAuth v4 config for Vio Flip. Owned by Module 4.
// Providers: Google OAuth (env-gated — only registered when
// GOOGLE_CLIENT_ID/SECRET are set) + Credentials (email + password, bcryptjs
// compare against User.passwordHash — field added by Module 2 schema, so
// accessed via (user as any) casts per CONTRACTS §5).
// Sessions are JWT; callbacks put user id + role on token and session.
// Sign-in page: /auth/signin (Module 1 UI).

import bcrypt from "bcryptjs";
import NextAuth, { type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "./prisma";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
  }
}

const providers: NonNullable<NextAuthOptions["providers"]> = [];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  );
}

providers.push(
  CredentialsProvider({
    name: "Email",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) return null;
      const user = await prisma.user.findUnique({
        where: { email: credentials.email.toLowerCase().trim() },
      });
      if (!user) return null;
      // passwordHash added by Module 2 schema.
      const hash = (user as any).passwordHash as string | null | undefined;
      if (!hash) return null; // OAuth-only account, no password set
      const ok = await bcrypt.compare(credentials.password, hash);
      if (!ok) return null;
      return {
        id: user.id,
        email: user.email,
        name: user.username,
        // role added by Module 2 schema.
        role: (user as any).role as string,
      } as any;
    },
  }),
);

/** Derive a unique username from an email local part. */
async function uniqueUsername(base: string): Promise<string> {
  const clean =
    base
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 20) || "user";
  let candidate = clean;
  for (let i = 0; i < 10; i++) {
    const existing = await prisma.user.findUnique({
      where: { username: candidate },
    });
    if (!existing) return candidate;
    candidate = `${clean}${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return `${clean}${Date.now().toString(36)}`;
}

export const authOptions: NextAuthOptions = {
  providers,
  session: { strategy: "jwt" },
  pages: { signIn: "/auth/signin" },
  callbacks: {
    async signIn({ user, account }) {
      // Google OAuth: create the user on first sign-in.
      if (account?.provider === "google" && user.email) {
        const existing = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
        });
        if (!existing) {
          const username = await uniqueUsername(
            user.email.split("@")[0] ?? "user",
          );
          await prisma.user.create({
            data: {
              username,
              email: user.email.toLowerCase(),
              // googleSub added by Module 2 schema.
              googleSub: account.providerAccountId,
              avatarUrl: user.image ?? undefined,
              emailVerified: true,
            } as any,
          });
        } else if (!(existing as any).googleSub) {
          await prisma.user.update({
            where: { id: existing.id },
            data: { googleSub: account.providerAccountId } as any,
          });
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role ?? "both";
      } else if (token.id && !token.role) {
        // Refresh role from DB on later requests (cheap, keeps role fresh).
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true } as any,
        });
        if (dbUser) token.role = (dbUser as any).role as string;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? "";
        session.user.role = (token.role as string) ?? "both";
      }
      return session;
    },
  },
};

export default NextAuth(authOptions);
