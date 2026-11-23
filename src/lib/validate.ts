// Shared API helpers: Zod validation, pagination, error shape.
// Error shape (CONTRACTS.md §0): { "error": { "code": "string", "message": "string" } }
// List shape: { "data": [...], "page": number, "limit": number, "total": number }
import { NextResponse } from "next/server";
import { z } from "zod";

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function apiError(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function paginated<T>(data: T[], page: number, limit: number, total: number) {
  return NextResponse.json({ data, page, limit, total });
}

/** Convert a thrown error (ApiError / ZodError / unknown) to an error response. */
export function toErrorResponse(err: unknown) {
  if (err instanceof ApiError) {
    return apiError(err.code, err.message, err.status);
  }
  if (err instanceof z.ZodError) {
    const first = err.issues[0];
    return apiError(
      "validation_error",
      first ? `${first.path.join(".")}: ${first.message}` : "Invalid input",
      422,
    );
  }
  console.error(err);
  return apiError("internal_error", "Internal server error", 500);
}

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function parsePagination(searchParams: URLSearchParams) {
  const parsed = paginationSchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) {
    throw new ApiError(400, "invalid_pagination", "Invalid page or limit");
  }
  return parsed.data;
}

export const uuidSchema = z.string().uuid("Invalid id");

export function parseIdParam(id: string) {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    throw new ApiError(400, "invalid_id", "Invalid id");
  }
  return parsed.data;
}

/** Parse + validate a JSON request body against a Zod schema. */
export async function parseBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Request body must be valid JSON");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new ApiError(
      422,
      "validation_error",
      first ? `${first.path.join(".")}: ${first.message}` : "Invalid input",
    );
  }
  return parsed.data;
}
