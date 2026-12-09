import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { isApiError } from '../api/errors'
import type { PostRead, PostUpdate } from '../api/types'
import { PostEditor } from '../components/PostEditor'
import { useToast } from '../components/toastContext'
import { PageLoader, QueryError } from '../components/ui'
import { usePostById, useUpdatePost } from '../hooks/posts'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { NotFoundPage } from './NotFoundPage'

export function EditPostPage() {
  useDocumentTitle('Edit post')
  const { id = '' } = useParams()
  const location = useLocation()
  const initial = (location.state as { post?: PostRead } | null)?.post
  const { data: post, isPending, isError, error, refetch } = usePostById(id, initial)
  const update = useUpdatePost()
  const navigate = useNavigate()
  const toast = useToast()

  if (isPending) return <PageLoader />
  if (isError) {
    if (isApiError(error) && error.isNotFound) return <NotFoundPage what="post" />
    return <QueryError error={error} onRetry={refetch} />
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h1 className="text-4xl font-semibold tracking-tight">Edit post</h1>
        <Link to={`/posts/${post.slug}`} className="text-sm text-fg-muted hover:underline">
          View post
        </Link>
      </div>
      <PostEditor
        // Remount when switching posts so the form resets.
        key={post.id}
        initial={{ title: post.title, content: post.content, is_published: post.is_published }}
        submitLabel="Save changes"
        onCancel={() => navigate(-1)}
        onSubmit={async (values, dirty) => {
          // PATCH only what changed.
          const changes: PostUpdate = {}
          if (dirty.title) changes.title = values.title.trim()
          if (dirty.content) changes.content = values.content
          if (dirty.is_published) changes.is_published = values.is_published
          const saved = Object.keys(changes).length ? await update.mutateAsync({ id: post.id, changes }) : post
          toast.show('Changes saved.')
          // A draft's slug follows its title, so use the slug from the response.
          navigate(`/posts/${saved.slug}`)
        }}
      />
    </div>
  )
}
