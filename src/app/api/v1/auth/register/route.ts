// POST /api/v1/auth/register — email/password signup (used by the signup
// page, Module 1). Plain API route, NOT under /api/auth/ (NextAuth owns
// that). Creates the user with a bcrypt-hashed password (min 8 chars).
// Sign-in itself goes through the NextAuth Credentials provider
// (src/lib/auth-options.ts), which compares against User.passwordHash.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../../../../../lib/prisma";

function err(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

const RegisterSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username may only contain letters, numbers, _ . -"),
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return err(
      "invalid_body",
      parsed.error.issues[0]?.message ?? "Invalid body",
      400,
    );
  }
  const { username, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: normalizedEmail }, { username }] },
  });
  if (existing) {
    const conflict =
      (existing as any).email === normalizedEmail
        ? "Email already registered"
        : "Username already taken";
    return err("conflict", conflict, 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      username,
      email: normalizedEmail,
      // passwordHash added by Module 2 schema.
      passwordHash,
      role: "both",
    } as any,
  });

  return NextResponse.json(
    { id: user.id, username: user.username, email: user.email },
    { status: 201 },
  );
}
