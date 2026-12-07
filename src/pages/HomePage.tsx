import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../auth/context'
import { Pagination } from '../components/Pagination'
import { parsePage } from '../lib/pagination'
import { PostCard } from '../components/PostCard'
import { EmptyState, PageLoader, QueryError } from '../components/ui'
import { PAGE_SIZE, usePosts } from '../hooks/posts'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function HomePage() {
  useDocumentTitle()
  const [params] = useSearchParams()
  const page = parsePage(params.get('page'))
  const { data, isPending, isError, error, refetch, isPlaceholderData } = usePosts(page)
  const { status } = useAuth()

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Latest posts</h1>
      {isPending ? (
        <PageLoader />
      ) : isError ? (
        <QueryError error={error} onRetry={refetch} />
      ) : data.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={page > 1 ? 'No posts on this page' : 'No posts yet'}>
            {page > 1 ? (
              <Link to="/" className="underline">
                Back to the first page
              </Link>
            ) : status === 'authenticated' ? (
              <Link to="/new" className="underline">
                Write the first one
              </Link>
            ) : null}
          </EmptyState>
        </div>
      ) : (
        <>
          <div className={`mt-4 divide-y divide-stone-200 ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.items.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
          <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} />
        </>
      )}
    </>
  )
}
