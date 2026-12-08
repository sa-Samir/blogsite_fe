import { useState } from 'react'
import type { CommentRead, PostRead } from '../../api/types'
import { flattenPages, useCreateComment, useReplies } from '../../hooks/comments'
import { Button, Spinner } from '../ui'
import { QueryErrorInline } from './QueryErrorInline'
import { CommentForm } from './CommentForm'
import { CommentItem } from './CommentItem'

type Props = { comment: CommentRead; post: PostRead; canComment: boolean }

/** A top-level comment, its (collapsed) replies and the reply box. */
export function CommentThread({ comment, post, canComment }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [replyTo, setReplyTo] = useState<CommentRead | null>(null)
  const replies = useReplies(comment.id, expanded)
  const create = useCreateComment(post.id)
  const items = flattenPages(replies.data)

  const startReply = (target: CommentRead) => {
    setReplyTo(target)
    setExpanded(true)
  }

  // Replying to a reply: mention who you're answering. The server attaches
  // the reply to this thread either way (replies are one level deep).
  const replyPrefill = replyTo && replyTo.parent_id && replyTo.author ? `@${replyTo.author.username} ` : ''

  const count = comment.reply_count
  const onReply = canComment ? startReply : undefined

  return (
    <li className="py-5">
      <CommentItem comment={comment} post={post} onReply={onReply} />

      {(count > 0 || replyTo) && (
        <div className="mt-3 ml-4 border-l-2 border-stone-200 pl-4 sm:ml-6">
          {count > 0 && (
            <button
              className="text-sm font-medium text-stone-600 hover:text-stone-900"
              aria-expanded={expanded}
              onClick={() => setExpanded((e) => !e)}
            >
              {expanded ? 'Hide replies' : `View ${count} ${count === 1 ? 'reply' : 'replies'}`}
            </button>
          )}

          {expanded && (
            <>
              {replies.isPending && count > 0 ? (
                <div className="py-3 text-stone-500">
                  <Spinner small label="Loading replies" />
                </div>
              ) : replies.isError ? (
                <QueryErrorInline error={replies.error} onRetry={() => void replies.refetch()} />
              ) : (
                <ul className="divide-y divide-stone-100">
                  {items.map((reply) => (
                    <li key={reply.id} className="py-3">
                      <CommentItem comment={reply} post={post} onReply={onReply} />
                    </li>
                  ))}
                </ul>
              )}
              {replies.hasNextPage && (
                <Button
                  variant="ghost"
                  className="mt-1 py-1 text-sm"
                  loading={replies.isFetchingNextPage}
                  onClick={() => void replies.fetchNextPage()}
                >
                  Show more replies
                </Button>
              )}
            </>
          )}

          {replyTo && (
            <div className="mt-3">
              <CommentForm
                // New form (and prefill) for each reply target.
                key={replyTo.id}
                label={`Reply to ${replyTo.author?.username ?? 'comment'}`}
                submitLabel="Reply"
                placeholder="Write a reply…"
                initialValue={replyPrefill}
                autoFocus
                onSubmit={async (content) => {
                  await create.mutateAsync({ content, parentId: replyTo.id })
                  setReplyTo(null)
                }}
                onCancel={() => setReplyTo(null)}
              />
            </div>
          )}
        </div>
      )}
    </li>
  )
}
