import { Link } from 'react-router'
import type { PostRead } from '../api/types'
import { formatDate, parseApiDate } from '../lib/date'
import { readingMinutes } from '../lib/readingTime'
import { excerpt, pluralize } from '../lib/text'
import { Avatar } from './Avatar'
import { ArrowIcon } from './brand'

/**
 * One post in a list, laid out like the template's blog rows:
 * author | date, title, excerpt, stats | "Read post" button.
 */
export function PostCard({ post, showAuthor = true }: { post: PostRead; showAuthor?: boolean }) {
  const href = `/posts/${post.slug}`
  return (
    <article
      className={`grid gap-5 py-8 md:items-center md:gap-10 ${
        showAuthor ? 'md:grid-cols-[180px_1fr_auto]' : 'md:grid-cols-[1fr_auto]'
      }`}
    >
      {showAuthor && (
        <Link to={`/u/${post.author.username}`} className="group flex items-center gap-3 self-start">
          <Avatar name={post.author.username} />
          <span className="min-w-0">
            <span className="block truncate font-medium text-fg group-hover:underline">{post.author.username}</span>
            <span className="block text-xs text-fg-muted">Author</span>
          </span>
        </Link>
      )}

      <div className="min-w-0 space-y-2">
        <p className="text-sm text-fg-muted">
          <time dateTime={parseApiDate(post.created_at).toISOString()}>{formatDate(post.created_at)}</time>
        </p>
        <h2 className="font-display text-xl font-semibold tracking-tight text-fg sm:text-2xl">
          <Link to={href} className="hover:text-accent">
            {post.title}
          </Link>
        </h2>
        <p className="line-clamp-2 whitespace-pre-line text-fg-muted">{excerpt(post.content, 220)}</p>
        <ul className="flex flex-wrap gap-2 pt-2 text-xs text-fg-muted">
          <li className="rounded-full border border-line bg-surface px-3 py-1">
            {readingMinutes(post.content)} min read
          </li>
          {/* Older API versions don't send comment_count: show nothing rather than "undefined". */}
          {typeof post.comment_count === 'number' && (
            <li className="rounded-full border border-line bg-surface px-3 py-1">
              <Link to={`${href}#comments`} className="hover:text-fg">
                {pluralize(post.comment_count, 'comment')}
              </Link>
            </li>
          )}
        </ul>
      </div>

      <Link
        to={href}
        className="group inline-flex items-center gap-2 self-start rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:border-fg-subtle hover:bg-raised md:self-center"
        aria-label={`Read “${post.title}”`}
      >
        Read post
        <span className="grid size-5 place-items-center rounded-full bg-accent text-accent-fg">
          <ArrowIcon className="size-3 transition-transform group-hover:translate-x-px group-hover:-translate-y-px" />
        </span>
      </Link>
    </article>
  )
}
