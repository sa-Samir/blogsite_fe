import { api } from './client'
import type { Page, PostCreate, PostRead, PostUpdate, Token, UserCreate, UserRead } from './types'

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
