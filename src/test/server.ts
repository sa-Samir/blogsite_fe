import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { API_BASE } from '../api/client'
import type { CommentRead, PostRead, UserRead } from '../api/types'

// Follows VITE_API_BASE_URL, resolved against jsdom's origin.
export const API = new URL(API_BASE, window.location.origin).href.replace(/\/$/, '')

export const alice: UserRead = {
  id: '11111111-1111-1111-1111-111111111111',
  username: 'alice',
  email: 'alice@example.com',
  is_verified: true,
  created_at: '2026-11-01T10:00:00',
}

export function makePost(overrides: Partial<PostRead> = {}): PostRead {
  return {
    id: '22222222-2222-2222-2222-222222222222',
    slug: 'hello-world',
    title: 'Hello world',
    content: 'First line\nSecond line',
    is_published: true,
    created_at: '2026-12-01T08:00:00',
    updated_at: '2026-12-01T08:00:00',
    author: { id: alice.id, username: alice.username },
    comment_count: 0,
    ...overrides,
  }
}

export const bob = { id: '33333333-3333-3333-3333-333333333333', username: 'bob' }

let commentSeq = 0
export function makeComment(overrides: Partial<CommentRead> = {}): CommentRead {
  commentSeq++
  return {
    id: `c0000000-0000-0000-0000-${String(commentSeq).padStart(12, '0')}`,
    post_id: makePost().id,
    parent_id: null,
    content: `Comment ${commentSeq}`,
    author: bob,
    created_at: '2026-12-02T09:00:00',
    edited: false,
    deleted: false,
    reply_count: 0,
    ...overrides,
  }
}

export const ok = <T,>(data: T, status = 200) => HttpResponse.json({ message: 'OK', data }, { status })

export const fail = (status: number, code: string, message: string, details: unknown[] = []) =>
  HttpResponse.json({ message, error: { code, details } }, { status })

export const token = (n = 1) => ({
  access_token: `access-${n}`,
  refresh_token: `refresh-${n}`,
  token_type: 'bearer',
  expires_in: 1800,
})

/** Default handlers: an empty public feed. Tests add their own with server.use(). */
export const server = setupServer(
  http.get(`${API}/posts`, () => ok({ items: [], total: 0, skip: 0, limit: 10 })),
)
