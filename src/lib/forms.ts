import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { z } from 'zod'
import { errorMessage, isApiError } from '../api/errors'

// Mirrors the backend's rules. The server stays the authority.
export const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'At least 3 characters')
    .max(50, 'At most 50 characters')
    .regex(/^[A-Za-z0-9_]+$/, 'Only letters, digits and underscores'),
  email: z.email('Enter a valid email address'),
  password: z.string().min(8, 'At least 8 characters').max(128, 'At most 128 characters'),
})
export type RegisterValues = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  username: z.string().min(1, 'Enter your username or email'),
  password: z.string().min(1, 'Enter your password'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const postSchema = z.object({
  title: z.string().trim().min(1, 'Give your post a title').max(200, 'At most 200 characters'),
  content: z.string().refine((s) => s.trim().length > 0, 'Write something first'),
  is_published: z.boolean(),
})
export type PostValues = z.infer<typeof postSchema>

/**
 * Put a server error on the form: 422 details go next to their fields,
 * everything else goes in `root.server` (shown above the submit button).
 */
export function applyServerError<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
) {
  let placed = false
  if (isApiError(err) && err.status === 422) {
    for (const detail of err.details) {
      if (detail.field && (fields as readonly string[]).includes(detail.field)) {
        setError(detail.field as Path<T>, { type: 'server', message: detail.message })
        placed = true
      }
    }
  }
  if (!placed) setError('root.server', { type: 'server', message: errorMessage(err) })
}
