import { useParams, useSearchParams } from 'react-router'
import { Avatar } from '../components/Avatar'
import { Eyebrow } from '../components/brand'
import { Pagination } from '../components/Pagination'
import { PostCard } from '../components/PostCard'
import { EmptyState, PageLoader, QueryError } from '../components/ui'
import { PAGE_SIZE, usePosts } from '../hooks/posts'
import { parsePage } from '../lib/pagination'
import { pluralize } from '../lib/text'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function AuthorPage() {
  const { username = '' } = useParams()
  useDocumentTitle(username)
  const [params] = useSearchParams()
  const page = parsePage(params.get('page'))
  const { data, isPending, isError, error, refetch, isPlaceholderData } = usePosts(page, username)

  return (
    <>
      <header className="flex flex-wrap items-center gap-6 rounded-3xl border border-line bg-sunken px-6 py-10 sm:px-10">
        <Avatar name={username} size="lg" />
        <div className="space-y-3">
          <Eyebrow>Posts by</Eyebrow>
          <h1 className="text-4xl font-semibold tracking-tight text-fg">{username}</h1>
          {data && <p className="text-sm text-fg-muted">{pluralize(data.total, 'published post')}</p>}
        </div>
      </header>

      {isPending ? (
        <PageLoader />
      ) : isError ? (
        <QueryError error={error} onRetry={refetch} />
      ) : data.items.length === 0 ? (
        <div className="mt-10">
          <EmptyState title={`${username} hasn't published anything yet`} />
        </div>
      ) : (
        <>
          <div className={`mt-6 divide-y divide-line border-b border-line ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.items.map((post) => (
              <PostCard key={post.id} post={post} showAuthor={false} />
            ))}
          </div>
          <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} />
        </>
      )}
    </>
  )
}
