import { useNavigate } from 'react-router'
import { PostEditor } from '../components/PostEditor'
import { useToast } from '../components/toastContext'
import { useCreatePost } from '../hooks/posts'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function NewPostPage() {
  useDocumentTitle('New post')
  const create = useCreatePost()
  const navigate = useNavigate()
  const toast = useToast()

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-8 text-4xl font-semibold tracking-tight">New post</h1>
      <PostEditor
        submitLabel="Save post"
        onCancel={() => navigate(-1)}
        onSubmit={async (values) => {
          const post = await create.mutateAsync({ ...values, title: values.title.trim() })
          toast.show(post.is_published ? 'Post published.' : 'Draft saved.')
          navigate(`/posts/${post.slug}`)
        }}
      />
    </div>
  )
}
