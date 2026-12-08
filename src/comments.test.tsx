import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { storeTokens } from './api/client'
import type { CommentRead, UserRead } from './api/types'
import { renderApp } from './test/render'
import { alice, API, bob, fail, makeComment, makePost, ok, server, token } from './test/server'

const post = makePost({ comment_count: 0 })
const carol: UserRead = { ...alice, id: '44444444-4444-4444-4444-444444444444', username: 'carol', email: 'carol@example.com' }

/**
 * A small in-memory comments API: list, replies, create, edit, delete,
 * following the backend's rules (replies one level deep, soft delete when a
 * comment has replies).
 */
function fakeCommentsApi(initial: CommentRead[] = [], me: UserRead | null = null) {
  const all = [...initial]
  const calls: { method: string; path: string; body?: unknown }[] = []
  const page = (items: CommentRead[], url: URL) => {
    const skip = Number(url.searchParams.get('skip') ?? 0)
    const limit = Number(url.searchParams.get('limit') ?? 10)
    return ok({ items: items.slice(skip, skip + limit), total: items.length, skip, limit })
  }
  const withCounts = (c: CommentRead) => ({ ...c, reply_count: all.filter((r) => r.parent_id === c.id).length })
  const visibleCount = () => all.filter((c) => !c.deleted).length

  server.use(
    http.get(`${API}/posts/${post.slug}`, () => ok({ ...post, comment_count: visibleCount() })),
    http.get(`${API}/posts/${post.id}/comments`, ({ request }) =>
      page(all.filter((c) => c.parent_id === null).map(withCounts), new URL(request.url)),
    ),
    http.get(`${API}/comments/:id/replies`, ({ params, request }) =>
      page(all.filter((c) => c.parent_id === params.id), new URL(request.url)),
    ),
    http.post(`${API}/posts/${post.id}/comments`, async ({ request }) => {
      const body = (await request.json()) as { content: string; parent_id: string | null }
      calls.push({ method: 'POST', path: 'comments', body })
      const parent = all.find((c) => c.id === body.parent_id)
      const created = makeComment({
        content: body.content,
        author: me && { id: me.id, username: me.username },
        parent_id: parent ? (parent.parent_id ?? parent.id) : null,
        created_at: new Date().toISOString(),
      })
      all.push(created)
      return ok(created, 201)
    }),
    http.patch(`${API}/comments/:id`, async ({ params, request }) => {
      const body = (await request.json()) as { content: string }
      calls.push({ method: 'PATCH', path: String(params.id), body })
      const i = all.findIndex((c) => c.id === params.id)
      all[i] = { ...all[i], content: body.content, edited: true }
      return ok(withCounts(all[i]))
    }),
    http.delete(`${API}/comments/:id`, ({ params }) => {
      calls.push({ method: 'DELETE', path: String(params.id) })
      const i = all.findIndex((c) => c.id === params.id)
      if (all.some((r) => r.parent_id === params.id)) all[i] = { ...all[i], deleted: true, content: null, author: null }
      else all.splice(i, 1)
      return ok(null)
    }),
  )
  return { all, calls }
}

function loggedInAs(user: UserRead) {
  storeTokens(token(1))
  server.use(http.get(`${API}/users/me`, () => ok(user)))
}

const commentsSection = async () => {
  const heading = await screen.findByRole('heading', { name: /^Comments/ })
  return heading.closest('section') as HTMLElement
}

describe('comments: reading', () => {
  it('shows comments to anonymous visitors, with a log-in prompt instead of a box', async () => {
    const edited = makeComment({ content: 'Nice post <b>really</b>', edited: true })
    fakeCommentsApi([edited])
    const { container } = renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    expect(await within(section).findByText('Nice post <b>really</b>')).toBeInTheDocument()
    expect(container.querySelector('b')).toBeNull()
    expect(within(section).getByText('(edited)')).toBeInTheDocument()
    expect(within(section).getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      `/login?next=${encodeURIComponent(`/posts/${post.slug}`)}`,
    )
    expect(within(section).queryByRole('textbox')).toBeNull()
    expect(within(section).queryByRole('button', { name: 'Reply' })).toBeNull()
  })

  it('shows an empty state', async () => {
    fakeCommentsApi()
    renderApp(`/posts/${post.slug}`)
    expect(await screen.findByText('No comments yet. Start the conversation.')).toBeInTheDocument()
  })

  it('keeps replies under a deleted comment and loads them on demand', async () => {
    const gone = makeComment({ deleted: true, content: null, author: null })
    const reply = makeComment({ parent_id: gone.id, content: 'Still here' })
    fakeCommentsApi([gone, reply])
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    expect(await within(section).findByText('This comment was deleted.')).toBeInTheDocument()
    expect(within(section).queryByText('Still here')).toBeNull()

    await user.click(within(section).getByRole('button', { name: 'View 1 reply' }))
    expect(await within(section).findByText('Still here')).toBeInTheDocument()
    expect(within(section).getByRole('button', { name: 'Hide replies' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('does not load comments for drafts', async () => {
    loggedInAs(alice)
    server.use(http.get(`${API}/posts/draft`, () => ok(makePost({ slug: 'draft', is_published: false }))))
    renderApp('/posts/draft')
    // An unexpected request to the comments endpoint would fail the test (onUnhandledFrame: 'error').
    expect(await screen.findByText('Comments open once this post is published.')).toBeInTheDocument()
  })
})

describe('comments: writing', () => {
  it('asks unverified users to confirm their email', async () => {
    loggedInAs({ ...carol, is_verified: false })
    fakeCommentsApi([makeComment()])
    renderApp(`/posts/${post.slug}`)
    const section = await commentsSection()
    expect(await within(section).findByText(/confirm your email address to join the discussion/i)).toBeInTheDocument()
    expect(within(section).queryByRole('textbox')).toBeNull()
  })

  it('posts a comment, then shows it and the new count', async () => {
    loggedInAs(carol)
    const api = fakeCommentsApi([], carol)
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    await user.type(within(section).getByRole('textbox', { name: 'Add a comment' }), 'First!')
    await user.click(within(section).getByRole('button', { name: 'Comment' }))

    expect(await within(section).findByText('First!')).toBeInTheDocument()
    expect(api.calls).toEqual([{ method: 'POST', path: 'comments', body: { content: 'First!', parent_id: null } }])
    expect(within(section).getByRole('textbox', { name: 'Add a comment' })).toHaveValue('')
    expect(await screen.findByRole('link', { name: '1 comment' })).toBeInTheDocument()
  })

  it('rejects a blank comment without calling the API', async () => {
    loggedInAs(carol)
    const api = fakeCommentsApi([], carol)
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)
    const section = await commentsSection()
    await user.type(within(section).getByRole('textbox', { name: 'Add a comment' }), '   ')
    await user.click(within(section).getByRole('button', { name: 'Comment' }))
    expect(within(section).getByRole('alert')).toHaveTextContent('Write something first.')
    expect(api.calls).toEqual([])
  })

  it('replying to a reply mentions its author and goes into the same thread', async () => {
    loggedInAs(carol)
    const top = makeComment({ content: 'Top level' })
    const reply = makeComment({ parent_id: top.id, content: 'A reply', author: { id: alice.id, username: 'alice' } })
    const api = fakeCommentsApi([top, reply], carol)
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    await user.click(await within(section).findByRole('button', { name: 'View 1 reply' }))
    const replyArticle = (await within(section).findByText('A reply')).closest('article') as HTMLElement
    await user.click(within(replyArticle).getByRole('button', { name: 'Reply' }))

    const box = within(section).getByRole('textbox', { name: 'Reply to alice' })
    expect(box).toHaveValue('@alice ')
    await user.type(box, 'agreed')
    await user.click(within(box.closest('form') as HTMLElement).getByRole('button', { name: 'Reply' }))

    expect(await within(section).findByText('@alice agreed')).toBeInTheDocument()
    expect(api.calls[0]).toEqual({ method: 'POST', path: 'comments', body: { content: '@alice agreed', parent_id: reply.id } })
    expect(within(section).getByRole('button', { name: 'Hide replies' })).toBeInTheDocument()
  })

  it('edits your own comment', async () => {
    loggedInAs(carol)
    const mine = makeComment({ content: 'Typo hree', author: { id: carol.id, username: carol.username } })
    const api = fakeCommentsApi([mine, makeComment({ content: 'Not mine' })], carol)
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    const article = (await within(section).findByText('Typo hree')).closest('article') as HTMLElement
    const notMine = within(section).getByText('Not mine').closest('article') as HTMLElement
    expect(within(notMine).queryByRole('button', { name: 'Edit' })).toBeNull()
    expect(within(notMine).queryByRole('button', { name: 'Delete' })).toBeNull()

    await user.click(within(article).getByRole('button', { name: 'Edit' }))
    const box = within(article).getByRole('textbox', { name: 'Edit comment' })
    await user.clear(box)
    await user.type(box, 'Typo here')
    await user.click(within(article).getByRole('button', { name: 'Save' }))

    expect(await within(section).findByText('Typo here')).toBeInTheDocument()
    expect(within(section).getByText('(edited)')).toBeInTheDocument()
    expect(api.calls).toEqual([{ method: 'PATCH', path: mine.id, body: { content: 'Typo here' } }])
  })

  it('lets the post author delete other people’s comments', async () => {
    loggedInAs(alice) // alice wrote the post
    const api = fakeCommentsApi([makeComment({ content: 'Spam', author: bob })], alice)
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    const article = (await within(section).findByText('Spam')).closest('article') as HTMLElement
    expect(within(article).queryByRole('button', { name: 'Edit' })).toBeNull()
    await user.click(within(article).getByRole('button', { name: 'Delete' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }))

    expect(await within(section).findByText('No comments yet. Start the conversation.')).toBeInTheDocument()
    expect(api.calls.map((c) => c.method)).toEqual(['DELETE'])
  })

  it('waits out the rate limit after a 429', async () => {
    loggedInAs(carol)
    fakeCommentsApi([], carol)
    server.use(
      http.post(`${API}/posts/${post.id}/comments`, () => {
        const res = fail(429, 'too_many_requests', "You're commenting too fast. Please wait a minute and try again.")
        return new HttpResponse(res.body, { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '42' } })
      }),
    )
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    await user.type(within(section).getByRole('textbox', { name: 'Add a comment' }), 'one more')
    await user.click(within(section).getByRole('button', { name: 'Comment' }))

    expect(await within(section).findByRole('alert')).toHaveTextContent(/commenting too fast/i)
    await waitFor(() => expect(within(section).getByRole('button', { name: /^Wait 4[12]s$/ })).toBeDisabled())
    expect(within(section).getByRole('textbox', { name: 'Add a comment' })).toHaveValue('one more')
  })
})

describe('comments: deleting replies', () => {
  it('removes an empty "[deleted]" parent without refetching its replies', async () => {
    loggedInAs(carol)
    const gone = makeComment({ deleted: true, content: null, author: null })
    const reply = makeComment({ parent_id: gone.id, content: 'Last reply', author: { id: carol.id, username: carol.username } })
    const api = fakeCommentsApi([gone, reply], carol)
    // Like the backend: deleting the last reply removes the deleted parent too.
    let repliesRequests = 0
    server.use(
      http.get(`${API}/comments/:id/replies`, ({ params, request }) => {
        repliesRequests++
        const items = api.all.filter((c) => c.parent_id === params.id)
        if (!api.all.some((c) => c.id === params.id)) return fail(404, 'not_found', 'Comment not found')
        const url = new URL(request.url)
        return ok({ items, total: items.length, skip: Number(url.searchParams.get('skip')), limit: 20 })
      }),
      http.delete(`${API}/comments/:id`, ({ params }) => {
        api.all.splice(api.all.findIndex((c) => c.id === params.id), 1)
        api.all.splice(api.all.findIndex((c) => c.id === gone.id), 1)
        return ok(null)
      }),
    )
    const user = userEvent.setup()
    renderApp(`/posts/${post.slug}`)

    const section = await commentsSection()
    await user.click(await within(section).findByRole('button', { name: 'View 1 reply' }))
    const article = (await within(section).findByText('Last reply')).closest('article') as HTMLElement
    await user.click(within(article).getByRole('button', { name: 'Delete' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }))

    expect(await within(section).findByText('No comments yet. Start the conversation.')).toBeInTheDocument()
    expect(repliesRequests).toBe(1)
  })
})
