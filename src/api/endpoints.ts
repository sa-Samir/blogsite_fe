import { api } from './client'
import type {
  CommentCreate,
  CommentRead,
  Page,
  PostCreate,
  PostRead,
  PostUpdate,
  Token,
  UserCreate,
  UserRead,
} from './types'

export type PageParams = { skip?: number; limit?: number }

export const authApi = {
  register: (body: UserCreate) => api<UserRead>('/auth/register', { method: 'POST', body }),
  login: (username: string, password: string) =>
    api<Token>('/auth/login', { method: 'POST', body: { username, password } }),
  logout: (refreshToken: string) =>
    api<null>('/auth/logout', { method: 'POST', body: { refresh_token: refreshToken } }),
  logoutAll: () => api<null>('/auth/logout-all', { method: 'POST', auth: 'required' }),
  verifyEmail: (token: string) => api<null>('/auth/verify-email', { query: { token } }),
  resendVerification: () => api<null>('/auth/resend-verification', { method: 'POST', auth: 'required' }),
}

export const usersApi = {
  me: (signal?: AbortSignal) => api<UserRead>('/users/me', { auth: 'required', signal }),
  myPosts: ({ skip, limit }: PageParams, signal?: AbortSignal) =>
    api<Page<PostRead>>('/users/me/posts', { auth: 'required', query: { skip, limit }, signal }),
}

export const postsApi = {
  list: ({ skip, limit, author }: PageParams & { author?: string }, signal?: AbortSignal) =>
    api<Page<PostRead>>('/posts', { query: { skip, limit, author }, signal }),
  // Optional auth: authors can see their own drafts.
  get: (slug: string, signal?: AbortSignal) =>
    api<PostRead>(`/posts/${encodeURIComponent(slug)}`, { auth: 'optional', signal }),
  create: (body: PostCreate) => api<PostRead>('/posts', { method: 'POST', body, auth: 'required' }),
  update: (id: string, body: PostUpdate) =>
    api<PostRead>(`/posts/${id}`, { method: 'PATCH', body, auth: 'required' }),
  remove: (id: string) => api<null>(`/posts/${id}`, { method: 'DELETE', auth: 'required' }),
}

export const commentsApi = {
  /** Top-level comments on a published post, oldest first. */
  list: (postId: string, { skip, limit }: PageParams, signal?: AbortSignal) =>
    api<Page<CommentRead>>(`/posts/${postId}/comments`, { query: { skip, limit }, signal }),
  /** Replies to one top-level comment, oldest first. */
  replies: (commentId: string, { skip, limit }: PageParams, signal?: AbortSignal) =>
    api<Page<CommentRead>>(`/comments/${commentId}/replies`, { query: { skip, limit }, signal }),
  /** Needs a verified email. A parent_id that is itself a reply is attached to its top-level comment. */
  create: (postId: string, body: CommentCreate) =>
    api<CommentRead>(`/posts/${postId}/comments`, { method: 'POST', body, auth: 'required' }),
  update: (commentId: string, content: string) =>
    api<CommentRead>(`/comments/${commentId}`, { method: 'PATCH', body: { content }, auth: 'required' }),
  /** Allowed for the comment's author and the post's author. */
  remove: (commentId: string) => api<null>(`/comments/${commentId}`, { method: 'DELETE', auth: 'required' }),
}
