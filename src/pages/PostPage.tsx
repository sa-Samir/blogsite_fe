import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isApiError } from '../api/errors'
import { useAuth } from '../auth/context'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/toastContext'
import { buttonClass } from '../components/buttonClass'
import { Badge, Button, PageLoader, QueryError } from '../components/ui'
import { useDeletePost, usePost } from '../hooks/posts'
import { Avatar } from '../components/Avatar'
import { Eyebrow } from '../components/brand'
import { Cover } from '../components/Cover'
import { readingMinutes } from '../lib/readingTime'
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

  const edited = wasEdited(post.created_at, post.updated_at)

  return (
    <article>
      <header className="mx-auto max-w-4xl text-center">
        <div className="flex flex-wrap justify-center gap-2">
          {post.is_published ? <Eyebrow>Article</Eyebrow> : <Badge tone="amber">Draft</Badge>}
        </div>
        <h1 className="mt-5 text-4xl leading-tight font-semibold tracking-tight text-balance text-fg sm:text-5xl">
          {post.title}
        </h1>
        {!post.is_published && <p className="mt-4 text-sm text-accent">Only you can see this post.</p>}
      </header>

      <Cover seed={post.id} className="mt-10 h-48 sm:h-72" />

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {/* Plain text from the API: never render it as HTML. */}
          <div className="prose prose-invert max-w-none text-lg leading-relaxed break-words whitespace-pre-wrap text-fg/90">
            {post.content}
          </div>

          {post.is_published ? (
            <CommentsSection post={post} />
          ) : (
            <p className="mt-16 border-t border-line pt-10 text-sm text-fg-muted">
              Comments open once this post is published.
            </p>
          )}
        </div>

        <aside aria-label="About this post" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface p-6">
            <Link to={`/u/${post.author.username}`} className="group flex items-center gap-3">
              <Avatar name={post.author.username} />
              <span>
                <span className="block text-xs text-fg-muted">Written by</span>
                <span className="block font-medium text-fg group-hover:underline">{post.author.username}</span>
              </span>
            </Link>
            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-6 text-sm">
              <Fact label="Published">
                <time dateTime={parseApiDate(post.created_at).toISOString()} title={formatDateTime(post.created_at)}>
                  {formatDate(post.created_at)}
                </time>
              </Fact>
              <Fact label="Reading time">{readingMinutes(post.content)} min</Fact>
              {edited && (
                <Fact label="Updated">
                  <time title={formatDateTime(post.updated_at)}>{formatDate(post.updated_at)}</time>
                </Fact>
              )}
              {post.is_published && typeof post.comment_count === 'number' && (
                <Fact label="Comments">
                  <a href="#comments" className="hover:text-accent">
                    {pluralize(post.comment_count, 'comment')}
                  </a>
                </Fact>
              )}
            </dl>
            {isAuthor && (
              <div className="mt-6 flex gap-2 border-t border-line pt-6">
                <Link to={`/posts/${post.id}/edit`} state={{ post }} className={buttonClass('secondary', 'flex-1')}>
                  Edit
                </Link>
                <Button variant="ghost" className="flex-1 text-danger" onClick={() => setConfirming(true)}>
                  Delete
                </Button>
              </div>
            )}
          </div>
        </aside>
      </div>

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

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-fg-muted">{label}</dt>
      <dd className="mt-1 font-medium text-fg">{children}</dd>
    </div>
  )
}
