import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useRef } from 'react'
import { useBeforeUnload, useBlocker, type BlockerFunction } from 'react-router'
import { useForm, useWatch } from 'react-hook-form'
import { applyServerError, postSchema, type PostValues } from '../lib/forms'
import { ConfirmDialog } from './ConfirmDialog'
import { Alert, Button, TextArea, TextField } from './ui'

type Props = {
  initial?: PostValues
  submitLabel: string
  onSubmit: (values: PostValues, dirty: Partial<Record<keyof PostValues, boolean>>) => Promise<void>
  onCancel: () => void
}

const TITLE_MAX = 200

/** Title, content and published toggle; used by /new and /posts/:id/edit. */
export function PostEditor({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting, isDirty, isSubmitSuccessful, dirtyFields },
  } = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: initial ?? { title: '', content: '', is_published: false },
  })

  const titleLength = useWatch({ control, name: 'title' }).length
  const hasUnsaved = isDirty && !isSubmitSuccessful

  // Set while saving so the save's own navigation isn't blocked.
  const saving = useRef(false)

  // Warn before leaving with unsaved changes (in-app navigation and tab close).
  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      hasUnsaved && !saving.current && currentLocation.pathname !== nextLocation.pathname,
    [hasUnsaved],
  )
  const blocker = useBlocker(shouldBlock)
  useBeforeUnload((event) => {
    if (hasUnsaved && !saving.current) event.preventDefault()
  })

  // handleSubmit's callback runs on submit, not during render.
  // oxlint-disable-next-line react/refs
  const submit = handleSubmit(async (values) => {
    saving.current = true
    try {
      await onSubmit(values, dirtyFields)
    } catch (err) {
      saving.current = false
      applyServerError(err, setError, ['title', 'content', 'is_published'])
      throw err // keeps isSubmitSuccessful false
    }
  })

  return (
    <form onSubmit={(e) => void submit(e).catch(() => undefined)} noValidate className="space-y-6">
      {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}
      <TextField
        label="Title"
        autoFocus={!initial}
        maxLength={TITLE_MAX}
        className="text-lg font-semibold"
        error={errors.title?.message}
        hint={`${titleLength}/${TITLE_MAX}`}
        {...register('title')}
      />
      <TextArea
        label="Content"
        rows={14}
        className="min-h-72"
        hint="Plain text. Line breaks are kept."
        error={errors.content?.message}
        {...register('content')}
      />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-stone-900" {...register('is_published')} />
        <span>
          <span className="font-medium">Published</span>
          <span className="block text-stone-500">Unpublished posts are drafts that only you can see.</span>
        </span>
      </label>
      <div className="flex gap-2 border-t border-stone-200 pt-6">
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
      </div>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Discard your changes?"
        confirmLabel="Discard"
        danger
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      >
        You have unsaved changes that will be lost.
      </ConfirmDialog>
    </form>
  )
}
