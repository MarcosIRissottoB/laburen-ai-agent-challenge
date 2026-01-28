import { ZodSchema } from "zod";
import { Errors } from "./mcpErrors";

export function parseArgs<T>(schema: ZodSchema<T>, args: unknown): T {
  const result = schema.safeParse(args);

  if (!result.success) {
    throw Errors.INVALID_ARGUMENTS(result.error.flatten());
  }

  return result.data;
}
