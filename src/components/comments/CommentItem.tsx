import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../../api/errors'
import type { CommentRead, PostRead } from '../../api/types'
import { useAuth } from '../../auth/context'
import { useDeleteComment, useUpdateComment } from '../../hooks/comments'
import { formatDateTime, formatRelative, parseApiDate } from '../../lib/date'
import { ConfirmDialog } from '../ConfirmDialog'
import { useToast } from '../toastContext'
import { Badge } from '../ui'
import { CommentForm } from './CommentForm'

type Props = {
  comment: CommentRead
  post: PostRead
  /** Shown when the viewer may comment. */
  onReply?: (comment: CommentRead) => void
}

export function CommentItem({ comment, post, onReply }: Props) {
  const { user } = useAuth()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const update = useUpdateComment()
  const remove = useDeleteComment(post.id)

  const isOwn = !!user && comment.author?.id === user.id
  const canEdit = isOwn && !comment.deleted
  // Post authors can moderate comments on their own posts.
  const canDelete = !comment.deleted && !!user && (isOwn || post.author.id === user.id)
  const byPostAuthor = comment.author?.id === post.author.id

  const confirmDelete = () =>
    remove.mutate(comment, {
      onSuccess: () => toast.show('Comment deleted.'),
      onError: (err) => toast.show(errorMessage(err), 'error'),
      onSettled: () => setConfirmingDelete(false),
    })

  return (
    <article id={`comment-${comment.id}`} className="group" aria-label={comment.author ? `Comment by ${comment.author.username}` : 'Deleted comment'}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        {comment.author ? (
          <Link to={`/u/${comment.author.username}`} className="font-medium text-stone-900 hover:underline">
            {comment.author.username}
          </Link>
        ) : (
          <span className="font-medium text-stone-500">[deleted]</span>
        )}
        {byPostAuthor && <Badge>Author</Badge>}
        <time
          dateTime={parseApiDate(comment.created_at).toISOString()}
          title={formatDateTime(comment.created_at)}
          className="text-stone-500"
        >
          {formatRelative(comment.created_at)}
        </time>
        {comment.edited && !comment.deleted && <span className="text-stone-500">(edited)</span>}
      </header>

      {editing ? (
        <div className="mt-2">
          <CommentForm
            label="Edit comment"
            submitLabel="Save"
            initialValue={comment.content ?? ''}
            autoFocus
            onSubmit={async (content) => {
              await update.mutateAsync({ id: comment.id, content })
              setEditing(false)
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : comment.deleted ? (
        <p className="mt-1 text-sm italic text-stone-500">This comment was deleted.</p>
      ) : (
        // Plain text from the API: never render it as HTML.
        <p className="mt-1 whitespace-pre-wrap break-words text-stone-800">{comment.content}</p>
      )}

      {!editing && (onReply || canEdit || canDelete) && !comment.deleted && (
        <div className="mt-1 flex gap-3 text-sm">
          {onReply && (
            <button className="font-medium text-stone-600 hover:text-stone-900" onClick={() => onReply(comment)}>
              Reply
            </button>
          )}
          {canEdit && (
            <button className="text-stone-600 hover:text-stone-900" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
          {canDelete && (
            <button className="text-red-700 hover:text-red-900" onClick={() => setConfirmingDelete(true)}>
              Delete
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this comment?"
        confirmLabel="Delete"
        danger
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmingDelete(false)}
      >
        {comment.reply_count > 0
          ? 'Its replies will stay, under a “[deleted]” placeholder. This can’t be undone.'
          : 'This can’t be undone.'}
      </ConfirmDialog>
    </article>
  )
}
