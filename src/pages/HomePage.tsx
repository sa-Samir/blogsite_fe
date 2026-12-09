import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../auth/context'
import { ArrowIcon, Eyebrow, SectionHeading } from '../components/brand'
import { buttonClass } from '../components/buttonClass'
import { Pagination } from '../components/Pagination'
import { PostCard } from '../components/PostCard'
import { EmptyState, PageLoader, QueryError } from '../components/ui'
import { config } from '../config'
import { PAGE_SIZE, usePosts } from '../hooks/posts'
import { parsePage } from '../lib/pagination'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function HomePage() {
  useDocumentTitle()
  const [params] = useSearchParams()
  const page = parsePage(params.get('page'))
  const { data, isPending, isError, error, refetch, isPlaceholderData } = usePosts(page)
  const { status } = useAuth()

  return (
    <>
      {page === 1 && <Hero total={data?.total} />}

      <section id="latest" aria-labelledby="latest-heading" className={page === 1 ? 'mt-20' : ''}>
        <SectionHeading
          eyebrow="Latest"
          title={<span id="latest-heading">{page === 1 ? 'Fresh from the community' : 'Latest posts'}</span>}
          as={page === 1 ? 'h2' : 'h1'}
        />

        {isPending ? (
          <PageLoader />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : data.items.length === 0 ? (
          <div className="mt-10">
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
            <div className={`mt-6 divide-y divide-line border-y border-line ${isPlaceholderData ? 'opacity-60' : ''}`}>
              {data.items.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
            <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} />
          </>
        )}
      </section>
    </>
  )
}

/** Big intro panel, like the template's landing hero. */
function Hero({ total }: { total?: number }) {
  const { status } = useAuth()
  const writeHref = status === 'authenticated' ? '/new' : '/register'

  return (
    <section className="relative overflow-hidden rounded-3xl border border-line bg-sunken px-6 py-14 sm:px-12 sm:py-20">
      {/* Soft yellow glow and grid, standing in for the template's hero art. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-32 size-[34rem] rounded-full bg-accent/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />

      <div className="relative max-w-3xl">
        <Eyebrow>Welcome to {config.appName}</Eyebrow>
        <h1 className="mt-6 text-4xl leading-[1.1] font-semibold tracking-tight text-balance text-fg sm:text-6xl">
          Explore ideas worth <span className="text-accent">sharing</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-fg-muted">
          Read what the community is writing, join the conversation in the comments, and publish your own posts in
          minutes.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href="#latest" className={buttonClass('primary', 'px-5 py-3 text-base')}>
            Browse posts
            <ArrowIcon />
          </a>
          <Link to={writeHref} className={buttonClass('secondary', 'px-5 py-3 text-base')}>
            Start writing
          </Link>
        </div>
      </div>

      <dl className="relative mt-14 grid max-w-3xl grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
        <Stat label="Posts published" value={total === undefined ? '—' : total.toLocaleString()} />
        <Stat label="To join" value="Free" />
        <Stat label="Format" value="Plain text" />
      </dl>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-sunken px-6 py-5">
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd className="mt-1 font-display text-3xl font-semibold text-fg">{value}</dd>
    </div>
  )
}
