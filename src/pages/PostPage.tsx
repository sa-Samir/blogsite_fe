import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isApiError } from '../api/errors'
import { useAuth } from '../auth/context'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/toastContext'
import { buttonClass } from '../components/buttonClass'
import { Badge, Button, PageLoader, QueryError } from '../components/ui'
import { useDeletePost, usePost } from '../hooks/posts'
import { CommentsSection } from '../components/comments/CommentsSection'
import { formatDate, formatDateTime, parseApiDate, wasEdited } from '../lib/date'
import { pluralize } from '../lib/text'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { NotFoundPage } from './NotFoundPage'

export function PostPage() {
  const { slug = '' } = useParams()
  const { data: post, isPending, isError, error, refetch } = usePost(slug)
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const deletePost = useDeletePost()
  const [confirming, setConfirming] = useState(false)
  useDocumentTitle(post?.title)

  if (isPending) return <PageLoader />
  if (isError) {
    if (isApiError(error) && error.isNotFound) return <NotFoundPage what="post" />
    return <QueryError error={error} onRetry={refetch} />
  }

  const isAuthor = user?.id === post.author.id

  const onDelete = () =>
    deletePost.mutate(post, {
      onSuccess: () => {
        toast.show('Post deleted.')
        navigate('/dashboard', { replace: true })
      },
      onError: (err) => {
        setConfirming(false)
        toast.show(isApiError(err) ? err.message : 'Could not delete the post.', 'error')
      },
    })

  return (
    <article>
      {!post.is_published && (
        <div className="mb-6 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          <Badge tone="amber">Draft</Badge> Only you can see this post.
        </div>
      )}

      <header>
        <h1 className="text-4xl font-bold tracking-tight text-balance">{post.title}</h1>
        <p className="mt-3 text-sm text-stone-500">
          By{' '}
          <Link to={`/u/${post.author.username}`} className="font-medium text-stone-700 hover:underline">
            {post.author.username}
          </Link>
          {' · '}
          <time dateTime={parseApiDate(post.created_at).toISOString()} title={formatDateTime(post.created_at)}>
            {formatDate(post.created_at)}
          </time>
          {wasEdited(post.created_at, post.updated_at) && (
            <span title={formatDateTime(post.updated_at)}> · edited {formatDate(post.updated_at)}</span>
          )}
          {post.is_published && (
            <>
              {' · '}
              <a href="#comments" className="hover:underline">
                {pluralize(post.comment_count, 'comment')}
              </a>
            </>
          )}
        </p>
        {isAuthor && (
          <div className="mt-4 flex gap-2">
            <Link to={`/posts/${post.id}/edit`} state={{ post }} className={buttonClass('secondary')}>
              Edit
            </Link>
            <Button variant="ghost" className="text-red-700" onClick={() => setConfirming(true)}>
              Delete
            </Button>
          </div>
        )}
      </header>

      {/* Plain text from the API: never render it as HTML. */}
      <div className="prose prose-stone mt-10 max-w-none whitespace-pre-wrap break-words text-lg leading-relaxed">
        {post.content}
      </div>

      {post.is_published ? (
        <CommentsSection post={post} />
      ) : (
        <p className="mt-16 border-t border-stone-200 pt-10 text-sm text-stone-500">
          Comments open once this post is published.
        </p>
      )}

      <ConfirmDialog
        open={confirming}
        title="Delete this post?"
        confirmLabel="Delete"
        danger
        loading={deletePost.isPending}
        onConfirm={onDelete}
        onCancel={() => setConfirming(false)}
      >
        “{post.title}” will be removed permanently. This can't be undone.
      </ConfirmDialog>
    </article>
  )
}
