import { Link } from 'react-router'
import type { PostRead } from '../api/types'
import { formatRelative, parseApiDate } from '../lib/date'
import { excerpt, pluralize } from '../lib/text'

export function PostCard({ post, showAuthor = true }: { post: PostRead; showAuthor?: boolean }) {
  return (
    <article className="group py-6">
      <h2 className="text-xl font-semibold tracking-tight text-stone-900">
        <Link to={`/posts/${post.slug}`} className="hover:underline hover:decoration-stone-400 hover:underline-offset-4">
          {post.title}
        </Link>
      </h2>
      <p className="mt-1 text-sm text-stone-500">
        {showAuthor && (
          <>
            <Link to={`/u/${post.author.username}`} className="font-medium text-stone-700 hover:underline">
              {post.author.username}
            </Link>
            {' · '}
          </>
        )}
        <time dateTime={parseApiDate(post.created_at).toISOString()}>{formatRelative(post.created_at)}</time>
        {post.comment_count > 0 && (
          <>
            {' · '}
            <Link to={`/posts/${post.slug}#comments`} className="hover:underline">
              {pluralize(post.comment_count, 'comment')}
            </Link>
          </>
        )}
      </p>
      <p className="mt-3 line-clamp-3 whitespace-pre-line text-stone-700">{excerpt(post.content)}</p>
    </article>
  )
}
