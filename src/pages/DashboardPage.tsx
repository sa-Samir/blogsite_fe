import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { errorMessage } from '../api/errors'
import type { PostRead } from '../api/types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Pagination } from '../components/Pagination'
import { parsePage } from '../lib/pagination'
import { useToast } from '../components/toastContext'
import { buttonClass } from '../components/buttonClass'
import { Badge, Button, EmptyState, PageLoader, QueryError } from '../components/ui'
import { PAGE_SIZE, useDeletePost, useMyPosts, useUpdatePost } from '../hooks/posts'
import { formatRelative } from '../lib/date'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function DashboardPage() {
  useDocumentTitle('My posts')
  const [params] = useSearchParams()
  const page = parsePage(params.get('page'))
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useMyPosts(page)
  const [toDelete, setToDelete] = useState<PostRead | null>(null)
  const deletePost = useDeletePost()
  const toast = useToast()

  const confirmDelete = () => {
    if (!toDelete) return
    deletePost.mutate(toDelete, {
      onSuccess: () => toast.show('Post deleted.'),
      onError: (err) => toast.show(errorMessage(err), 'error'),
      onSettled: () => setToDelete(null),
    })
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">My posts</h1>
          {data && (
            <p className="mt-1 text-sm text-fg-muted">
              {data.total} {data.total === 1 ? 'post' : 'posts'}, including drafts
            </p>
          )}
        </div>
        <Link to="/new" className={buttonClass('primary')}>
          New post
        </Link>
      </div>

      {isPending ? (
        <PageLoader />
      ) : isError ? (
        <QueryError error={error} onRetry={refetch} />
      ) : data.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={page > 1 ? 'No posts on this page' : "You haven't written anything yet"}>
            <Link to={page > 1 ? '/dashboard' : '/new'} className="underline">
              {page > 1 ? 'Back to the first page' : 'Write your first post'}
            </Link>
          </EmptyState>
        </div>
      ) : (
        <>
          <ul className={`mt-6 divide-y divide-line rounded-2xl border border-line bg-surface ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.items.map((post) => (
              <DashboardRow key={post.id} post={post} onDelete={() => setToDelete(post)} />
            ))}
          </ul>
          <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} />
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this post?"
        confirmLabel="Delete"
        danger
        loading={deletePost.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        “{toDelete?.title}” will be removed permanently. This can't be undone.
      </ConfirmDialog>
    </div>
  )
}

function DashboardRow({ post, onDelete }: { post: PostRead; onDelete: () => void }) {
  const update = useUpdatePost()
  const toast = useToast()

  const togglePublished = () =>
    update.mutate(
      { id: post.id, changes: { is_published: !post.is_published } },
      {
        onSuccess: (p) => toast.show(p.is_published ? 'Post published.' : 'Post moved back to drafts.'),
        onError: (err) => toast.show(errorMessage(err), 'error'),
      },
    )

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link to={`/posts/${post.slug}`} className="truncate font-medium hover:underline">
            {post.title}
          </Link>
          {post.is_published ? <Badge tone="green">Published</Badge> : <Badge tone="amber">Draft</Badge>}
        </div>
        <p className="text-xs text-fg-muted">Updated {formatRelative(post.updated_at)}</p>
      </div>
      <div className="flex gap-1">
        <Link to={`/posts/${post.id}/edit`} state={{ post }} className={buttonClass('ghost', 'py-1')}>
          Edit
        </Link>
        <Button variant="ghost" className="py-1" onClick={togglePublished} loading={update.isPending}>
          {post.is_published ? 'Unpublish' : 'Publish'}
        </Button>
        <Button variant="ghost" className="py-1 text-danger" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </li>
  )
}
