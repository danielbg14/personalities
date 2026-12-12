import { NextResponse } from 'next/server';
import type { ZodTypeAny, z } from 'zod';

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

export async function parseBody<S extends ZodTypeAny>(request: Request, schema: S): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    raw = {};
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ApiError(result.error.issues[0]?.message ?? 'Невалидни данни', 400);
  }
  return result.data;
}

export function handle<A extends unknown[]>(
  fn: (...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof ApiError) return error(e.message, e.status);
      if (typeof e === 'object' && e !== null && 'digest' in e) throw e;
      console.error(e);
      return error('Възникна вътрешна грешка', 500);
    }
  };
}
