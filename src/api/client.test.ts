import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, fail, ok, server, token } from '../test/server'
import { api, refreshTokens, storeTokens } from './client'
import { ApiError } from './errors'
import { getAccessToken, getRefreshToken } from './tokenStore'

describe('api client', () => {
  it('returns body.data on success', async () => {
    server.use(http.get(`${API}/thing`, () => ok({ a: 1 })))
    await expect(api('/thing')).resolves.toEqual({ a: 1 })
  })

  it('throws a typed ApiError with details', async () => {
    const details = [{ field: 'title', location: 'body', message: 'Too short' }]
    server.use(http.post(`${API}/thing`, () => fail(422, 'validation_error', 'Request validation failed', details)))
    const err = await api('/thing', { method: 'POST', body: {} }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 422, code: 'validation_error', message: 'Request validation failed', details })
  })

  it('turns a non-JSON server error into internal_error', async () => {
    server.use(http.get(`${API}/thing`, () => new Response('Bad gateway', { status: 502 })))
    await expect(api('/thing')).rejects.toMatchObject({ status: 502, code: 'internal_error' })
  })

  it('sends the bearer token when auth is required', async () => {
    storeTokens(token(1))
    let auth: string | null = null
    server.use(
      http.get(`${API}/me`, ({ request }) => {
        auth = request.headers.get('Authorization')
        return ok(null)
      }),
    )
    await api('/me', { auth: 'required' })
    expect(auth).toBe('Bearer access-1')
  })

  it('refreshes once for concurrent 401s, then retries each request', async () => {
    storeTokens(token(1))
    let refreshCalls = 0
    const refreshBodies: unknown[] = []
    server.use(
      http.get(`${API}/me`, ({ request }) =>
        request.headers.get('Authorization') === 'Bearer access-2' ? ok('ok') : fail(401, 'unauthorized', 'Expired'),
      ),
      http.post(`${API}/auth/refresh`, async ({ request }) => {
        refreshCalls++
        refreshBodies.push(await request.json())
        await new Promise((r) => setTimeout(r, 20))
        return ok(token(2))
      }),
    )

    const results = await Promise.all([
      api('/me', { auth: 'required' }),
      api('/me', { auth: 'required' }),
      api('/me', { auth: 'required' }),
    ])

    expect(results).toEqual(['ok', 'ok', 'ok'])
    expect(refreshCalls).toBe(1)
    expect(refreshBodies).toEqual([{ refresh_token: 'refresh-1' }])
    expect(getAccessToken()).toBe('access-2')
    expect(getRefreshToken()).toBe('refresh-2')
  })

  it('clears the session when refresh is rejected', async () => {
    storeTokens(token(1))
    server.use(
      http.get(`${API}/me`, () => fail(401, 'unauthorized', 'Expired')),
      http.post(`${API}/auth/refresh`, () => fail(401, 'unauthorized', 'Invalid or expired refresh token')),
    )
    await expect(api('/me', { auth: 'required' })).rejects.toMatchObject({ status: 401 })
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })

  it('keeps tokens when refresh fails because the network is down', async () => {
    storeTokens(token(1))
    server.use(http.post(`${API}/auth/refresh`, () => Response.error()))
    await expect(refreshTokens()).rejects.toMatchObject({ code: 'network_error' })
    expect(getRefreshToken()).toBe('refresh-1')
  })

  it('refreshes before the first call when only a refresh token is stored (page reload)', async () => {
    localStorage.setItem('blog.refreshToken', 'refresh-1')
    server.use(
      http.post(`${API}/auth/refresh`, () => ok(token(2))),
      http.get(`${API}/me`, ({ request }) =>
        request.headers.get('Authorization') === 'Bearer access-2' ? ok('me') : fail(401, 'unauthorized', 'No'),
      ),
    )
    await expect(api('/me', { auth: 'required' })).resolves.toBe('me')
  })

  it('never sends a token on auth: none requests', async () => {
    storeTokens(token(1))
    let auth: string | null = 'unset'
    server.use(
      http.post(`${API}/auth/login`, ({ request }) => {
        auth = request.headers.get('Authorization')
        return fail(401, 'unauthorized', 'Incorrect username or password')
      }),
    )
    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 401 })
    expect(auth).toBeNull()
  })
})
