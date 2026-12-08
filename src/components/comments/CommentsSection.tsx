import { Link, useLocation } from 'react-router'
import type { PostRead } from '../../api/types'
import { useAuth } from '../../auth/context'
import { flattenPages, useComments, useCreateComment } from '../../hooks/comments'
import { Button, Spinner } from '../ui'
import { CommentForm } from './CommentForm'
import { CommentThread } from './CommentThread'
import { QueryErrorInline } from './QueryErrorInline'

export function CommentsSection({ post }: { post: PostRead }) {
  const { status, user } = useAuth()
  // Only published posts have comments (the API answers 404 for drafts).
  const comments = useComments(post.id)
  const create = useCreateComment(post.id)
  const items = flattenPages(comments.data)
  const canComment = status === 'authenticated' && !!user?.is_verified
  const count = post.comment_count

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mt-16 border-t border-stone-200 pt-10">
      <h2 id="comments-heading" className="text-xl font-semibold tracking-tight">
        Comments{count > 0 && <span className="ml-2 text-stone-500">{count}</span>}
      </h2>

      <div className="mt-5">
        {canComment ? (
          <CommentForm
            label="Add a comment"
            submitLabel="Comment"
            placeholder="Add to the discussion…"
            resetOnSuccess
            onSubmit={(content) => create.mutateAsync({ content })}
          />
        ) : (
          <CommentPrompt />
        )}
      </div>

      {comments.isPending ? (
        <div className="py-8 text-center text-stone-500">
          <Spinner label="Loading comments" />
        </div>
      ) : comments.isError ? (
        <QueryErrorInline error={comments.error} onRetry={() => void comments.refetch()} />
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-500">No comments yet. Start the conversation.</p>
      ) : (
        <ol className="mt-4 divide-y divide-stone-200">
          {items.map((comment) => (
            <CommentThread key={comment.id} comment={comment} post={post} canComment={canComment} />
          ))}
        </ol>
      )}

      {comments.hasNextPage && (
        <Button
          variant="secondary"
          className="mt-4 w-full"
          loading={comments.isFetchingNextPage}
          onClick={() => void comments.fetchNextPage()}
        >
          Show more comments
        </Button>
      )}
    </section>
  )
}

/** What people who can't comment see instead of the comment box. */
function CommentPrompt() {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return null
  if (status === 'authenticated' && user && !user.is_verified) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Confirm your email address to join the discussion. Check your inbox for the link, or resend it from{' '}
        <Link to="/settings" className="font-medium underline">
          Settings
        </Link>
        .
      </p>
    )
  }
  const next = encodeURIComponent(`${location.pathname}${location.search}`)
  return (
    <p className="rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">
      <Link to={`/login?next=${next}`} className="font-medium underline">
        Log in
      </Link>{' '}
      or{' '}
      <Link to={`/register?next=${next}`} className="font-medium underline">
        sign up
      </Link>{' '}
      to join the discussion.
    </p>
  )
}
