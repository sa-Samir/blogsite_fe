// Friendly names for the generated OpenAPI types (src/api/schema.d.ts).
// Regenerate the schema with `npm run gen:api` while the backend is running.
import type { components } from './schema'

type Schemas = components['schemas']

export type UserRead = Schemas['UserRead']
export type AuthorRead = Schemas['AuthorRead']
export type PostRead = Schemas['PostRead']
export type PostCreate = Schemas['PostCreate']
export type PostUpdate = Schemas['PostUpdate']
export type Token = Schemas['Token']
export type UserCreate = Schemas['UserCreate']
export type LoginRequest = Schemas['LoginRequest']
export type CommentRead = Schemas['CommentRead']
export type CommentCreate = Schemas['CommentCreate']
export type CommentUpdate = Schemas['CommentUpdate']

export type Page<T> = { items: T[]; total: number; skip: number; limit: number }

export type ErrorDetail = {
  field: string | null
  location: string | null
  message: string
}
