import { useParams, useSearchParams } from 'react-router'
import { Pagination } from '../components/Pagination'
import { parsePage } from '../lib/pagination'
import { PostCard } from '../components/PostCard'
import { EmptyState, PageLoader, QueryError } from '../components/ui'
import { PAGE_SIZE, usePosts } from '../hooks/posts'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function AuthorPage() {
  const { username = '' } = useParams()
  useDocumentTitle(username)
  const [params] = useSearchParams()
  const page = parsePage(params.get('page'))
  const { data, isPending, isError, error, refetch, isPlaceholderData } = usePosts(page, username)

  return (
    <>
      <p className="text-sm font-medium uppercase tracking-wide text-stone-500">Posts by</p>
      <h1 className="text-3xl font-bold tracking-tight">{username}</h1>
      {data && data.total > 0 && (
        <p className="mt-1 text-sm text-stone-500">
          {data.total} {data.total === 1 ? 'post' : 'posts'}
        </p>
      )}
      {isPending ? (
        <PageLoader />
      ) : isError ? (
        <QueryError error={error} onRetry={refetch} />
      ) : data.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={`${username} hasn't published anything yet`} />
        </div>
      ) : (
        <>
          <div className={`mt-4 divide-y divide-stone-200 ${isPlaceholderData ? 'opacity-60' : ''}`}>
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
