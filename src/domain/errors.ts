import { ZodError, type ZodType } from 'zod'

export class ApiError extends Error {
  readonly code: 'forbidden' | 'not_found' | 'validation' | 'conflict'
  readonly details?: unknown

  constructor(message: string, code: ApiError['code'], details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.details = details
  }
}

export function parseInput<T>(schema: ZodType<T>, value: unknown): T {
  try {
    return schema.parse(value)
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ApiError(error.issues[0]?.message ?? 'Check the form and try again', 'validation')
    }
    throw error
  }
}
