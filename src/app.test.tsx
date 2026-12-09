import type { PostRead } from './api/types'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { storeTokens } from './api/client'
import { renderApp } from './test/render'
import { alice, API, fail, makePost, ok, server, token } from './test/server'

function loggedInAs(user = alice) {
  storeTokens(token(1))
  server.use(http.get(`${API}/users/me`, () => ok(user)))
}

describe('home page', () => {
  it('lists published posts with pagination', async () => {
    server.use(
      http.get(`${API}/posts`, ({ request }) => {
        const skip = Number(new URL(request.url).searchParams.get('skip'))
        return ok({ items: [makePost({ title: `Post at ${skip}` })], total: 25, skip, limit: 10 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/')
    expect(await screen.findByRole('link', { name: 'Post at 0' })).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: /older/i }))
    expect(await screen.findByRole('link', { name: 'Post at 10' })).toBeInTheDocument()
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument()
  })

  it('shows comment counts, and hides them when an older API leaves them out', async () => {
    const legacy = makePost({ id: 'legacy', slug: 'legacy', title: 'Legacy post' }) as Partial<PostRead>
    delete legacy.comment_count
    server.use(
      http.get(`${API}/posts`, () =>
        ok({ items: [makePost({ title: 'Quiet post' }), legacy], total: 2, skip: 0, limit: 10 }),
      ),
    )
    renderApp('/')
    expect(await screen.findByRole('link', { name: 'Legacy post' })).toBeInTheDocument()
    expect(screen.getByText('0 comments')).toBeInTheDocument()
    expect(screen.queryByText(/undefined/)).not.toBeInTheDocument()
  })

  it('shows an empty state', async () => {
    renderApp('/')
    expect(await screen.findByText('No posts yet')).toBeInTheDocument()
  })
})

describe('post page', () => {
  it('renders content as plain text, never HTML', async () => {
    server.use(http.get(`${API}/posts/xss`, () => ok(makePost({ slug: 'xss', content: '<img src=x onerror=alert(1)>' }))))
    const { container } = renderApp('/posts/xss')
    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('shows the draft banner and author actions to the author', async () => {
    loggedInAs()
    let auth: string | null = null
    server.use(
      http.get(`${API}/posts/my-draft`, ({ request }) => {
        auth = request.headers.get('Authorization')
        return ok(makePost({ slug: 'my-draft', is_published: false }))
      }),
    )
    renderApp('/posts/my-draft')
    expect(await screen.findByText(/only you can see this post/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument()
    expect(auth).toBe('Bearer access-1')
  })

  it('shows not found for a 404', async () => {
    server.use(http.get(`${API}/posts/nope`, () => fail(404, 'not_found', 'Post not found')))
    renderApp('/posts/nope')
    expect(await screen.findByRole('heading', { name: "This post doesn't exist" })).toBeInTheDocument()
  })
})

describe('auth', () => {
  it('redirects to login from a protected page and returns after login', async () => {
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        const body = (await request.json()) as { username: string; password: string }
        return body.password === 'secret123' ? ok(token(1)) : fail(401, 'unauthorized', 'Incorrect username or password')
      }),
      http.get(`${API}/users/me`, () => ok(alice)),
      http.get(`${API}/users/me/posts`, () => ok({ items: [], total: 0, skip: 0, limit: 10 })),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/dashboard')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?next=%2Fdashboard')

    await user.type(screen.getByLabelText('Username or email'), 'alice')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Incorrect username or password')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Password'))
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: 'My posts' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(screen.getByRole('link', { name: 'alice' })).toBeInTheDocument()
  })

  it('shows client-side validation before calling the API', async () => {
    const user = userEvent.setup()
    renderApp('/register')
    await user.type(await screen.findByLabelText('Username'), 'a!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('At least 3 characters')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
  })

  it('maps server 422 details onto the matching fields', async () => {
    server.use(
      http.post(`${API}/auth/register`, () =>
        fail(422, 'validation_error', 'Request validation failed', [
          { field: 'email', location: 'body', message: 'value is not a valid email address' },
        ]),
      ),
    )
    const user = userEvent.setup()
    renderApp('/register')
    await user.type(await screen.findByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    const email = screen.getByLabelText('Email')
    await waitFor(() => expect(email).toHaveAccessibleDescription('value is not a valid email address'))
  })

  it('shows a 409 above the form', async () => {
    server.use(http.post(`${API}/auth/register`, () => fail(409, 'conflict', 'Username or email is already registered')))
    const user = userEvent.setup()
    renderApp('/register')
    await user.type(await screen.findByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Username or email is already registered')
  })

  it('shows the verify banner for unverified users', async () => {
    loggedInAs({ ...alice, is_verified: false })
    renderApp('/')
    expect(await screen.findByText(/please confirm your email address/i)).toBeInTheDocument()
  })

  it('logs out: calls the API with the refresh token and forgets the session', async () => {
    loggedInAs()
    let body: unknown
    server.use(
      http.post(`${API}/auth/logout`, async ({ request }) => {
        body = await request.json()
        return ok(null)
      }),
    )
    const user = userEvent.setup()
    renderApp('/')
    await user.click(await screen.findByRole('button', { name: 'Log out' }))
    expect(await within(screen.getByRole('banner')).findByRole('link', { name: 'Log in' })).toBeInTheDocument()
    expect(body).toEqual({ refresh_token: 'refresh-1' })
    expect(localStorage.getItem('blog.refreshToken')).toBeNull()
  })
})

describe('verify email page', () => {
  it('confirms a valid token', async () => {
    server.use(http.get(`${API}/auth/verify-email`, () => ok(null)))
    renderApp('/verify-email?token=abc')
    expect(await screen.findByText(/your email address is confirmed/i)).toBeInTheDocument()
  })

  it('explains an invalid token', async () => {
    server.use(
      http.get(`${API}/auth/verify-email`, () => fail(400, 'bad_request', 'This verification link is invalid or has expired')),
    )
    renderApp('/verify-email?token=bad')
    expect(await screen.findByText('This verification link is invalid or has expired')).toBeInTheDocument()
  })
})

describe('writing', () => {
  it('creates a post and goes to it', async () => {
    loggedInAs()
    let sent: unknown
    server.use(
      http.post(`${API}/posts`, async ({ request }) => {
        sent = await request.json()
        return ok(makePost({ slug: 'my-new-post', title: 'My new post', is_published: false }), 201)
      }),
      http.get(`${API}/posts/my-new-post`, () => ok(makePost({ slug: 'my-new-post', title: 'My new post', is_published: false }))),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/new')
    await user.type(await screen.findByLabelText('Title'), '  My new post ')
    await user.type(screen.getByLabelText('Content'), 'Body text')
    await user.click(screen.getByRole('button', { name: 'Save post' }))

    expect(await screen.findByRole('heading', { name: 'My new post' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/posts/my-new-post')
    expect(sent).toEqual({ title: 'My new post', content: 'Body text', is_published: false })
  })

  it('edits only the changed fields and follows the new slug', async () => {
    loggedInAs()
    const post = makePost({ slug: 'old-title', title: 'Old title', is_published: false })
    let patch: unknown
    server.use(
      http.get(`${API}/users/me/posts`, () => ok({ items: [post], total: 1, skip: 0, limit: 100 })),
      http.patch(`${API}/posts/${post.id}`, async ({ request }) => {
        patch = await request.json()
        return ok({ ...post, title: 'New title', slug: 'new-title' })
      }),
      http.get(`${API}/posts/new-title`, () => ok({ ...post, title: 'New title', slug: 'new-title' })),
    )
    const user = userEvent.setup()
    const { router } = renderApp(`/posts/${post.id}/edit`)
    const title = await screen.findByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'New title')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('heading', { name: 'New title' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/posts/new-title')
    expect(patch).toEqual({ title: 'New title' })
  })

  it('asks before discarding unsaved changes', async () => {
    loggedInAs()
    const user = userEvent.setup()
    const { router } = renderApp('/new')
    await user.type(await screen.findByLabelText('Title'), 'Half-written')
    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Blog home' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Discard your changes?')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(router.state.location.pathname).toBe('/new')
  })

  it('deletes from the dashboard after confirmation', async () => {
    loggedInAs()
    let items = [makePost({ title: 'Doomed' })]
    server.use(
      http.get(`${API}/users/me/posts`, () => ok({ items, total: items.length, skip: 0, limit: 10 })),
      http.delete(`${API}/posts/:id`, () => {
        items = []
        return ok(null)
      }),
    )
    const user = userEvent.setup()
    renderApp('/dashboard')
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText("You haven't written anything yet")).toBeInTheDocument()
  })
})
